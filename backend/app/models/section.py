from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime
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
