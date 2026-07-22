"""Administration endpoints: user management, data sources, audit log, damage settings."""
import uuid

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies.auth import require_roles
from app.core.database import get_db
from app.core.security import hash_password
from app.models.audit_log import AuditLog
from app.models.data_source import DataSource
from app.models.user import User, UserRole
from app.schemas.admin import (
    AuditLogResponse,
    DamageSettingsResponse,
    DataSourceCreate,
    DataSourceResponse,
    DataSourceUpdate,
    UserCreate,
    UserUpdate,
)
from app.schemas.auth import UserResponse
from app.services.spatial.impact_service import (
    DEFAULT_ASSET_VALUE_PER_RAI,
    DEFAULT_DAMAGE_FACTOR,
    DEFAULT_SEVERITY_FACTOR,
)

router = APIRouter(prefix="/admin", tags=["administration"])

_ADMIN_ONLY = require_roles(UserRole.ADMINISTRATOR)


def _audit(db: Session, actor: User, request: Request, action: str, resource_type: str, resource_id: str) -> None:
    db.add(
        AuditLog(
            user_id=actor.id,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            ip_address=request.client.host if request.client else None,
        )
    )


@router.get("/users", response_model=list[UserResponse])
def list_users(db: Session = Depends(get_db), current_user: User = Depends(_ADMIN_ONLY)):
    return db.scalars(select(User).order_by(User.created_at.desc())).all()


@router.post("/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: UserCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(_ADMIN_ONLY),
):
    if db.scalar(select(User).where(User.email == payload.email)) is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, detail="อีเมลนี้ถูกใช้งานแล้ว")
    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        role=payload.role,
        organization=payload.organization,
    )
    db.add(user)
    db.flush()
    _audit(db, current_user, request, "create", "user", str(user.id))
    db.commit()
    db.refresh(user)
    return user


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: uuid.UUID,
    payload: UserUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(_ADMIN_ONLY),
):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="ไม่พบผู้ใช้งานที่ระบุ")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(user, field, value)
    _audit(db, current_user, request, "update", "user", str(user.id))
    db.commit()
    db.refresh(user)
    return user


@router.get("/data-sources", response_model=list[DataSourceResponse])
def list_data_sources(db: Session = Depends(get_db), current_user: User = Depends(_ADMIN_ONLY)):
    return db.scalars(select(DataSource).order_by(DataSource.source_name)).all()


@router.post("/data-sources", response_model=DataSourceResponse, status_code=status.HTTP_201_CREATED)
def create_data_source(
    payload: DataSourceCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(_ADMIN_ONLY),
):
    source = DataSource(**payload.model_dump())
    db.add(source)
    db.flush()
    _audit(db, current_user, request, "create", "data_source", str(source.id))
    db.commit()
    db.refresh(source)
    return source


@router.put("/data-sources/{source_id}", response_model=DataSourceResponse)
def update_data_source(
    source_id: uuid.UUID,
    payload: DataSourceUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(_ADMIN_ONLY),
):
    source = db.get(DataSource, source_id)
    if source is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="ไม่พบแหล่งข้อมูลที่ระบุ")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(source, field, value)
    _audit(db, current_user, request, "update", "data_source", str(source.id))
    db.commit()
    db.refresh(source)
    return source


@router.delete("/data-sources/{source_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_data_source(
    source_id: uuid.UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(_ADMIN_ONLY),
):
    source = db.get(DataSource, source_id)
    if source is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="ไม่พบแหล่งข้อมูลที่ระบุ")
    db.delete(source)
    _audit(db, current_user, request, "delete", "data_source", str(source_id))
    db.commit()


@router.get("/audit-logs", response_model=list[AuditLogResponse])
def list_audit_logs(db: Session = Depends(get_db), current_user: User = Depends(_ADMIN_ONLY)):
    return db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(500)).all()


@router.get("/settings/damage", response_model=DamageSettingsResponse)
def get_damage_settings(current_user: User = Depends(_ADMIN_ONLY)):
    """Returns the system-wide default damage-estimation coefficients.

    These are currently fixed defaults from the impact service; a future
    iteration can persist overrides in a settings table.
    """
    return DamageSettingsResponse(
        default_asset_value_per_rai=DEFAULT_ASSET_VALUE_PER_RAI,
        default_damage_factor=DEFAULT_DAMAGE_FACTOR,
        default_severity_factor=DEFAULT_SEVERITY_FACTOR,
    )
