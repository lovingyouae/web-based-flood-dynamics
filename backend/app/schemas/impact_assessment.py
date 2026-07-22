"""Request/response schemas for impact assessment."""
import uuid
from datetime import datetime

from pydantic import BaseModel

from app.models.impact_assessment import RiskLevel


class ImpactAssessmentCalculateRequest(BaseModel):
    event_id: uuid.UUID
    flood_extent_id: uuid.UUID | None = None
    asset_value_per_rai: float | None = None
    damage_factor: float | None = None
    severity_factor: float | None = None


class ImpactAssessmentResponse(BaseModel):
    id: uuid.UUID
    event_id: uuid.UUID
    admin_area_id: uuid.UUID
    admin_name: str | None = None
    admin_level: str | None = None
    flooded_area_sq_km: float
    flooded_area_rai: float
    affected_population: int
    affected_households: int
    affected_agriculture_rai: float
    affected_road_km: float
    affected_hospitals: int
    affected_schools: int
    affected_bridges: int
    estimated_damage: float
    risk_level: RiskLevel
    confidence_score: float | None
    calculated_at: datetime

    model_config = {"from_attributes": True}
