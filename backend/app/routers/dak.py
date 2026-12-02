from typing import List, Optional
from datetime import date, datetime
from pathlib import Path
import hashlib
import io
import threading
import time
import zipfile
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.app.database import get_db, SessionLocal
from backend.app.models.dak import DakRecord, DakAction, DakAttachment
from backend.app.schemas.dak import (
    DakRecordCreate, DakRecordUpdate, DakRecordResponse,
    DakActionCreate, DakActionResponse, DakAttachmentResponse
)
from backend.app.config import UPLOAD_DIR, BASE_DIR
from backend.app.services.email_sync import (
    decode_mime_header, sanitize_filename, infer_department_from_email, get_next_dak_number
)
import email
from email.utils import parseaddr, parsedate_to_datetime
import shutil

router = APIRouter(prefix="/api/dak", tags=["Inward Dak & Task Tracker"])

@router.get("/", response_model=List[DakRecordResponse])
def get_all_dak(
    status: Optional[str] = None,
    priority: Optional[str] = None,
    category: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(DakRecord)
    if status:
        query = query.filter(DakRecord.current_status == status)
    if priority:
        query = query.filter(DakRecord.priority == priority)
    if category:
        query = query.filter(DakRecord.category == category)
    if search:
        search_fmt = f"%{search}%"
        query = query.filter(
            (DakRecord.subject_hi.ilike(search_fmt)) |
            (DakRecord.subject_en.ilike(search_fmt)) |
            (DakRecord.dak_unique_no.ilike(search_fmt)) |
            (DakRecord.sender_name.ilike(search_fmt))
        )
    return query.order_by(DakRecord.receipt_date.desc(), DakRecord.id.desc()).all()

@router.get("/stats/summary")
def get_dak_summary(db: Session = Depends(get_db)):
    total = db.query(func.count(DakRecord.id)).scalar() or 0
    pending = db.query(func.count(DakRecord.id)).filter(DakRecord.current_status == "Pending").scalar() or 0
    in_progress = db.query(func.count(DakRecord.id)).filter(DakRecord.current_status == "In Progress").scalar() or 0
    disposed = db.query(func.count(DakRecord.id)).filter(DakRecord.current_status.in_(["Disposed", "Dispatched"])).scalar() or 0
    urgent = db.query(func.count(DakRecord.id)).filter(
        DakRecord.priority.in_(["Urgent", "Immediate", "Top Priority"]),
        ~DakRecord.current_status.in_(["Disposed", "Dispatched"])
    ).scalar() or 0

    return {
        "total": total,
        "pending": pending,
        "in_progress": in_progress,
        "disposed": disposed,
        "urgent_unresolved": urgent
    }

@router.post("/", response_model=DakRecordResponse)
def create_dak(dak_in: DakRecordCreate, db: Session = Depends(get_db)):
    # Auto-generate unique Dak number if not provided
    if not dak_in.dak_unique_no:
        current_year = date.today().year
        count = db.query(func.count(DakRecord.id)).scalar() or 0
        dak_in.dak_unique_no = f"DAK/{current_year}/{count + 1:04d}"

    dak = DakRecord(**dak_in.model_dump())
    db.add(dak)
    db.commit()
    db.refresh(dak)
    return dak

@router.get("/{id}", response_model=DakRecordResponse)
def get_dak(id: int, db: Session = Depends(get_db)):
    dak = db.query(DakRecord).filter(DakRecord.id == id).first()
    if not dak:
        raise HTTPException(status_code=404, detail="Dak record not found")
    return dak

@router.put("/{id}", response_model=DakRecordResponse)
def update_dak(id: int, dak_up: DakRecordUpdate, db: Session = Depends(get_db)):
    dak = db.query(DakRecord).filter(DakRecord.id == id).first()
    if not dak:
        raise HTTPException(status_code=404, detail="Dak record not found")
    
    update_data = dak_up.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(dak, field, value)
        
    db.commit()
    db.refresh(dak)
    return dak

@router.delete("/{id}")
def delete_dak(id: int, db: Session = Depends(get_db)):
    dak = db.query(DakRecord).filter(DakRecord.id == id).first()
    if not dak:
        raise HTTPException(status_code=404, detail="Dak record not found")
    db.delete(dak)
    db.commit()
    return {"message": "Dak record deleted successfully"}

@router.post("/{id}/actions", response_model=DakActionResponse)
def add_dak_action(id: int, action_in: DakActionCreate, db: Session = Depends(get_db)):
    dak = db.query(DakRecord).filter(DakRecord.id == id).first()
    if not dak:
        raise HTTPException(status_code=404, detail="Dak record not found")
    
    action = DakAction(dak_id=id, **action_in.model_dump())
    dak.current_status = action_in.status_after_action
    
    db.add(action)
    db.commit()
    db.refresh(action)
    return action

@router.post("/{id}/attachments", response_model=DakAttachmentResponse)
def upload_dak_attachment(id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    dak = db.query(DakRecord).filter(DakRecord.id == id).first()
    if not dak:
        raise HTTPException(status_code=404, detail="Dak record not found")
    
    clean_filename = f"dak_{id}_{file.filename}"
    file_path = UPLOAD_DIR / clean_filename
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    attachment = DakAttachment(
        dak_id=id,
        original_filename=file.filename,
        stored_filepath=str(file_path),
        file_type=file.content_type,
        file_size_bytes=file_path.stat().st_size
    )
    db.add(attachment)
    db.commit()
    db.refresh(attachment)
    return attachment

def _import_eml_bytes(
    contents: bytes,
    filename: str,
    db: Session,
    source_label: str = ".eml ईमेल फ़ाइल आयात",
    skip_duplicate: bool = False
) -> tuple[DakRecord, bool]:
    """Parses raw .eml bytes and creates a DakRecord with attachments. Returns (dak, created_new)."""
    file_hash = hashlib.sha256(contents).hexdigest()[:12]
    hash_tag = f"[EML-HASH:{file_hash}]"
    if skip_duplicate:
        existing = db.query(DakRecord).filter(DakRecord.summary_notes.contains(hash_tag)).first()
        if existing:
            return existing, False

    try:
        msg = email.message_from_bytes(contents)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"ईमेल फ़ाइल पढ़ने में त्रुटि: {str(e)}")

    raw_subject = msg.get("Subject", "ईमेल से आयातित डाक")
    subject = decode_mime_header(raw_subject) or filename

    from_header = msg.get("From", "")
    real_name, sender_email = parseaddr(from_header)
    sender_display = decode_mime_header(real_name) or sender_email or "सरकारी प्रेषक"
    sender_dept = infer_department_from_email(sender_email)

    date_header = msg.get("Date")
    letter_date_val = date.today()
    if date_header:
        try:
            parsed_dt = parsedate_to_datetime(date_header)
            if parsed_dt:
                letter_date_val = parsed_dt.date()
        except Exception:
            pass

    priority = "Normal"
    if any(w in subject.lower() for w in ["अति आवश्यक", "तत्काल", "urgent", "immediate", "top priority", "समय-सीमा"]):
        priority = "Urgent"

    body_parts = []
    attachments_to_save = []

    if msg.is_multipart():
        for part in msg.walk():
            ctype = part.get_content_type()
            cdisp = str(part.get("Content-Disposition", ""))
            fname = part.get_filename()
            if fname or "attachment" in cdisp.lower():
                clean_name = decode_mime_header(fname) or "संलग्नक"
                clean_name = sanitize_filename(clean_name)
                payload = part.get_payload(decode=True)
                if payload:
                    attachments_to_save.append((clean_name, payload, ctype))
            elif ctype == "text/plain" and "attachment" not in cdisp.lower():
                charset = part.get_content_charset() or "utf-8"
                try:
                    payload = part.get_payload(decode=True)
                    if payload:
                        body_parts.append(payload.decode(charset, errors="replace"))
                except Exception:
                    pass
    else:
        charset = msg.get_content_charset() or "utf-8"
        try:
            payload = msg.get_payload(decode=True)
            if payload:
                body_parts.append(payload.decode(charset, errors="replace"))
        except Exception:
            pass

    full_body = "\n".join(body_parts).strip()
    body_snippet = (full_body[:400] + "...") if len(full_body) > 400 else full_body
    notes = f"मूल प्रेषक: {sender_display} <{sender_email}>\nआयातित फ़ाइल: {filename}\n"
    if body_snippet:
        notes += f"\nईमेल सारांश:\n{body_snippet}\n"
    notes += f"\n[स्रोत: {source_label}] {hash_tag}"

    dak_no = get_next_dak_number(db)
    dak = DakRecord(
        dak_unique_no=dak_no,
        receipt_date=date.today(),
        letter_no=f"EML/{date.today().strftime('%Y%m%d')}",
        letter_date=letter_date_val,
        sender_name=sender_display,
        sender_department=sender_dept,
        sender_region="A",
        subject_hi=subject,
        subject_en=None,
        category="General",
        priority=priority,
        current_status="Pending",
        assigned_to="ईमेल आयात",
        summary_notes=notes
    )
    db.add(dak)
    db.flush()

    for fname, fpayload, ftype in attachments_to_save:
        stored_name = f"eml_dak_{dak.id}_{fname}"
        file_path = UPLOAD_DIR / stored_name
        with open(file_path, "wb") as f_out:
            f_out.write(fpayload)

        att = DakAttachment(
            dak_id=dak.id,
            original_filename=fname,
            stored_filepath=str(file_path),
            file_type=ftype,
            file_size_bytes=len(fpayload)
        )
        db.add(att)

    db.commit()
    db.refresh(dak)
    return dak, True


@router.post("/import-eml", response_model=DakRecordResponse)
async def import_dak_from_eml(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Imports an email (.eml / .msg) file directly into Inward Dak with attachments."""
    if not file.filename.lower().endswith(('.eml', '.msg', '.txt')):
        raise HTTPException(status_code=400, detail="कृपया .eml अथवा .msg प्रारूप की ईमेल फ़ाइल चुनें।")

    contents = await file.read()
    dak, _ = _import_eml_bytes(contents, file.filename, db)
    return dak


@router.post("/import-eml-batch")
async def import_dak_from_eml_batch(files: List[UploadFile] = File(...), db: Session = Depends(get_db)):
    """Imports multiple .eml / .msg files at once, skipping duplicates."""
    imported = []
    skipped = 0
    errors = []

    for f in files:
        if not f.filename.lower().endswith(('.eml', '.msg', '.txt')):
            errors.append(f"{f.filename}: अमान्य फ़ाइल प्रारूप")
            continue
        try:
            contents = await f.read()
            dak, created = _import_eml_bytes(contents, f.filename, db, skip_duplicate=True)
            if created:
                imported.append({"id": dak.id, "dak_unique_no": dak.dak_unique_no, "subject": dak.subject_hi, "filename": f.filename})
            else:
                skipped += 1
        except Exception as e:
            errors.append(f"{f.filename}: {str(e)}")

    return {
        "success": True,
        "imported_count": len(imported),
        "skipped_count": skipped,
        "error_count": len(errors),
        "imported": imported,
        "errors": errors,
    }


class WebmailJsonImport(BaseModel):
    subject: str
    sender_name: Optional[str] = "NIC वेबमेल प्रेषक"
    sender_email: Optional[str] = ""
    body: Optional[str] = ""
    source_url: Optional[str] = "https://mail.gov.in"


@router.post("/import-webmail-json", response_model=DakRecordResponse)
def import_dak_from_webmail_json(payload: WebmailJsonImport, db: Session = Depends(get_db)):
    """Direct 1-click import from an open mail.gov.in webmail tab via browser extension."""
    subject = (payload.subject or "mail.gov.in ईमेल").strip()
    sender_display = (payload.sender_name or payload.sender_email or "NIC वेबमेल प्रेषक").strip()
    sender_dept = infer_department_from_email(payload.sender_email or "")
    priority = "Urgent" if any(w in subject.lower() for w in ["अति आवश्यक", "तत्काल", "urgent", "immediate", "top priority"]) else "Normal"

    body_snippet = ((payload.body or "").strip()[:500] + "...") if len((payload.body or "").strip()) > 500 else (payload.body or "").strip()
    notes = f"मूल प्रेषक: {sender_display}"
    if payload.sender_email:
        notes += f" <{payload.sender_email}>"
    notes += f"\nस्रोत URL: {payload.source_url or 'mail.gov.in'}\n"
    if body_snippet:
        notes += f"\nईमेल सारांश:\n{body_snippet}\n"
    notes += "\n[स्रोत: mail.gov.in लाइव ब्राउज़र एक्सटेंशन]"

    dak_no = get_next_dak_number(db)
    dak = DakRecord(
        dak_unique_no=dak_no,
        receipt_date=date.today(),
        letter_no=f"WEBMAIL/{date.today().strftime('%Y%m%d')}",
        letter_date=date.today(),
        sender_name=sender_display,
        sender_department=sender_dept,
        sender_region="A",
        subject_hi=subject,
        subject_en=None,
        category="General",
        priority=priority,
        current_status="Pending",
        assigned_to="mail.gov.in लाइव आयात",
        summary_notes=notes
    )
    db.add(dak)
    db.commit()
    db.refresh(dak)
    return dak


# --- Auto-Watch Local Folder (e.g. Downloads) for .eml saved from mail.gov.in ---
_watcher_state = {
    "enabled": False,
    "watch_dir": str(Path.home() / "Downloads"),
    "last_scan_at": None,
    "total_auto_imported": 0,
    "recent_files": [],
}
_watcher_lock = threading.Lock()
_watcher_thread: Optional[threading.Thread] = None


def _scan_watch_dir_once() -> dict:
    watch_path = Path(_watcher_state["watch_dir"])
    if not watch_path.exists() or not watch_path.is_dir():
        return {"imported": [], "skipped": 0, "error": f"फ़ोल्डर नहीं मिला: {watch_path}"}

    db = SessionLocal()
    newly_imported = []
    skipped = 0
    try:
        eml_files = sorted(
            [p for p in watch_path.iterdir() if p.is_file() and p.suffix.lower() in (".eml", ".msg")],
            key=lambda p: p.stat().st_mtime,
            reverse=True,
        )[:50]

        for fpath in eml_files:
            try:
                contents = fpath.read_bytes()
                dak, created = _import_eml_bytes(
                    contents,
                    fpath.name,
                    db,
                    source_label="Downloads ऑटो-वॉच (.eml)",
                    skip_duplicate=True,
                )
                if created:
                    newly_imported.append({
                        "id": dak.id,
                        "dak_unique_no": dak.dak_unique_no,
                        "subject": dak.subject_hi,
                        "filename": fpath.name,
                        "imported_at": datetime.now().strftime("%H:%M:%S"),
                    })
                else:
                    skipped += 1
            except Exception:
                continue
    finally:
        db.close()

    with _watcher_lock:
        _watcher_state["last_scan_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        if newly_imported:
            _watcher_state["total_auto_imported"] += len(newly_imported)
            _watcher_state["recent_files"] = (newly_imported + _watcher_state["recent_files"])[:15]

    return {"imported": newly_imported, "skipped": skipped, "error": None}


def _watcher_loop():
    while _watcher_state["enabled"]:
        try:
            _scan_watch_dir_once()
        except Exception:
            pass
        for _ in range(5):
            if not _watcher_state["enabled"]:
                break
            time.sleep(1)


class WatcherToggleRequest(BaseModel):
    enabled: bool
    watch_dir: Optional[str] = None


@router.get("/eml-watcher/status")
def get_eml_watcher_status():
    return dict(_watcher_state)


@router.post("/eml-watcher/scan")
def scan_eml_folder_now():
    res = _scan_watch_dir_once()
    return {**res, "status": dict(_watcher_state)}


@router.post("/eml-watcher/toggle")
def toggle_eml_watcher(req: WatcherToggleRequest):
    global _watcher_thread
    if req.watch_dir and req.watch_dir.strip():
        _watcher_state["watch_dir"] = req.watch_dir.strip()

    _watcher_state["enabled"] = req.enabled
    if req.enabled and (_watcher_thread is None or not _watcher_thread.is_alive()):
        _watcher_thread = threading.Thread(target=_watcher_loop, daemon=True)
        _watcher_thread.start()

    return dict(_watcher_state)


@router.get("/extension/download")
def download_mail_gov_extension():
    """Packages the mail.gov.in Chrome/Edge Extension as a downloadable ZIP."""
    ext_dir = BASE_DIR / "extensions" / "mail_gov_importer"
    if not ext_dir.exists():
        raise HTTPException(status_code=404, detail="Extension directory not found")

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for file_path in ext_dir.rglob("*"):
            if file_path.is_file():
                zf.write(file_path, arcname=f"mail_gov_importer/{file_path.relative_to(ext_dir)}")
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/zip",
        headers={"Content-Disposition": "attachment; filename=mail_gov_dak_importer_extension.zip"},
    )
