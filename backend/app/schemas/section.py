from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime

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
    pass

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

class SectionResponse(SectionBase):
    id: int
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)
