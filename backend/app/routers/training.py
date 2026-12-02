from typing import List, Optional
from datetime import date
from pathlib import Path
import shutil
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from fastapi.responses import FileResponse
from pydantic import BaseModel, field_validator
from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.app.database import get_db
from backend.app.models.employee import Employee
from backend.app.models.section import OrgSection, SectionOfficial
from backend.app.models.training import TrainingCourse, TrainingNomination
from backend.app.schemas.employee import EmployeeCreate, EmployeeUpdate, EmployeeResponse
from backend.app.schemas.training import (
    TrainingCourseCreate, TrainingCourseResponse,
    TrainingNominationCreate, TrainingNominationUpdate, TrainingNominationResponse
)
from backend.app.services.roster_importer import (
    generate_employee_template_excel,
    import_employees_from_file
)
from backend.app.config import TEMPLATE_DIR, UPLOAD_DIR

router = APIRouter(prefix="/api/training", tags=["Hindi Training Roster Management"])

@router.get("/employees/template")
def download_employee_template():
    template_file = TEMPLATE_DIR / "rajbhasha_employee_roster_template.xlsx"
    generate_employee_template_excel(template_file)
    return FileResponse(
        path=str(template_file),
        filename="rajbhasha_employee_roster_template.xlsx",
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    )

@router.delete("/employees/clear-all")
def clear_all_roster_data(db: Session = Depends(get_db)):
    db.query(TrainingNomination).delete()
    deleted_count = db.query(Employee).delete()
    db.commit()
    return {
        "success": True,
        "message": f"सफलतापूर्वक {deleted_count} कर्मचारियों एवं सभी नामांकनों का डेटा साफ़ कर दिया गया है।",
        "deleted_count": deleted_count
    }

@router.post("/employees/bulk-import")
async def bulk_import_employees(
    file: UploadFile = File(...),
    clear_existing: bool = Form(False),
    db: Session = Depends(get_db)
):
    ext = Path(file.filename).suffix.lower()
    if ext not in ('.xlsx', '.xls', '.csv'):
        raise HTTPException(status_code=400, detail="Only Excel (.xlsx) or CSV (.csv) files are supported.")
    
    if clear_existing:
        db.query(TrainingNomination).delete()
        db.query(Employee).delete()
        db.commit()

    temp_path = UPLOAD_DIR / f"temp_import_{file.filename}"
    with open(temp_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        result = import_employees_from_file(temp_path, db)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Import failed: {str(e)}")
    finally:
        if temp_path.exists():
            temp_path.unlink()

DEFAULT_COURSES = [
    {"course_code": "PRABODH", "name_hi": "प्रबोध (Prabodh)", "name_en": "Prabodh Course", "duration_months": 6, "description": "प्रारंभिक हिंदी पाठ्यक्रम (Category D कर्मचारियों के लिए)"},
    {"course_code": "PRAVEEN", "name_hi": "प्रवीण (Praveen)", "name_en": "Praveen Course", "duration_months": 6, "description": "मध्यम हिंदी पाठ्यक्रम (Category C एवं उत्तीर्ण प्रबोध कर्मचारियों के लिए)"},
    {"course_code": "PRAGYA", "name_hi": "प्राज्ञ (Pragya)", "name_en": "Pragya Course", "duration_months": 6, "description": "उच्च हिंदी पाठ्यक्रम (Category B एवं उत्तीर्ण प्रवीण कर्मचारियों के लिए)"},
    {"course_code": "PARANGAT", "name_hi": "पारंगत (Parangat)", "name_en": "Parangat Course", "duration_months": 6, "description": "छः माह का दीर्घकालिक पारंगत प्रशिक्षण कार्यक्रम"},
    {"course_code": "TYPING", "name_hi": "हिंदी टंकण (Hindi Typing)", "name_en": "Hindi Typing", "duration_months": 6, "description": "कनिष्ठ लिपिकों एवं टंककों के लिए अनिवार्य कंप्यूटर टंकण"},
    {"course_code": "STENO", "name_hi": "हिंदी आशुलिपि (Hindi Stenography)", "name_en": "Hindi Stenography", "duration_months": 12, "description": "अंग्रेजी आशुलिपिकों के लिए हिंदी स्टेनो प्रशिक्षण"}
]

@router.get("/courses", response_model=List[TrainingCourseResponse])
def get_courses(db: Session = Depends(get_db)):
    # Auto-seed standard courses if empty
    existing = db.query(TrainingCourse).all()
    if not existing:
        for c in DEFAULT_COURSES:
            db.add(TrainingCourse(**c))
        db.commit()
        existing = db.query(TrainingCourse).all()
    return existing

@router.get("/employees", response_model=List[EmployeeResponse])
def get_employees(
    category: Optional[str] = None, # A, B, C, D
    department: Optional[str] = None,
    service_status: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Employee).filter(Employee.is_active == True)
    if category:
        query = query.filter(Employee.employee_category == category.upper())
    if department:
        query = query.filter(Employee.department == department)
    if service_status:
        query = query.filter(Employee.service_status == service_status)
    if search:
        s_fmt = f"%{search}%"
        query = query.filter(
            (Employee.name_hi.ilike(s_fmt)) |
            (Employee.name_en.ilike(s_fmt)) |
            (Employee.emp_code.ilike(s_fmt)) |
            (Employee.designation.ilike(s_fmt))
        )
    return query.order_by(Employee.name_hi.asc()).all()

@router.post("/employees", response_model=EmployeeResponse)
def create_employee(emp_in: EmployeeCreate, db: Session = Depends(get_db)):
    existing = db.query(Employee).filter(Employee.emp_code == emp_in.emp_code).first()
    if existing:
        raise HTTPException(status_code=400, detail="Employee code already exists")
    
    emp = Employee(**emp_in.model_dump())
    db.add(emp)
    db.commit()
    db.refresh(emp)
    return emp

@router.put("/employees/{id}", response_model=EmployeeResponse)
def update_employee(id: int, emp_up: EmployeeUpdate, db: Session = Depends(get_db)):
    emp = db.query(Employee).filter(Employee.id == id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    for f, v in emp_up.model_dump(exclude_unset=True).items():
        setattr(emp, f, v)
        
    db.commit()
    db.refresh(emp)
    return emp

@router.delete("/employees/{id}")
def delete_employee(id: int, db: Session = Depends(get_db)):
    emp = db.query(Employee).filter(Employee.id == id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    db.delete(emp)
    db.commit()
    return {"message": "Employee deleted successfully"}

@router.get("/employees/{id}/full-profile")
def get_employee_full_profile(id: int, db: Session = Depends(get_db)):
    emp = db.query(Employee).filter(Employee.id == id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")

    clean_name = (emp.name_hi or "").strip()
    assigned_sections = []
    seen_sec_ids = set()

    if clean_name:
        official_rows = db.query(SectionOfficial).filter(SectionOfficial.name == clean_name).all()
        for off in official_rows:
            sec = db.query(OrgSection).filter(OrgSection.id == off.section_id).first()
            if sec and sec.id not in seen_sec_ids:
                seen_sec_ids.add(sec.id)
                assigned_sections.append({
                    "section_id": sec.id,
                    "name_hi": sec.name_hi,
                    "name_en": sec.name_en,
                    "section_code": sec.section_code,
                    "role": off.role or "Staff",
                    "room_no": sec.room_no,
                })

        for sec in db.query(OrgSection).all():
            if sec.id in seen_sec_ids:
                continue
            if (sec.sao_name and clean_name in sec.sao_name) or (sec.aao_name and clean_name in sec.aao_name):
                seen_sec_ids.add(sec.id)
                role = "SAO" if (sec.sao_name and clean_name in sec.sao_name) else "AAO"
                assigned_sections.append({
                    "section_id": sec.id,
                    "name_hi": sec.name_hi,
                    "name_en": sec.name_en,
                    "section_code": sec.section_code,
                    "role": role,
                    "room_no": sec.room_no,
                })

    noms = (
        db.query(TrainingNomination, TrainingCourse)
        .join(TrainingCourse, TrainingNomination.course_id == TrainingCourse.id)
        .filter(TrainingNomination.employee_id == emp.id)
        .order_by(TrainingNomination.id.desc())
        .all()
    )
    nominations_list = [
        {
            "id": nom.id,
            "course_id": course.id,
            "course_code": course.course_code,
            "course_name_hi": course.name_hi,
            "status": nom.status,
            "batch_number": nom.batch_number,
            "training_center": nom.training_center,
            "nomination_date": nom.nomination_date.isoformat() if nom.nomination_date else None,
            "result_grade": nom.result_grade,
            "remarks": nom.remarks,
        }
        for nom, course in noms
    ]

    return {
        "employee": EmployeeResponse.model_validate(emp),
        "sections": assigned_sections,
        "nominations": nominations_list,
    }

@router.get("/nominations", response_model=List[TrainingNominationResponse])
def get_nominations(
    course_code: Optional[str] = None,
    status: Optional[str] = None,
    batch: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(TrainingNomination).join(TrainingCourse)
    if course_code:
        query = query.filter(TrainingCourse.course_code == course_code.upper())
    if status:
        query = query.filter(TrainingNomination.status == status)
    if batch:
        query = query.filter(TrainingNomination.batch_number == batch)
    return query.order_by(TrainingNomination.id.desc()).all()

@router.post("/nominations", response_model=TrainingNominationResponse)
def create_nomination(nom_in: TrainingNominationCreate, db: Session = Depends(get_db)):
    emp = db.query(Employee).filter(Employee.id == nom_in.employee_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
        
    course = db.query(TrainingCourse).filter(TrainingCourse.id == nom_in.course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Training course not found")

    nomination = TrainingNomination(**nom_in.model_dump())
    db.add(nomination)
    db.commit()
    db.refresh(nomination)
    return nomination

@router.put("/nominations/{id}", response_model=TrainingNominationResponse)
def update_nomination(id: int, nom_up: TrainingNominationUpdate, db: Session = Depends(get_db)):
    nom = db.query(TrainingNomination).filter(TrainingNomination.id == id).first()
    if not nom:
        raise HTTPException(status_code=404, detail="Nomination not found")
        
    for f, v in nom_up.model_dump(exclude_unset=True).items():
        setattr(nom, f, v)
        
    db.commit()
    db.refresh(nom)
    return nom

VALID_SERVICE_STATUSES = {"Active", "On Deputation", "Retired", "Transferred", "Technically Resigned"}


class ServiceStatusUpdate(BaseModel):
    service_status: str
    status_effective_date: Optional[date] = None
    remarks: Optional[str] = None

    @field_validator("status_effective_date", mode="before")
    @classmethod
    def empty_date_to_none(cls, v):
        if v == "" or (isinstance(v, str) and not v.strip()):
            return None
        return v


@router.patch("/employees/{id}/service-status", response_model=EmployeeResponse)
def update_employee_service_status(id: int, payload: ServiceStatusUpdate, db: Session = Depends(get_db)):
    if payload.service_status not in VALID_SERVICE_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"अमान्य सेवा स्थिति। मान्य विकल्प: {', '.join(sorted(VALID_SERVICE_STATUSES))}"
        )
    emp = db.query(Employee).filter(Employee.id == id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")

    emp.service_status = payload.service_status
    emp.status_effective_date = payload.status_effective_date
    if payload.remarks is not None:
        emp.remarks = payload.remarks.strip() or None
    db.commit()
    db.refresh(emp)
    return emp


@router.get("/roster-summary")
def get_roster_summary(db: Session = Depends(get_db)):
    total_emp = db.query(func.count(Employee.id)).filter(Employee.is_active == True).scalar() or 0
    cat_a = db.query(func.count(Employee.id)).filter(Employee.is_active == True, Employee.employee_category == "A").scalar() or 0
    cat_b = db.query(func.count(Employee.id)).filter(Employee.is_active == True, Employee.employee_category == "B").scalar() or 0
    cat_c = db.query(func.count(Employee.id)).filter(Employee.is_active == True, Employee.employee_category == "C").scalar() or 0
    cat_d = db.query(func.count(Employee.id)).filter(Employee.is_active == True, Employee.employee_category == "D").scalar() or 0

    st_active = db.query(func.count(Employee.id)).filter(Employee.is_active == True, Employee.service_status == "Active").scalar() or 0
    st_deputation = db.query(func.count(Employee.id)).filter(Employee.is_active == True, Employee.service_status == "On Deputation").scalar() or 0
    st_retired = db.query(func.count(Employee.id)).filter(Employee.is_active == True, Employee.service_status == "Retired").scalar() or 0
    st_transferred = db.query(func.count(Employee.id)).filter(Employee.is_active == True, Employee.service_status == "Transferred").scalar() or 0
    st_tech_resigned = db.query(func.count(Employee.id)).filter(Employee.is_active == True, Employee.service_status == "Technically Resigned").scalar() or 0

    pending_nominations = db.query(func.count(TrainingNomination.id)).filter(TrainingNomination.status == "Pending Nomination").scalar() or 0
    under_training = db.query(func.count(TrainingNomination.id)).filter(TrainingNomination.status == "Under Training").scalar() or 0
    passed = db.query(func.count(TrainingNomination.id)).filter(TrainingNomination.status == "Passed").scalar() or 0

    return {
        "total_employees": total_emp,
        "by_category": {
            "A": cat_a,
            "B": cat_b,
            "C": cat_c,
            "D": cat_d
        },
        "by_service_status": {
            "Active": st_active,
            "On Deputation": st_deputation,
            "Retired": st_retired,
            "Transferred": st_transferred,
            "Technically Resigned": st_tech_resigned
        },
        "nomination_stats": {
            "pending": pending_nominations,
            "under_training": under_training,
            "passed": passed
        }
    }
