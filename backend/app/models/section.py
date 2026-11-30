from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.database import Base

class OrgSection(Base):
    __tablename__ = "org_sections"

    id = Column(Integer, primary_key=True, index=True)
    name_hi = Column(String(200), nullable=False, index=True) # e.g. प्रशासन अनुभाग
    name_en = Column(String(200), nullable=True, index=True)  # e.g. Administration Section
    section_code = Column(String(50), nullable=True, unique=True, index=True) # e.g. ADMIN, ACCOUNTS, OL
    head_officer = Column(String(150), nullable=True) # e.g. पदनाम / अन्य प्रभारी
    sao_name = Column(String(150), nullable=True)     # वरिष्ठ लेखा परीक्षा अधिकारी (SAO) का नाम
    aao_name = Column(String(150), nullable=True)     # सहायक लेखा परीक्षा अधिकारी (AAO) का नाम
    email = Column(String(150), nullable=True)
    phone = Column(String(50), nullable=True)
    room_no = Column(String(100), nullable=True) # e.g. कमरा सं. 102
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    display_order = Column(Integer, default=0, nullable=False)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    officials = relationship(
        "SectionOfficial", 
        back_populates="section", 
        cascade="all, delete-orphan",
        order_by="SectionOfficial.display_order.asc(), SectionOfficial.id.asc()"
    )

class SectionOfficial(Base):
    __tablename__ = "org_section_officials"

    id = Column(Integer, primary_key=True, index=True)
    section_id = Column(Integer, ForeignKey("org_sections.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(150), nullable=False) # e.g. श्री राजेश कुमार
    designation = Column(String(150), nullable=True) # e.g. वरिष्ठ लेखा परीक्षा अधिकारी (SAO), सहायक लेखा परीक्षा अधिकारी (AAO), वरिष्ठ लेखा परीक्षक, लेखा परीक्षक आदि
    role = Column(String(50), nullable=True, default="Staff") # e.g. SAO, AAO, Supervisor, Auditor, Staff
    phone = Column(String(50), nullable=True)
    email = Column(String(150), nullable=True)
    display_order = Column(Integer, default=0, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    section = relationship("OrgSection", back_populates="officials")

class OrgDesignation(Base):
    __tablename__ = "org_designations"

    id = Column(Integer, primary_key=True, index=True)
    name_hi = Column(String(150), unique=True, nullable=False, index=True) # e.g. वरिष्ठ लेखापरीक्षा अधिकारी
    name_en = Column(String(150), nullable=True) # e.g. Senior Audit Officer
    code = Column(String(50), nullable=True)     # e.g. SAO
    cadre_type = Column(String(50), nullable=True) # e.g. राजपत्रित / अराजपत्रित
    display_order = Column(Integer, default=0, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

    created_at = Column(DateTime, default=datetime.utcnow)
