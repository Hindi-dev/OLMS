from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import datetime

class DesignationBase(BaseModel):
    name_hi: str
    name_en: Optional[str] = None
    code: Optional[str] = None
    cadre_type: Optional[str] = None
    display_order: int = 0
    is_active: bool = True

class DesignationCreate(DesignationBase):
    pass

class DesignationUpdate(BaseModel):
    name_hi: Optional[str] = None
    name_en: Optional[str] = None
    code: Optional[str] = None
    cadre_type: Optional[str] = None
    display_order: Optional[int] = None
    is_active: Optional[bool] = None

class DesignationResponse(DesignationBase):
    id: int
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class SectionOfficialBase(BaseModel):
    name: str
    designation: Optional[str] = None
    role: Optional[str] = "Staff"
    phone: Optional[str] = None
    email: Optional[str] = None
    display_order: int = 0
    is_active: bool = True

class SectionOfficialCreate(SectionOfficialBase):
    pass

class SectionOfficialUpdate(BaseModel):
    name: Optional[str] = None
    designation: Optional[str] = None
    role: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    display_order: Optional[int] = None
    is_active: Optional[bool] = None

class SectionOfficialResponse(SectionOfficialBase):
    id: int
    section_id: int
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)

class SectionBase(BaseModel):
    name_hi: str
    name_en: Optional[str] = None
    section_code: Optional[str] = None
    head_officer: Optional[str] = None
    sao_name: Optional[str] = None
    aao_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    room_no: Optional[str] = None
    description: Optional[str] = None
    is_active: bool = True
    display_order: int = 0

class SectionCreate(SectionBase):
    officials: Optional[List[SectionOfficialCreate]] = None

class SectionUpdate(BaseModel):
    name_hi: Optional[str] = None
    name_en: Optional[str] = None
    section_code: Optional[str] = None
    head_officer: Optional[str] = None
    sao_name: Optional[str] = None
    aao_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    room_no: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None
    display_order: Optional[int] = None
    officials: Optional[List[SectionOfficialCreate]] = None

class SectionResponse(SectionBase):
    id: int
    created_at: datetime
    updated_at: datetime
    officials: List[SectionOfficialResponse] = []
    model_config = ConfigDict(from_attributes=True)
