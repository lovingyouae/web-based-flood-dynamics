"""Telemetry station and water-level reading models."""
import enum
import uuid
from datetime import datetime

from geoalchemy2 import Geometry
from sqlalchemy import Boolean, DateTime, Enum, Float, ForeignKey, String
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.mixins import UUIDPrimaryKeyMixin


class StationStatus(str, enum.Enum):
    NORMAL = "normal"
    WATCH = "watch"
    CRITICAL = "critical"
    NO_DATA = "no_data"


class TelemetryStation(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "telemetry_stations"

    station_code: Mapped[str] = mapped_column(String(50), unique=True, index=True, nullable=False)
    station_name: Mapped[str] = mapped_column(String(255), nullable=False)
    river_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    basin_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    province_code: Mapped[str | None] = mapped_column(String(20), index=True, nullable=True)
    bank_level: Mapped[float | None] = mapped_column(Float, nullable=True)
    warning_level: Mapped[float | None] = mapped_column(Float, nullable=True)
    critical_level: Mapped[float | None] = mapped_column(Float, nullable=True)
    geometry: Mapped[str] = mapped_column(
        Geometry(geometry_type="POINT", srid=4326, spatial_index=True), nullable=False
    )
    data_source: Mapped[str | None] = mapped_column(String(100), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    readings: Mapped[list["TelemetryReading"]] = relationship(
        back_populates="station", cascade="all, delete-orphan"
    )


class TelemetryReading(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "telemetry_readings"

    station_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("telemetry_stations.id", ondelete="CASCADE"), index=True, nullable=False
    )
    measured_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True, nullable=False)
    water_level: Mapped[float | None] = mapped_column(Float, nullable=True)
    discharge: Mapped[float | None] = mapped_column(Float, nullable=True)
    rainfall: Mapped[float | None] = mapped_column(Float, nullable=True)
    status: Mapped[StationStatus] = mapped_column(
        Enum(StationStatus, name="station_status", native_enum=False), default=StationStatus.NO_DATA, nullable=False
    )
    raw_data: Mapped[dict | None] = mapped_column(JSONB, nullable=True)

    station: Mapped["TelemetryStation"] = relationship(back_populates="readings")
