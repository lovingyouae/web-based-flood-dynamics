"""Endpoints for provinces, districts, and subdistricts."""
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.administrative_area import AdministrativeArea, AdminLevel
from app.schemas.administrative_area import AdministrativeAreaResponse
from app.services.spatial.geo_utils import geometry_to_geojson

router = APIRouter(prefix="/administrative-areas", tags=["administrative-areas"])


def _list_by_level(db: Session, level: AdminLevel, parent_code: str | None, parent_field: str | None):
    stmt = select(AdministrativeArea).where(AdministrativeArea.admin_level == level)
    if parent_code and parent_field:
        stmt = stmt.where(getattr(AdministrativeArea, parent_field) == parent_code)
    return db.scalars(stmt.order_by(AdministrativeArea.admin_name)).all()


@router.get("/provinces", response_model=list[AdministrativeAreaResponse])
def list_provinces(db: Session = Depends(get_db)):
    return _list_by_level(db, AdminLevel.PROVINCE, None, None)


@router.get("/districts", response_model=list[AdministrativeAreaResponse])
def list_districts(province_code: str | None = None, db: Session = Depends(get_db)):
    return _list_by_level(db, AdminLevel.DISTRICT, province_code, "province_code")


@router.get("/subdistricts", response_model=list[AdministrativeAreaResponse])
def list_subdistricts(district_code: str | None = None, db: Session = Depends(get_db)):
    return _list_by_level(db, AdminLevel.SUBDISTRICT, district_code, "district_code")


@router.get("/{code}", response_model=AdministrativeAreaResponse)
def get_area(code: str, db: Session = Depends(get_db)):
    area = db.scalar(select(AdministrativeArea).where(AdministrativeArea.admin_code == code))
    if area is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="ไม่พบเขตการปกครองที่ระบุ")
    return area


@router.get("/boundaries/geojson")
def list_boundaries_geojson(
    level: AdminLevel,
    parent_code: str | None = None,
    db: Session = Depends(get_db),
):
    """Return a FeatureCollection for a given admin level, used by the map layer control."""
    parent_field = {
        AdminLevel.PROVINCE: None,
        AdminLevel.DISTRICT: "province_code",
        AdminLevel.SUBDISTRICT: "district_code",
    }[level]
    areas = _list_by_level(db, level, parent_code, parent_field)
    return {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "geometry": geometry_to_geojson(area.geometry),
                "properties": {
                    "admin_code": area.admin_code,
                    "admin_name": area.admin_name,
                    "admin_level": area.admin_level,
                    "population": area.population,
                    "households": area.households,
                },
            }
            for area in areas
        ],
    }


@router.get("/{code}/geometry")
def get_area_geometry(code: str, db: Session = Depends(get_db)):
    area = db.scalar(select(AdministrativeArea).where(AdministrativeArea.admin_code == code))
    if area is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="ไม่พบเขตการปกครองที่ระบุ")
    return {
        "type": "Feature",
        "geometry": geometry_to_geojson(area.geometry),
        "properties": {
            "admin_code": area.admin_code,
            "admin_name": area.admin_name,
            "admin_level": area.admin_level,
            "population": area.population,
            "households": area.households,
        },
    }
