"""Request/response schemas for satellite search and processing jobs."""
import uuid
from datetime import date, datetime
from typing import Any

from pydantic import BaseModel

from app.models.processing_job import JobStatus, JobType


class SatelliteSearchRequest(BaseModel):
    aoi_geojson: dict[str, Any]
    start_date: date
    end_date: date
    satellite: str = "sentinel-1"
    max_cloud_cover: float | None = 30.0


class SatelliteSceneResponse(BaseModel):
    id: uuid.UUID
    provider: str
    satellite: str
    product_id: str
    acquisition_date: date
    cloud_cover: float | None
    tile_url: str | None

    model_config = {"from_attributes": True}


class FloodExtentProcessingRequest(BaseModel):
    event_id: uuid.UUID
    aoi_geojson: dict[str, Any]
    before_date: date
    after_date: date
    satellite: str = "sentinel-1"
    threshold: float = -16.0
    cloud_filter: bool = True


class ProcessingJobResponse(BaseModel):
    id: uuid.UUID
    job_type: JobType
    status: JobStatus
    progress: int
    input_parameters: dict[str, Any] | None
    output_result: dict[str, Any] | None
    error_message: str | None
    started_at: datetime | None
    completed_at: datetime | None

    model_config = {"from_attributes": True}
