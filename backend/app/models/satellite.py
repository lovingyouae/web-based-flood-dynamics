"""Satellite scene metadata model."""
from datetime import date

from geoalchemy2 import Geometry
from sqlalchemy import Date, Float, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.mixins import UUIDPrimaryKeyMixin


class SatelliteScene(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "satellite_scenes"

    provider: Mapped[str] = mapped_column(String(50), nullable=False)
    satellite: Mapped[str] = mapped_column(String(50), nullable=False)
    product_id: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    acquisition_date: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    cloud_cover: Mapped[float | None] = mapped_column(Float, nullable=True)
    polarization: Mapped[str | None] = mapped_column(String(20), nullable=True)
    orbit_direction: Mapped[str | None] = mapped_column(String(20), nullable=True)
    tile_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    metadata_json: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    geometry: Mapped[str] = mapped_column(
        Geometry(geometry_type="MULTIPOLYGON", srid=4326, spatial_index=True), nullable=False
    )
