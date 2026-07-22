"""Request/response schemas for administrative areas."""
import uuid

from pydantic import BaseModel

from app.models.administrative_area import AdminLevel


class AdministrativeAreaResponse(BaseModel):
    id: uuid.UUID
    admin_code: str
    admin_name: str
    admin_level: AdminLevel
    province_code: str | None
    district_code: str | None
    subdistrict_code: str | None
    population: int | None
    households: int | None

    model_config = {"from_attributes": True}
