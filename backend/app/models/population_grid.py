"""Gridded population dataset used as an alternative to areal-proportion estimation."""
from geoalchemy2 import Geometry
from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.mixins import UUIDPrimaryKeyMixin


class PopulationGrid(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "population_grids"

    grid_code: Mapped[str] = mapped_column(String(50), unique=True, index=True, nullable=False)
    population: Mapped[int] = mapped_column(Integer, nullable=False)
    households: Mapped[int | None] = mapped_column(Integer, nullable=True)
    reference_year: Mapped[int] = mapped_column(Integer, nullable=False)
    geometry: Mapped[str] = mapped_column(
        Geometry(geometry_type="MULTIPOLYGON", srid=4326, spatial_index=True), nullable=False
    )
