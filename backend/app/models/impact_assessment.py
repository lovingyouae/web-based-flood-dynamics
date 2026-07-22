"""Computed impact-assessment summary per flood event and administrative area."""
import enum
import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, Float, ForeignKey, Integer, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.mixins import UUIDPrimaryKeyMixin


class RiskLevel(str, enum.Enum):
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"
    SEVERE = "severe"


class ImpactAssessment(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "impact_assessments"

    event_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("flood_events.id", ondelete="CASCADE"), index=True, nullable=False
    )
    admin_area_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("administrative_areas.id", ondelete="CASCADE"), index=True, nullable=False
    )
    flooded_area_sq_km: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    flooded_area_rai: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    affected_population: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    affected_households: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    affected_agriculture_rai: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    affected_road_km: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    affected_hospitals: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    affected_schools: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    affected_bridges: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    estimated_damage: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    risk_level: Mapped[RiskLevel] = mapped_column(
        Enum(RiskLevel, name="risk_level", native_enum=False), default=RiskLevel.LOW, nullable=False
    )
    confidence_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    calculated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
