"""Satellite search and flood-extent processing job endpoints.

Processing runs synchronously against the configured provider (mock by
default) and is modelled as a job for UI consistency with the eventual
Celery-backed implementation.
"""
import datetime as dt
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies.auth import require_roles
from app.core.database import get_db
from app.core.exceptions import AppError
from app.models.flood_event import FloodEvent
from app.models.processing_job import JobStatus, JobType, ProcessingJob
from app.models.satellite import SatelliteScene
from app.models.user import User, UserRole
from app.schemas.processing import (
    FloodExtentProcessingRequest,
    ProcessingJobResponse,
    SatelliteSceneResponse,
    SatelliteSearchRequest,
)
from app.services.gee.factory import get_processing_provider
from app.services.spatial.geo_utils import geojson_to_wkt

router = APIRouter(tags=["satellite-processing"])

_EDITOR_ROLES = (UserRole.ADMINISTRATOR, UserRole.ANALYST)


@router.get("/satellite/scenes", response_model=list[SatelliteSceneResponse])
def list_satellite_scenes(db: Session = Depends(get_db)):
    return db.scalars(select(SatelliteScene).order_by(SatelliteScene.acquisition_date.desc())).all()


@router.post("/satellite/search", response_model=list[SatelliteSceneResponse])
def search_satellite_scenes(
    payload: SatelliteSearchRequest,
    current_user: User = Depends(require_roles(*_EDITOR_ROLES)),
):
    """In development mode (GEE_ENABLED=false) this returns a small set of
    synthetic scene metadata spanning the requested date range instead of
    querying Google Earth Engine."""
    days_span = max((payload.end_date - payload.start_date).days, 1)
    step = max(days_span // 3, 1)
    scenes = []
    current = payload.start_date
    while current <= payload.end_date:
        scenes.append(
            SatelliteSceneResponse(
                id=uuid.uuid4(),
                provider="mock",
                satellite=payload.satellite,
                product_id=f"MOCK_{payload.satellite.upper()}_{current.isoformat()}",
                acquisition_date=current,
                cloud_cover=10.0,
                tile_url=None,
            )
        )
        current += dt.timedelta(days=step)
    return scenes


@router.post("/processing/flood-extent", response_model=ProcessingJobResponse, status_code=status.HTTP_202_ACCEPTED)
def start_flood_extent_processing(
    payload: FloodExtentProcessingRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(*_EDITOR_ROLES)),
):
    event = db.get(FloodEvent, payload.event_id)
    if event is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="ไม่พบเหตุการณ์น้ำท่วมที่ระบุ")

    job = ProcessingJob(
        job_type=JobType.FLOOD_EXTENT,
        status=JobStatus.PROCESSING,
        progress=10,
        input_parameters=payload.model_dump(mode="json"),
        started_at=dt.datetime.now(dt.timezone.utc),
        created_by=current_user.id,
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    try:
        provider = get_processing_provider()
        result = provider.classify_flood_extent(
            aoi_geojson=payload.aoi_geojson,
            before_date=payload.before_date,
            after_date=payload.after_date,
            satellite=payload.satellite,
            threshold=payload.threshold,
            cloud_filter=payload.cloud_filter,
        )
        job.status = JobStatus.COMPLETED
        job.progress = 100
        job.output_result = {
            "geometry": result.geometry,
            "area_sq_km": result.area_sq_km,
            "confidence_score": result.confidence_score,
            "water_area_before_sq_km": result.water_area_before_sq_km,
            "water_area_after_sq_km": result.water_area_after_sq_km,
            "metadata": result.metadata,
        }
        job.completed_at = dt.datetime.now(dt.timezone.utc)
    except AppError as exc:
        job.status = JobStatus.FAILED
        job.error_message = exc.message
        job.completed_at = dt.datetime.now(dt.timezone.utc)

    db.commit()
    db.refresh(job)
    return job


def _get_job_or_404(db: Session, job_id: uuid.UUID) -> ProcessingJob:
    job = db.get(ProcessingJob, job_id)
    if job is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="ไม่พบงานประมวลผลที่ระบุ")
    return job


@router.get("/processing/jobs/{job_id}", response_model=ProcessingJobResponse)
def get_processing_job(job_id: uuid.UUID, db: Session = Depends(get_db)):
    return _get_job_or_404(db, job_id)


@router.get("/processing/jobs/{job_id}/result")
def get_processing_job_result(job_id: uuid.UUID, db: Session = Depends(get_db)):
    job = _get_job_or_404(db, job_id)
    if job.status != JobStatus.COMPLETED:
        raise HTTPException(status.HTTP_409_CONFLICT, detail="งานประมวลผลยังไม่เสร็จสมบูรณ์")
    return job.output_result
