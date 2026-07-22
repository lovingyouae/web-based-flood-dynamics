"""Land-use polygon model used for asset-value based damage estimation."""
from geoalchemy2 import Geometry
from sqlalchemy import Float, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.mixins import UUIDPrimaryKeyMixin


class LandUseArea(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "land_use_areas"

    land_use_code: Mapped[str] = mapped_column(String(20), index=True, nullable=False)
    land_use_name: Mapped[str] = mapped_column(String(255), nullable=False)
    land_use_group: Mapped[str] = mapped_column(String(100), nullable=False)
    asset_value_per_rai: Mapped[float | None] = mapped_column(Float, nullable=True)
    geometry: Mapped[str] = mapped_column(
        Geometry(geometry_type="MULTIPOLYGON", srid=4326, spatial_index=True), nullable=False
    )
