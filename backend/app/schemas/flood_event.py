"""Request/response schemas for flood events."""
import uuid
from datetime import date, datetime

from pydantic import BaseModel, Field

from app.models.flood_event import FloodEventStatus


class FloodEventCreate(BaseModel):
    event_code: str = Field(min_length=1, max_length=50)
    event_name: str = Field(min_length=1, max_length=255)
    description: str | None = None
    start_date: date
    end_date: date | None = None
    status: FloodEventStatus = FloodEventStatus.MONITORING
    province_codes: list[str] | None = None
    source: str | None = None


class FloodEventUpdate(BaseModel):
    event_name: str | None = Field(default=None, max_length=255)
    description: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    status: FloodEventStatus | None = None
    province_codes: list[str] | None = None
    source: str | None = None


class FloodEventResponse(BaseModel):
    id: uuid.UUID
    event_code: str
    event_name: str
    description: str | None
    start_date: date
    end_date: date | None
    status: FloodEventStatus
    province_codes: list[str] | None
    source: str | None
    created_by: uuid.UUID | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class FloodEventSummary(BaseModel):
    event_id: uuid.UUID
    total_flooded_area_sq_km: float
    affected_provinces: int
    affected_districts: int
    affected_subdistricts: int
    affected_population: int
    affected_agriculture_rai: float
    estimated_damage: float


class FloodEventTimelinePoint(BaseModel):
    analysis_date: date
    area_sq_km: float
    confidence_score: float | None
