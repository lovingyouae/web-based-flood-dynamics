"""Flood-event report export endpoints: PDF, CSV, GeoJSON."""
import csv
import io
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.administrative_area import AdministrativeArea
from app.models.flood_event import FloodEvent
from app.models.flood_extent import FloodExtent
from app.models.impact_assessment import ImpactAssessment
from app.services.reports.pdf_report import build_flood_event_pdf
from app.services.spatial.geo_utils import feature_collection, to_feature

router = APIRouter(prefix="/reports", tags=["reports"])


def _get_event_or_404(db: Session, event_id: uuid.UUID) -> FloodEvent:
    event = db.get(FloodEvent, event_id)
    if event is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="ไม่พบเหตุการณ์น้ำท่วมที่ระบุ")
    return event


@router.get("/flood-event/{event_id}/pdf")
def report_pdf(event_id: uuid.UUID, db: Session = Depends(get_db)):
    event = _get_event_or_404(db, event_id)
    assessments = db.scalars(select(ImpactAssessment).where(ImpactAssessment.event_id == event_id)).all()
    admin_ids = {a.admin_area_id for a in assessments}
    admin_names = {}
    if admin_ids:
        areas = db.scalars(select(AdministrativeArea).where(AdministrativeArea.id.in_(admin_ids))).all()
        admin_names = {a.id: a.admin_name for a in areas}

    pdf_bytes = build_flood_event_pdf(event, assessments, admin_names)
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=flood_event_{event.event_code}.pdf"},
    )


@router.get("/flood-event/{event_id}/csv")
def report_csv(event_id: uuid.UUID, db: Session = Depends(get_db)):
    event = _get_event_or_404(db, event_id)
    assessments = db.scalars(select(ImpactAssessment).where(ImpactAssessment.event_id == event_id)).all()
    admin_ids = {a.admin_area_id for a in assessments}
    admin_names = {}
    if admin_ids:
        areas = db.scalars(select(AdministrativeArea).where(AdministrativeArea.id.in_(admin_ids))).all()
        admin_names = {a.id: a.admin_name for a in areas}

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        ["admin_name", "flooded_area_sq_km", "affected_population", "affected_households",
         "affected_agriculture_rai", "affected_road_km", "affected_hospitals", "affected_schools",
         "affected_bridges", "estimated_damage", "risk_level"]
    )
    for a in assessments:
        writer.writerow(
            [admin_names.get(a.admin_area_id, ""), a.flooded_area_sq_km, a.affected_population,
             a.affected_households, a.affected_agriculture_rai, a.affected_road_km, a.affected_hospitals,
             a.affected_schools, a.affected_bridges, a.estimated_damage, a.risk_level]
        )
    buffer.seek(0)
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=flood_event_{event.event_code}.csv"},
    )


@router.get("/flood-event/{event_id}/geojson")
def report_geojson(event_id: uuid.UUID, db: Session = Depends(get_db)):
    _get_event_or_404(db, event_id)
    extents = db.scalars(select(FloodExtent).where(FloodExtent.event_id == event_id)).all()
    features = [
        to_feature(
            e.geometry,
            {
                "id": str(e.id),
                "analysis_date": e.analysis_date.isoformat(),
                "method": e.method,
                "area_sq_km": e.area_sq_km,
                "confidence_score": e.confidence_score,
            },
        )
        for e in extents
    ]
    return feature_collection(features)
