"""Endpoints for telemetry stations and water-level readings."""
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from geoalchemy2.shape import to_shape
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.telemetry import TelemetryReading, TelemetryStation
from app.schemas.telemetry import TelemetryReadingResponse, TelemetryStationResponse

router = APIRouter(prefix="/telemetry", tags=["telemetry"])


def _latest_reading(db: Session, station_id: uuid.UUID) -> TelemetryReading | None:
    return db.scalar(
        select(TelemetryReading)
        .where(TelemetryReading.station_id == station_id)
        .order_by(TelemetryReading.measured_at.desc())
        .limit(1)
    )


def _trend(db: Session, station_id: uuid.UUID) -> str | None:
    readings = db.scalars(
        select(TelemetryReading)
        .where(TelemetryReading.station_id == station_id)
        .order_by(TelemetryReading.measured_at.desc())
        .limit(2)
    ).all()
    if len(readings) < 2 or readings[0].water_level is None or readings[1].water_level is None:
        return None
    diff = readings[0].water_level - readings[1].water_level
    if diff > 0.02:
        return "rising"
    if diff < -0.02:
        return "falling"
    return "stable"


def _to_station_response(db: Session, station: TelemetryStation) -> TelemetryStationResponse:
    point = to_shape(station.geometry)
    latest = _latest_reading(db, station.id)
    return TelemetryStationResponse(
        id=station.id,
        station_code=station.station_code,
        station_name=station.station_name,
        river_name=station.river_name,
        basin_name=station.basin_name,
        province_code=station.province_code,
        bank_level=station.bank_level,
        warning_level=station.warning_level,
        critical_level=station.critical_level,
        data_source=station.data_source,
        is_active=station.is_active,
        latitude=point.y,
        longitude=point.x,
        latest_water_level=latest.water_level if latest else None,
        latest_status=latest.status if latest else None,
        trend=_trend(db, station.id),
    )


@router.get("/stations", response_model=list[TelemetryStationResponse])
def list_stations(province_code: str | None = None, db: Session = Depends(get_db)):
    stmt = select(TelemetryStation).where(TelemetryStation.is_active.is_(True))
    if province_code:
        stmt = stmt.where(TelemetryStation.province_code == province_code)
    stations = db.scalars(stmt.order_by(TelemetryStation.station_name)).all()
    return [_to_station_response(db, s) for s in stations]


@router.get("/stations/{station_id}", response_model=TelemetryStationResponse)
def get_station(station_id: uuid.UUID, db: Session = Depends(get_db)):
    station = db.get(TelemetryStation, station_id)
    if station is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="ไม่พบสถานีโทรมาตรที่ระบุ")
    return _to_station_response(db, station)


@router.get("/stations/{station_id}/readings", response_model=list[TelemetryReadingResponse])
def get_station_readings(station_id: uuid.UUID, limit: int = 720, db: Session = Depends(get_db)):
    station = db.get(TelemetryStation, station_id)
    if station is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="ไม่พบสถานีโทรมาตรที่ระบุ")
    readings = db.scalars(
        select(TelemetryReading)
        .where(TelemetryReading.station_id == station_id)
        .order_by(TelemetryReading.measured_at.desc())
        .limit(limit)
    ).all()
    return list(reversed(readings))


@router.post("/sync")
def sync_telemetry() -> dict:
    """Placeholder for syncing readings from an external telemetry API.

    TELEMETRY_API_URL is not configured in development; this endpoint is a stub
    until a real provider is wired up per data_sources configuration.
    """
    return {"status": "skipped", "detail": "ยังไม่ได้ตั้งค่า TELEMETRY_API_URL — ใช้ข้อมูลจำลองในโหมดพัฒนา"}
