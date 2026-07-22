"""CRUD endpoints for analyzed flood extent polygons."""
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from geoalchemy2 import functions as geo_func
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies.auth import require_roles
from app.core.database import get_db
from app.models.flood_extent import FloodExtent
from app.models.user import User, UserRole
from app.schemas.flood_extent import FloodExtentCreate, FloodExtentResponse
from app.services.spatial.geo_utils import feature_collection, geojson_to_wkt, to_feature

router = APIRouter(prefix="/flood-extents", tags=["flood-extents"])


def _parse_bbox(bbox: str | None):
    if not bbox:
        return None
    parts = [float(p) for p in bbox.split(",")]
    if len(parts) != 4:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="รูปแบบ bbox ไม่ถูกต้อง ต้องเป็น minx,miny,maxx,maxy")
    return parts


@router.get("", response_model=list[FloodExtentResponse])
def list_flood_extents(
    event_id: uuid.UUID | None = None,
    bbox: str | None = Query(default=None, description="minx,miny,maxx,maxy in EPSG:4326"),
    db: Session = Depends(get_db),
):
    stmt = select(FloodExtent)
    if event_id:
        stmt = stmt.where(FloodExtent.event_id == event_id)
    box = _parse_bbox(bbox)
    if box:
        envelope = geo_func.ST_MakeEnvelope(*box, 4326)
        stmt = stmt.where(geo_func.ST_Intersects(FloodExtent.geometry, envelope))
    return db.scalars(stmt.order_by(FloodExtent.analysis_date.desc())).all()


@router.post("", response_model=FloodExtentResponse, status_code=status.HTTP_201_CREATED)
def create_flood_extent(
    payload: FloodExtentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMINISTRATOR, UserRole.ANALYST)),
):
    wkt = geojson_to_wkt(payload.geometry)
    area_sq_km = db.scalar(
        select(geo_func.ST_Area(geo_func.ST_GeogFromText(wkt)) / 1_000_000.0)
    )
    extent = FloodExtent(
        event_id=payload.event_id,
        satellite_scene_id=payload.satellite_scene_id,
        analysis_date=payload.analysis_date,
        method=payload.method,
        threshold=payload.threshold,
        confidence_score=payload.confidence_score,
        area_sq_km=round(area_sq_km or 0.0, 4),
        geometry=wkt,
    )
    db.add(extent)
    db.commit()
    db.refresh(extent)
    return extent


def _get_or_404(db: Session, extent_id: uuid.UUID) -> FloodExtent:
    extent = db.get(FloodExtent, extent_id)
    if extent is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="ไม่พบขอบเขตพื้นที่น้ำท่วมที่ระบุ")
    return extent


@router.get("/{extent_id}", response_model=FloodExtentResponse)
def get_flood_extent(extent_id: uuid.UUID, db: Session = Depends(get_db)):
    return _get_or_404(db, extent_id)


@router.delete("/{extent_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_flood_extent(
    extent_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMINISTRATOR, UserRole.ANALYST)),
):
    extent = _get_or_404(db, extent_id)
    db.delete(extent)
    db.commit()


@router.get("/{extent_id}/geojson")
def get_flood_extent_geojson(extent_id: uuid.UUID, db: Session = Depends(get_db)):
    extent = _get_or_404(db, extent_id)
    return feature_collection(
        [
            to_feature(
                extent.geometry,
                {
                    "id": str(extent.id),
                    "event_id": str(extent.event_id),
                    "analysis_date": extent.analysis_date.isoformat(),
                    "method": extent.method,
                    "area_sq_km": extent.area_sq_km,
                    "confidence_score": extent.confidence_score,
                },
            )
        ]
    )
