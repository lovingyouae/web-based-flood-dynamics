"""Request/response schemas for telemetry stations and readings."""
import uuid
from datetime import datetime

from pydantic import BaseModel

from app.models.telemetry import StationStatus


class TelemetryReadingResponse(BaseModel):
    id: uuid.UUID
    measured_at: datetime
    water_level: float | None
    discharge: float | None
    rainfall: float | None
    status: StationStatus

    model_config = {"from_attributes": True}


class TelemetryStationResponse(BaseModel):
    id: uuid.UUID
    station_code: str
    station_name: str
    river_name: str | None
    basin_name: str | None
    province_code: str | None
    bank_level: float | None
    warning_level: float | None
    critical_level: float | None
    data_source: str | None
    is_active: bool
    latitude: float
    longitude: float
    latest_water_level: float | None = None
    latest_status: StationStatus | None = None
    trend: str | None = None

    model_config = {"from_attributes": True}
