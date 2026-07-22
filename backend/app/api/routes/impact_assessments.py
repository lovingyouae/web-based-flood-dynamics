"""Endpoints to trigger and retrieve flood impact assessments."""
import csv
import io
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies.auth import require_roles
from app.core.database import get_db
from app.models.administrative_area import AdministrativeArea
from app.models.flood_event import FloodEvent
from app.models.impact_assessment import ImpactAssessment
from app.models.user import User, UserRole
from app.schemas.impact_assessment import ImpactAssessmentCalculateRequest, ImpactAssessmentResponse
from app.services.spatial.impact_service import calculate_impact_assessment

router = APIRouter(prefix="/impact-assessments", tags=["impact-assessments"])


def _to_response(db: Session, assessment: ImpactAssessment) -> ImpactAssessmentResponse:
    area = db.get(AdministrativeArea, assessment.admin_area_id)
    return ImpactAssessmentResponse(
        id=assessment.id,
        event_id=assessment.event_id,
        admin_area_id=assessment.admin_area_id,
        admin_name=area.admin_name if area else None,
        admin_level=area.admin_level if area else None,
        flooded_area_sq_km=assessment.flooded_area_sq_km,
        flooded_area_rai=assessment.flooded_area_rai,
        affected_population=assessment.affected_population,
        affected_households=assessment.affected_households,
        affected_agriculture_rai=assessment.affected_agriculture_rai,
        affected_road_km=assessment.affected_road_km,
        affected_hospitals=assessment.affected_hospitals,
        affected_schools=assessment.affected_schools,
        affected_bridges=assessment.affected_bridges,
        estimated_damage=assessment.estimated_damage,
        risk_level=assessment.risk_level,
        confidence_score=assessment.confidence_score,
        calculated_at=assessment.calculated_at,
    )


@router.post("/calculate", response_model=list[ImpactAssessmentResponse])
def calculate(
    payload: ImpactAssessmentCalculateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMINISTRATOR, UserRole.ANALYST)),
):
    event = db.get(FloodEvent, payload.event_id)
    if event is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="ไม่พบเหตุการณ์น้ำท่วมที่ระบุ")

    assessments = calculate_impact_assessment(
        db,
        event_id=payload.event_id,
        flood_extent_id=payload.flood_extent_id,
        asset_value_per_rai=payload.asset_value_per_rai,
        damage_factor=payload.damage_factor,
        severity_factor=payload.severity_factor,
    )
    return [_to_response(db, a) for a in assessments]


@router.get("", response_model=list[ImpactAssessmentResponse])
def list_impact_assessments(event_id: uuid.UUID | None = None, db: Session = Depends(get_db)):
    stmt = select(ImpactAssessment)
    if event_id:
        stmt = stmt.where(ImpactAssessment.event_id == event_id)
    assessments = db.scalars(stmt.order_by(ImpactAssessment.estimated_damage.desc())).all()
    return [_to_response(db, a) for a in assessments]


@router.get("/{assessment_id}", response_model=ImpactAssessmentResponse)
def get_impact_assessment(assessment_id: uuid.UUID, db: Session = Depends(get_db)):
    assessment = db.get(ImpactAssessment, assessment_id)
    if assessment is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="ไม่พบผลการประเมินผลกระทบที่ระบุ")
    return _to_response(db, assessment)


@router.get("/event/{event_id}", response_model=list[ImpactAssessmentResponse])
def get_impact_assessments_for_event(event_id: uuid.UUID, db: Session = Depends(get_db)):
    assessments = db.scalars(
        select(ImpactAssessment).where(ImpactAssessment.event_id == event_id)
    ).all()
    return [_to_response(db, a) for a in assessments]


@router.get("/event/{event_id}/export")
def export_impact_assessments_csv(event_id: uuid.UUID, db: Session = Depends(get_db)):
    assessments = db.scalars(
        select(ImpactAssessment).where(ImpactAssessment.event_id == event_id)
    ).all()

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        [
            "admin_name",
            "admin_level",
            "flooded_area_sq_km",
            "flooded_area_rai",
            "affected_population",
            "affected_households",
            "affected_agriculture_rai",
            "affected_road_km",
            "affected_hospitals",
            "affected_schools",
            "affected_bridges",
            "estimated_damage",
            "risk_level",
            "confidence_score",
        ]
    )
    for a in assessments:
        response = _to_response(db, a)
        writer.writerow(
            [
                response.admin_name,
                response.admin_level,
                response.flooded_area_sq_km,
                response.flooded_area_rai,
                response.affected_population,
                response.affected_households,
                response.affected_agriculture_rai,
                response.affected_road_km,
                response.affected_hospitals,
                response.affected_schools,
                response.affected_bridges,
                response.estimated_damage,
                response.risk_level,
                response.confidence_score,
            ]
        )

    buffer.seek(0)
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=impact_assessment_{event_id}.csv"},
    )
