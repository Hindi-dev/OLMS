from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from backend.app.database import get_db
from backend.app.models.section import OrgSection
from backend.app.schemas.section import (
    SectionCreate, SectionUpdate, SectionResponse
)

router = APIRouter(prefix="/api/sections", tags=["Organization Sections"])

STANDARD_GOVT_SECTIONS = [
    {
        "name_hi": "प्रशासन अनुभाग",
        "name_en": "Administration Section",
        "section_code": "ADMIN",
        "head_officer": "अवर सचिव (प्रशासन) / US (Admin)",
        "description": "सामान्य प्रशासनिक मामले, कार्यालय व्यवस्था, वाहन एवं लॉजिस्टिक्स प्रबंधन।",
        "display_order": 1
    },
    {
        "name_hi": "लेखा एवं वित्त अनुभाग",
        "name_en": "Accounts & Finance Section",
        "section_code": "ACCOUNTS",
        "head_officer": "वरिष्ठ लेखा अधिकारी / Sr. Accounts Officer",
        "description": "वेतन, भत्ते, बजट आवंटन, व्यय निगरानी एवं लेखा परीक्षा मामले।",
        "display_order": 2
    },
    {
        "name_hi": "स्थापना अनुभाग",
        "name_en": "Establishment Section",
        "section_code": "ESTT",
        "head_officer": "अनुभाग अधिकारी (स्थापना) / Section Officer",
        "description": "अधिकारी-कर्मचारियों की सेवा पुस्तिकाएं, पदोन्नति, अवकाश, स्थानांतरण एवं कैडर नियंत्रण।",
        "display_order": 3
    },
    {
        "name_hi": "राजभाषा अनुभाग / प्रकोष्ठ",
        "name_en": "Official Language Cell",
        "section_code": "RAJBHASHA",
        "head_officer": "सहायक निदेशक (राजभाषा) / Assistant Director (OL)",
        "description": "राजभाषा अधिनियम व नियमों का अनुपालन, अनुवाद, हिंदी कार्यशालाएं, ओएलआईसी बैठकें एवं त्रैमासिक प्रगति रिपोर्ट।",
        "display_order": 4
    },
    {
        "name_hi": "सतर्कता अनुभाग",
        "name_en": "Vigilance Section",
        "section_code": "VIGILANCE",
        "head_officer": "मुख्य सतर्कता अधिकारी / CVO",
        "description": "सदाचार, अनुशासनात्मक कार्यवाही, सतर्कता जांच एवं निवारक सतर्कता मामले।",
        "display_order": 5
    },
    {
        "name_hi": "समन्वय अनुभाग",
        "name_en": "Coordination Section",
        "section_code": "COORD",
        "head_officer": "अनुभाग अधिकारी (समन्वय)",
        "description": "मंत्रालयीन विभागों एवं बाहरी निकायों के साथ अंतर्विभागीय समन्वय एवं सूचना संकलन।",
        "display_order": 6
    },
    {
        "name_hi": "भंडार एवं क्रय अनुभाग",
        "name_en": "Store & Purchase Section",
        "section_code": "STORE",
        "head_officer": "क्रय अधिकारी / GeM नोडल अधिकारी",
        "description": "जीईएम (GeM) पोर्टल द्वारा अधिप्राप्ति, स्टेशनरी, इन्वेंट्री एवं कार्यालय उपकरण क्रय।",
        "display_order": 7
    },
    {
        "name_hi": "सूचना प्रौद्योगिकी एवं कंप्यूटर अनुभाग",
        "name_en": "IT & Computers Section",
        "section_code": "IT",
        "head_officer": "प्रणाली विश्लेषक / वैज्ञानिक",
        "description": "हार्डवेयर, सॉफ्टवेयर, नेटवर्क, ई-ऑफिस, वेबसाइट प्रबंधन एवं साइबर सुरक्षा।",
        "display_order": 8
    },
    {
        "name_hi": "आरटीआई एवं लोक शिकायत प्रकोष्ठ",
        "name_en": "RTI & Public Grievance Cell",
        "section_code": "RTI",
        "head_officer": "केंद्रीय लोक सूचना अधिकारी (CPIO)",
        "description": "सूचना का अधिकार अधिनियम, 2005 के अंतर्गत प्राप्त आवेदनों एवं सीपीग्राम्स (CPGRAMS) जन शिकायतों का समयबद्ध निस्तारण।",
        "display_order": 9
    },
    {
        "name_hi": "संसद एवं नीति अनुभाग",
        "name_en": "Parliament & Policy Section",
        "section_code": "PARLIAMENT",
        "head_officer": "अनुभाग अधिकारी (संसद)",
        "description": "संसद प्रश्नों के उत्तर, आश्वासन, स्थायी समिति मामले एवं वार्षिक प्रतिवेदन।",
        "display_order": 10
    },
    {
        "name_hi": "प्रशिक्षण प्रकोष्ठ",
        "name_en": "Training Cell",
        "section_code": "TRAINING",
        "head_officer": "प्रशिक्षण समन्वयक",
        "description": "अधिकारियों व कर्मचारियों का सेवाकालीन एवं हिंदी भाषा/टंकण/आशुलिपि प्रशिक्षण।",
        "display_order": 11
    },
    {
        "name_hi": "तकनीकी / परिचालन प्रभाग",
        "name_en": "Technical & Operations Division",
        "section_code": "TECH",
        "head_officer": "प्रभागीय प्रमुख / तकनीकी निदेशक",
        "description": "विभाग के मूल अधिदेश (Core Mandate) से संबंधित तकनीकी एवं परिचालन गतिविधियां।",
        "display_order": 12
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
                OrgSection.head_officer.ilike(search_fmt)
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
            
    section = OrgSection(**section_in.model_dump())
    if section.section_code:
        section.section_code = section.section_code.strip().upper()
        
    db.add(section)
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
