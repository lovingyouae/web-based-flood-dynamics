"""Flood event model — a tracked flood incident over a date range."""
import enum
import uuid

from sqlalchemy import Date, Enum, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import ARRAY, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin


class FloodEventStatus(str, enum.Enum):
    MONITORING = "monitoring"
    ACTIVE = "active"
    RECEDING = "receding"
    CLOSED = "closed"


class FloodEvent(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "flood_events"

    event_code: Mapped[str] = mapped_column(String(50), unique=True, index=True, nullable=False)
    event_name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    start_date: Mapped[Date] = mapped_column(Date, nullable=False)
    end_date: Mapped[Date | None] = mapped_column(Date, nullable=True)
    status: Mapped[FloodEventStatus] = mapped_column(
        Enum(FloodEventStatus, name="flood_event_status", native_enum=False),
        default=FloodEventStatus.MONITORING,
        nullable=False,
    )
    province_codes: Mapped[list[str] | None] = mapped_column(ARRAY(String(20)), nullable=True)
    source: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
