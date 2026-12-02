from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from backend.app.database import get_db
from backend.app.models.section import OrgSection, SectionOfficial, OrgDesignation
from backend.app.models.employee import Employee
from backend.app.schemas.section import (
    SectionCreate, SectionUpdate, SectionResponse,
    SectionOfficialCreate, SectionOfficialUpdate, SectionOfficialResponse,
    DesignationCreate, DesignationResponse
)
from pydantic import BaseModel

class StaffPoolItem(BaseModel):
    id: int
    name_hi: str
    name_en: Optional[str] = None
    designation: str
    department: Optional[str] = None
    assigned_section_id: Optional[int] = None
    assigned_section_name: Optional[str] = None
    is_assigned: bool = False
    service_status: Optional[str] = "Active"

class AssignStaffRequest(BaseModel):
    name: str
    designation: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = "Staff"

router = APIRouter(prefix="/api/sections", tags=["Organization Sections"])

STANDARD_GOVT_SECTIONS = [
    {
        "name_hi": "एसएओ/प्रशासन",
        "name_en": "SAO / Administration",
        "section_code": "SAO-ADMIN",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (प्रशासन)",
        "display_order": 1
    },
    {
        "name_hi": "एसएओ/बुक्स व बजट",
        "name_en": "SAO / Books & Budget",
        "section_code": "SAO-BOOKS-BUDGET",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (बुक्स व बजट)",
        "display_order": 2
    },
    {
        "name_hi": "एसएओ/समन्वय",
        "name_en": "SAO / Coordination",
        "section_code": "SAO-COORD",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (समन्वय)",
        "display_order": 3
    },
    {
        "name_hi": "एसएओ/रिपोर्ट",
        "name_en": "SAO / Report",
        "section_code": "SAO-REPORT",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (रिपोर्ट)",
        "display_order": 4
    },
    {
        "name_hi": "एसएओ/आंतरिक नमूना लेखापरीक्षा",
        "name_en": "SAO / Internal Test Audit (ITA)",
        "section_code": "SAO-ITA",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (आ.न.ले.)",
        "display_order": 5
    },
    {
        "name_hi": "एसएओ/स्थापना व व्यय",
        "name_en": "SAO / Establishment & Expenditure",
        "section_code": "SAO-ESTT-EXP",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (स्थापना व व्यय)",
        "display_order": 6
    },
    {
        "name_hi": "एसएओ/भंडार",
        "name_en": "SAO / Stores",
        "section_code": "SAO-STORES",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (भंडार)",
        "display_order": 7
    },
    {
        "name_hi": "एसएओ/ईडीपी",
        "name_en": "SAO / EDP",
        "section_code": "SAO-EDP",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (ईडीपी)",
        "display_order": 8
    },
    {
        "name_hi": "एसएओ/निरीक्षण",
        "name_en": "SAO / Inspection",
        "section_code": "SAO-INSP",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (निरीक्षण)",
        "display_order": 9
    },
    {
        "name_hi": "एसएओ/एमआरवीसी",
        "name_en": "SAO / MRVC",
        "section_code": "SAO-MRVC",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (एमआरवीसी)",
        "display_order": 10
    },
    {
        "name_hi": "एसएओ/सवनि-I",
        "name_en": "SAO / Const-I",
        "section_code": "SAO-CONST-1",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (सवनि-I)",
        "display_order": 11
    },
    {
        "name_hi": "एसएओ/सवनि-II",
        "name_en": "SAO / Const-II",
        "section_code": "SAO-CONST-2",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (सवनि-II)",
        "display_order": 12
    },
    {
        "name_hi": "एसएओ/यातायात दावा सहित",
        "name_en": "SAO / Traffic including Claims",
        "section_code": "SAO-TRAFFIC-CLAIMS",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (यातायात दावा)",
        "display_order": 13
    },
    {
        "name_hi": "एसएओ-I, मुंबई सेंट्रल मंडल",
        "name_en": "SAO-I, Mumbai Central Division",
        "section_code": "SAO-BCT-1",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ-I (मुंबई सेंट्रल)",
        "display_order": 14
    },
    {
        "name_hi": "एसएओ/कावभ",
        "name_en": "SAO / Kavabh",
        "section_code": "SAO-KAVABH",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (कावभ)",
        "display_order": 15
    },
    {
        "name_hi": "एसएओ/प्रशिक्षण",
        "name_en": "SAO / Training",
        "section_code": "SAO-TRAINING",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (प्रशिक्षण)",
        "display_order": 16
    },
    {
        "name_hi": "एसएओ-I/वड़ोदरा मंडल",
        "name_en": "SAO-I / Vadodara Division",
        "section_code": "SAO-BRC-1",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ-I (वड़ोदरा मंडल)",
        "display_order": 17
    },
    {
        "name_hi": "एसएओ-I/अहमदाबाद",
        "name_en": "SAO-I / Ahmedabad",
        "section_code": "SAO-ADI-1",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ-I (अहमदाबाद)",
        "display_order": 18
    },
    {
        "name_hi": "एसएओ-I/सवनि/अहमदाबाद",
        "name_en": "SAO-I / Const / Ahmedabad",
        "section_code": "SAO-CONST-ADI-1",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ-I (सवनि/अहमदाबाद)",
        "display_order": 19
    },
    {
        "name_hi": "एसएओ-II/अहमदाबाद मंडल",
        "name_en": "SAO-II / Ahmedabad Division",
        "section_code": "SAO-ADI-2",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ-II (अहमदाबाद मंडल)",
        "display_order": 20
    },
    {
        "name_hi": "एसएओ/राजकोट मंडल",
        "name_en": "SAO / Rajkot Division",
        "section_code": "SAO-RJT",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (राजकोट मंडल)",
        "display_order": 21
    },
    {
        "name_hi": "एसएओ/भावनगर",
        "name_en": "SAO / Bhavnagar",
        "section_code": "SAO-BVP",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (भावनगर)",
        "display_order": 22
    },
    {
        "name_hi": "एसएओ-I/रतलाम मंडल",
        "name_en": "SAO-I / Ratlam Division",
        "section_code": "SAO-RTM-1",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ-I (रतलाम मंडल)",
        "display_order": 23
    },
    {
        "name_hi": "एसएओ-II/रतलाम मंडल",
        "name_en": "SAO-II / Ratlam Division",
        "section_code": "SAO-RTM-2",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ-II (रतलाम मंडल)",
        "display_order": 24
    },
    {
        "name_hi": "एसएओ/अजमेर यातायात",
        "name_en": "SAO / Ajmer Traffic",
        "section_code": "SAO-AII-TRAFFIC",
        "head_officer": "वरिष्ठ लेखा परीक्षा अधिकारी / एसएओ (अजमेर यातायात)",
        "display_order": 25
    }
]

@router.get("/", response_model=List[SectionResponse])
def get_sections(
    search: Optional[str] = None,
    is_active: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    query = db.query(OrgSection)
    if is_active is not None:
        query = query.filter(OrgSection.is_active == is_active)
    if search:
        search_fmt = f"%{search.strip()}%"
        query = query.filter(
            or_(
                OrgSection.name_hi.ilike(search_fmt),
                OrgSection.name_en.ilike(search_fmt),
                OrgSection.section_code.ilike(search_fmt),
                OrgSection.head_officer.ilike(search_fmt),
                OrgSection.sao_name.ilike(search_fmt),
                OrgSection.aao_name.ilike(search_fmt),
                OrgSection.officials.any(SectionOfficial.name.ilike(search_fmt)),
                OrgSection.officials.any(SectionOfficial.designation.ilike(search_fmt))
            )
        )
    return query.order_by(OrgSection.display_order.asc(), OrgSection.name_hi.asc()).all()

@router.post("/", response_model=SectionResponse)
def create_section(section_in: SectionCreate, db: Session = Depends(get_db)):
    if section_in.section_code and section_in.section_code.strip():
        existing = db.query(OrgSection).filter(
            OrgSection.section_code == section_in.section_code.strip()
        ).first()
        if existing:
            raise HTTPException(
                status_code=400, 
                detail=f"अनुभाग कोड '{section_in.section_code}' पहले से दर्ज है।"
            )
            
    data = section_in.model_dump()
    officials_data = data.pop("officials", None)

    section = OrgSection(**data)
    if section.section_code:
        section.section_code = section.section_code.strip().upper()
        
    db.add(section)
    db.flush()

    if officials_data:
        for idx, off in enumerate(officials_data):
            if off.get("name") and off["name"].strip():
                official = SectionOfficial(
                    section_id=section.id,
                    name=off["name"].strip(),
                    designation=off.get("designation"),
                    role=off.get("role") or "Staff",
                    phone=off.get("phone"),
                    email=off.get("email"),
                    display_order=off.get("display_order", idx + 1),
                    is_active=off.get("is_active", True)
                )
                db.add(official)

    db.commit()
    db.refresh(section)
    return section

@router.get("/{id}", response_model=SectionResponse)
def get_section(id: int, db: Session = Depends(get_db)):
    sec = db.query(OrgSection).filter(OrgSection.id == id).first()
    if not sec:
        raise HTTPException(status_code=404, detail="अनुभाग नहीं मिला")
    return sec

@router.put("/{id}", response_model=SectionResponse)
def update_section(id: int, section_up: SectionUpdate, db: Session = Depends(get_db)):
    sec = db.query(OrgSection).filter(OrgSection.id == id).first()
    if not sec:
        raise HTTPException(status_code=404, detail="अनुभाग नहीं मिला")
        
    update_data = section_up.model_dump(exclude_unset=True)
    officials_data = update_data.pop("officials", None)

    if "section_code" in update_data and update_data["section_code"]:
        update_data["section_code"] = update_data["section_code"].strip().upper()
        existing = db.query(OrgSection).filter(
            OrgSection.section_code == update_data["section_code"],
            OrgSection.id != id
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="यह अनुभाग कोड किसी अन्य अनुभाग द्वारा पहले से उपयोग में है।")
            
    for field, val in update_data.items():
        setattr(sec, field, val)
        
    if officials_data is not None:
        db.query(SectionOfficial).filter(SectionOfficial.section_id == id).delete()
        for idx, off in enumerate(officials_data):
            if off.get("name") and off["name"].strip():
                official = SectionOfficial(
                    section_id=id,
                    name=off["name"].strip(),
                    designation=off.get("designation"),
                    role=off.get("role") or "Staff",
                    phone=off.get("phone"),
                    email=off.get("email"),
                    display_order=off.get("display_order", idx + 1),
                    is_active=off.get("is_active", True)
                )
                db.add(official)

    db.commit()
    db.refresh(sec)
    return sec

@router.delete("/{id}")
def delete_section(id: int, db: Session = Depends(get_db)):
    sec = db.query(OrgSection).filter(OrgSection.id == id).first()
    if not sec:
        raise HTTPException(status_code=404, detail="अनुभाग नहीं मिला")
        
    db.delete(sec)
    db.commit()
    return {"message": f"अनुभाग '{sec.name_hi}' सफलतापूर्वक हटा दिया गया।"}

@router.get("/{id}/officials", response_model=List[SectionOfficialResponse])
def get_section_officials(id: int, db: Session = Depends(get_db)):
    sec = db.query(OrgSection).filter(OrgSection.id == id).first()
    if not sec:
        raise HTTPException(status_code=404, detail="अनुभाग नहीं मिला")
    return db.query(SectionOfficial).filter(
        SectionOfficial.section_id == id
    ).order_by(SectionOfficial.display_order.asc(), SectionOfficial.id.asc()).all()

@router.post("/{id}/officials", response_model=SectionOfficialResponse)
def add_section_official(id: int, official_in: SectionOfficialCreate, db: Session = Depends(get_db)):
    sec = db.query(OrgSection).filter(OrgSection.id == id).first()
    if not sec:
        raise HTTPException(status_code=404, detail="अनुभाग नहीं मिला")
    official = SectionOfficial(section_id=id, **official_in.model_dump())
    db.add(official)
    db.commit()
    db.refresh(official)
    return official

@router.put("/{id}/officials/{official_id}", response_model=SectionOfficialResponse)
def update_section_official(id: int, official_id: int, official_up: SectionOfficialUpdate, db: Session = Depends(get_db)):
    official = db.query(SectionOfficial).filter(
        SectionOfficial.id == official_id,
        SectionOfficial.section_id == id
    ).first()
    if not official:
        raise HTTPException(status_code=404, detail="अधिकारी विवरण नहीं मिला")
    for field, val in official_up.model_dump(exclude_unset=True).items():
        setattr(official, field, val)
    db.commit()
    db.refresh(official)
    return official

@router.delete("/{id}/officials/{official_id}")
def delete_section_official(id: int, official_id: int, db: Session = Depends(get_db)):
    official = db.query(SectionOfficial).filter(
        SectionOfficial.id == official_id,
        SectionOfficial.section_id == id
    ).first()
    if not official:
        raise HTTPException(status_code=404, detail="अधिकारी विवरण नहीं मिला")
    db.delete(official)
    db.commit()
    return {"message": "अधिकारी विवरण सफलतापूर्वक हटा दिया गया।"}

@router.post("/seed-defaults", response_model=List[SectionResponse])
def seed_default_sections(db: Session = Depends(get_db)):
    """Pre-populates standard central government sections if they do not exist."""
    created_sections = []
    for item in STANDARD_GOVT_SECTIONS:
        exists = db.query(OrgSection).filter(
            or_(
                OrgSection.section_code == item["section_code"],
                OrgSection.name_hi == item["name_hi"]
            )
        ).first()
        if not exists:
            sec = OrgSection(**item)
            db.add(sec)
            created_sections.append(sec)
            
    db.commit()
    return db.query(OrgSection).order_by(OrgSection.display_order.asc()).all()

OFFICIAL_AUDIT_DESIGNATIONS = [
    {"name_hi": "आशुलिपिक", "name_en": "Stenographer", "code": "STENO", "display_order": 1},
    {"name_hi": "कनिष्ठ अनुवाद अधिकारी", "name_en": "Junior Translation Officer", "code": "JTO", "display_order": 2},
    {"name_hi": "कल्याण सहायक", "name_en": "Welfare Assistant", "code": "WELFARE-ASST", "display_order": 3},
    {"name_hi": "डीईओ", "name_en": "Data Entry Operator", "code": "DEO", "display_order": 4},
    {"name_hi": "पर्यवेक्षक", "name_en": "Supervisor", "code": "SUP", "display_order": 5},
    {"name_hi": "बहुकार्यकर्मी", "name_en": "Multi-Tasking Staff (MTS)", "code": "MTS", "display_order": 6},
    {"name_hi": "लिपिक", "name_en": "Clerk", "code": "CLERK", "display_order": 7},
    {"name_hi": "लेखापरीक्षक", "name_en": "Auditor", "code": "AUD", "display_order": 8},
    {"name_hi": "वरिष्ठ अनुवाद अधिकारी", "name_en": "Senior Translation Officer", "code": "STO", "display_order": 9},
    {"name_hi": "वरिष्ठ लेखापरीक्षक", "name_en": "Senior Auditor", "code": "SR-AUD", "display_order": 10},
    {"name_hi": "वरिष्ठ लेखापरीक्षा अधिकारी", "name_en": "Senior Audit Officer", "code": "SAO", "display_order": 11},
    {"name_hi": "वरिष्ठ वैयक्तिक सचिव", "name_en": "Senior Private Secretary", "code": "SR-PS", "display_order": 12},
    {"name_hi": "सहायक पर्यवेक्षक", "name_en": "Assistant Supervisor", "code": "ASST-SUP", "display_order": 13},
    {"name_hi": "सहायक लेखापरीक्षा अधिकारी", "name_en": "Assistant Audit Officer", "code": "AAO", "display_order": 14},
    {"name_hi": "स्टाफ कार ड्राइवर", "name_en": "Staff Car Driver", "code": "DRIVER", "display_order": 15},
]

@router.get("/designations/list", response_model=List[DesignationResponse])
def get_designations(db: Session = Depends(get_db)):
    """Returns official sanctioned designations, seeding defaults if empty."""
    count = db.query(OrgDesignation).count()
    if count == 0:
        for item in OFFICIAL_AUDIT_DESIGNATIONS:
            d = OrgDesignation(**item)
            db.add(d)
        db.commit()
    return db.query(OrgDesignation).filter(
        OrgDesignation.is_active == True
    ).order_by(OrgDesignation.display_order.asc(), OrgDesignation.name_hi.asc()).all()

@router.post("/designations/list", response_model=DesignationResponse)
def create_designation(des_in: DesignationCreate, db: Session = Depends(get_db)):
    clean_name = des_in.name_hi.strip()
    existing = db.query(OrgDesignation).filter(OrgDesignation.name_hi == clean_name).first()
    if existing:
        return existing
    d = OrgDesignation(**des_in.model_dump())
    db.add(d)
    db.commit()
    db.refresh(d)
    return d

@router.delete("/designations/{id}")
def delete_designation(id: int, db: Session = Depends(get_db)):
    d = db.query(OrgDesignation).filter(OrgDesignation.id == id).first()
    if not d:
        raise HTTPException(status_code=404, detail="पदनाम नहीं मिला")
    db.delete(d)
    db.commit()
    return {"message": "पदनाम हटा दिया गया"}

@router.get("/staff-pool/all", response_model=List[StaffPoolItem])
def get_staff_pool(
    search: Optional[str] = None, 
    designation: Optional[str] = None, 
    db: Session = Depends(get_db)
):
    """Returns all 149 office staff members with their current section allocation status."""
    employees = db.query(Employee).filter(Employee.is_active == True).order_by(Employee.name_hi.asc()).all()
    
    officials = db.query(SectionOfficial).all()
    sections_map = {s.id: s.name_hi for s in db.query(OrgSection).all()}
    
    assignment_map = {}
    for off in officials:
        clean_name = off.name.strip()
        sec_name = sections_map.get(off.section_id, "")
        assignment_map[clean_name] = (off.section_id, sec_name)
        
    all_sections = db.query(OrgSection).all()
    result = []
    for emp in employees:
        clean_name = emp.name_hi.strip()
        sec_id, sec_name = assignment_map.get(clean_name, (None, None))
        
        # Check if set as SAO or AAO in any section
        if not sec_id:
            for sec_obj in all_sections:
                if (sec_obj.sao_name and clean_name in sec_obj.sao_name) or (sec_obj.aao_name and clean_name in sec_obj.aao_name):
                    sec_id = sec_obj.id
                    sec_name = sec_obj.name_hi
                    break
                    
        is_assigned = sec_id is not None
        
        if search:
            s_lower = search.strip().lower()
            if s_lower not in clean_name.lower() and s_lower not in (emp.designation or "").lower():
                continue
                
        if designation and designation.strip() and designation != "सभी":
            if designation.strip().lower() not in (emp.designation or "").lower():
                continue
                
        result.append(StaffPoolItem(
            id=emp.id,
            name_hi=emp.name_hi,
            name_en=emp.name_en,
            designation=emp.designation,
            department=emp.department,
            assigned_section_id=sec_id,
            assigned_section_name=sec_name,
            is_assigned=is_assigned,
            service_status=getattr(emp, "service_status", "Active") or "Active"
        ))
        
    return result

@router.post("/{id}/assign-staff", response_model=SectionOfficialResponse)
def assign_staff_to_section(id: int, req: AssignStaffRequest, db: Session = Depends(get_db)):
    """Assigns an official from the roster pool to the section (via Drag & Drop or 1-click)."""
    sec = db.query(OrgSection).filter(OrgSection.id == id).first()
    if not sec:
        raise HTTPException(status_code=404, detail="अनुभाग नहीं मिला")
        
    clean_name = req.name.strip()
    
    existing = db.query(SectionOfficial).filter(
        SectionOfficial.section_id == id,
        SectionOfficial.name == clean_name
    ).first()
    if existing:
        return existing
        
    role = req.role or "Staff"
    des = (req.designation or "").strip()
    if "वरिष्ठ लेखापरीक्षा अधिकारी" in des or "SAO" in des:
        role = "SAO"
        if not sec.sao_name:
            sec.sao_name = clean_name
    elif "सहायक लेखापरीक्षा अधिकारी" in des or "AAO" in des:
        role = "AAO"
        if not sec.aao_name:
            sec.aao_name = clean_name
    elif "पर्यवेक्षक" in des:
        role = "Supervisor"
        
    official = SectionOfficial(
        section_id=id,
        name=clean_name,
        designation=des,
        role=role,
        phone=req.phone,
        email=req.email,
        display_order=db.query(SectionOfficial).filter(SectionOfficial.section_id == id).count() + 1
    )
    db.add(official)
    db.commit()
    db.refresh(official)
    return official

@router.post("/{id}/unassign-staff")
def unassign_staff_from_section(id: int, name: str = Query(...), db: Session = Depends(get_db)):
    """Removes an official from the section."""
    clean_name = name.strip()
    officials = db.query(SectionOfficial).filter(
        SectionOfficial.section_id == id,
        SectionOfficial.name == clean_name
    ).all()
    for off in officials:
        db.delete(off)
        
    sec = db.query(OrgSection).filter(OrgSection.id == id).first()
    if sec:
        if sec.sao_name and clean_name in sec.sao_name:
            sec.sao_name = None
        if sec.aao_name and clean_name in sec.aao_name:
            sec.aao_name = None
            
    db.commit()
    return {"message": f"'{clean_name}' को अनुभाग से हटा दिया गया"}
