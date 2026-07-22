"""Administrative boundary model: province / district / subdistrict."""
import enum
import uuid

from geoalchemy2 import Geometry
from sqlalchemy import Enum, ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.mixins import UUIDPrimaryKeyMixin


class AdminLevel(str, enum.Enum):
    PROVINCE = "province"
    DISTRICT = "district"
    SUBDISTRICT = "subdistrict"


class AdministrativeArea(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "administrative_areas"

    admin_code: Mapped[str] = mapped_column(String(20), unique=True, index=True, nullable=False)
    admin_name: Mapped[str] = mapped_column(String(255), nullable=False)
    admin_level: Mapped[AdminLevel] = mapped_column(
        Enum(AdminLevel, name="admin_level", native_enum=False), nullable=False, index=True
    )
    province_code: Mapped[str | None] = mapped_column(String(20), index=True, nullable=True)
    district_code: Mapped[str | None] = mapped_column(String(20), index=True, nullable=True)
    subdistrict_code: Mapped[str | None] = mapped_column(String(20), index=True, nullable=True)
    population: Mapped[int | None] = mapped_column(Integer, nullable=True)
    households: Mapped[int | None] = mapped_column(Integer, nullable=True)
    geometry: Mapped[str] = mapped_column(
        Geometry(geometry_type="MULTIPOLYGON", srid=4326, spatial_index=True), nullable=False
    )
