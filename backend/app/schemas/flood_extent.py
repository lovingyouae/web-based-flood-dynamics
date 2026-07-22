"""Request/response schemas for flood extent polygons."""
import uuid
from datetime import date, datetime
from typing import Any

from pydantic import BaseModel


class FloodExtentCreate(BaseModel):
    event_id: uuid.UUID
    satellite_scene_id: uuid.UUID | None = None
    analysis_date: date
    method: str
    threshold: float | None = None
    confidence_score: float | None = None
    geometry: dict[str, Any]


class FloodExtentResponse(BaseModel):
    id: uuid.UUID
    event_id: uuid.UUID
    satellite_scene_id: uuid.UUID | None
    analysis_date: date
    method: str
    threshold: float | None
    confidence_score: float | None
    area_sq_km: float
    raster_path: str | None
    created_at: datetime

    model_config = {"from_attributes": True}
