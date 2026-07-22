"""Infrastructure assets: hospitals, schools, roads, bridges, industrial areas."""
import enum

from geoalchemy2 import Geometry
from sqlalchemy import Enum, Float, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.mixins import UUIDPrimaryKeyMixin


class InfrastructureType(str, enum.Enum):
    HOSPITAL = "hospital"
    SCHOOL = "school"
    ROAD = "road"
    BRIDGE = "bridge"
    INDUSTRIAL = "industrial"
    COMMUNITY = "community"


class Infrastructure(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "infrastructure"

    infrastructure_type: Mapped[InfrastructureType] = mapped_column(
        Enum(InfrastructureType, name="infrastructure_type", native_enum=False), index=True, nullable=False
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    province_code: Mapped[str | None] = mapped_column(String(20), index=True, nullable=True)
    estimated_value: Mapped[float | None] = mapped_column(Float, nullable=True)
    geometry: Mapped[str] = mapped_column(
        Geometry(geometry_type="GEOMETRY", srid=4326, spatial_index=True), nullable=False
    )
    properties: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
