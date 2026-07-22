"""CRUD and summary endpoints for flood events."""
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.dependencies.auth import get_current_user, require_roles
from app.core.database import get_db
from app.models.administrative_area import AdministrativeArea
from app.models.flood_event import FloodEvent
from app.models.flood_extent import FloodExtent
from app.models.impact_assessment import ImpactAssessment
from app.models.user import User, UserRole
from app.schemas.flood_event import (
    FloodEventCreate,
    FloodEventResponse,
    FloodEventSummary,
    FloodEventTimelinePoint,
    FloodEventUpdate,
)

router = APIRouter(prefix="/flood-events", tags=["flood-events"])

_EDITOR_ROLES = (UserRole.ADMINISTRATOR, UserRole.ANALYST)


@router.get("", response_model=list[FloodEventResponse])
def list_flood_events(
    status_filter: str | None = None,
    db: Session = Depends(get_db),
):
    stmt = select(FloodEvent)
    if status_filter:
        stmt = stmt.where(FloodEvent.status == status_filter)
    return db.scalars(stmt.order_by(FloodEvent.start_date.desc())).all()


@router.post("", response_model=FloodEventResponse, status_code=status.HTTP_201_CREATED)
def create_flood_event(
    payload: FloodEventCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(*_EDITOR_ROLES)),
):
    existing = db.scalar(select(FloodEvent).where(FloodEvent.event_code == payload.event_code))
    if existing is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, detail="รหัสเหตุการณ์นี้มีอยู่แล้วในระบบ")

    event = FloodEvent(**payload.model_dump(), created_by=current_user.id)
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


def _get_or_404(db: Session, event_id: uuid.UUID) -> FloodEvent:
    event = db.get(FloodEvent, event_id)
    if event is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="ไม่พบเหตุการณ์น้ำท่วมที่ระบุ")
    return event


@router.get("/{event_id}", response_model=FloodEventResponse)
def get_flood_event(event_id: uuid.UUID, db: Session = Depends(get_db)):
    return _get_or_404(db, event_id)


@router.put("/{event_id}", response_model=FloodEventResponse)
def update_flood_event(
    event_id: uuid.UUID,
    payload: FloodEventUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(*_EDITOR_ROLES)),
):
    event = _get_or_404(db, event_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(event, field, value)
    db.commit()
    db.refresh(event)
    return event


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_flood_event(
    event_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMINISTRATOR)),
):
    event = _get_or_404(db, event_id)
    db.delete(event)
    db.commit()


@router.get("/{event_id}/summary", response_model=FloodEventSummary)
def get_flood_event_summary(event_id: uuid.UUID, db: Session = Depends(get_db)):
    _get_or_404(db, event_id)

    total_area = db.scalar(
        select(func.coalesce(func.sum(FloodExtent.area_sq_km), 0.0)).where(FloodExtent.event_id == event_id)
    )

    assessments = db.scalars(
        select(ImpactAssessment).where(ImpactAssessment.event_id == event_id)
    ).all()

    # Impact assessments are computed at subdistrict level only (see impact_service.py), so
    # province/district counts are derived from each affected subdistrict's parent codes
    # rather than expecting separate province/district-level assessment rows.
    affected_admin_ids = {a.admin_area_id for a in assessments}
    affected_provinces: set[str] = set()
    affected_districts: set[str] = set()
    affected_subdistricts: set[str] = set()
    if affected_admin_ids:
        areas = db.scalars(
            select(AdministrativeArea).where(AdministrativeArea.id.in_(affected_admin_ids))
        ).all()
        for area in areas:
            if area.province_code:
                affected_provinces.add(area.province_code)
            if area.district_code:
                affected_districts.add(area.district_code)
            affected_subdistricts.add(area.admin_code)

    return FloodEventSummary(
        event_id=event_id,
        total_flooded_area_sq_km=round(total_area or 0.0, 2),
        affected_provinces=len(affected_provinces),
        affected_districts=len(affected_districts),
        affected_subdistricts=len(affected_subdistricts),
        affected_population=sum(a.affected_population for a in assessments),
        affected_agriculture_rai=round(sum(a.affected_agriculture_rai for a in assessments), 2),
        estimated_damage=round(sum(a.estimated_damage for a in assessments), 2),
    )


@router.get("/{event_id}/timeline", response_model=list[FloodEventTimelinePoint])
def get_flood_event_timeline(event_id: uuid.UUID, db: Session = Depends(get_db)):
    _get_or_404(db, event_id)
    extents = db.scalars(
        select(FloodExtent).where(FloodExtent.event_id == event_id).order_by(FloodExtent.analysis_date)
    ).all()
    return [
        FloodEventTimelinePoint(
            analysis_date=e.analysis_date, area_sq_km=e.area_sq_km, confidence_score=e.confidence_score
        )
        for e in extents
    ]
