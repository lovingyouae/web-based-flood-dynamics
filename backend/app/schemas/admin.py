"""Request/response schemas for the Administration section."""
import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, EmailStr

from app.models.user import UserRole


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: UserRole = UserRole.VIEWER
    organization: str | None = None


class UserUpdate(BaseModel):
    full_name: str | None = None
    role: UserRole | None = None
    organization: str | None = None
    is_active: bool | None = None


class DataSourceCreate(BaseModel):
    source_name: str
    source_type: str
    api_url: str | None = None
    authentication_type: str | None = None
    configuration: dict[str, Any] | None = None
    refresh_interval: int | None = None
    is_active: bool = True


class DataSourceUpdate(BaseModel):
    source_name: str | None = None
    source_type: str | None = None
    api_url: str | None = None
    authentication_type: str | None = None
    configuration: dict[str, Any] | None = None
    refresh_interval: int | None = None
    is_active: bool | None = None


class DataSourceResponse(BaseModel):
    id: uuid.UUID
    source_name: str
    source_type: str
    api_url: str | None
    authentication_type: str | None
    configuration: dict[str, Any] | None
    refresh_interval: int | None
    last_sync_at: datetime | None
    is_active: bool

    model_config = {"from_attributes": True}


class AuditLogResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID | None
    action: str
    resource_type: str
    resource_id: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class DamageSettingsResponse(BaseModel):
    default_asset_value_per_rai: float
    default_damage_factor: float
    default_severity_factor: float
