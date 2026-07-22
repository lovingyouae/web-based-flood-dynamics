"""Health check endpoints for the app, database, cache, and GEE integration."""
from fastapi import APIRouter, Depends
from redis import Redis
from redis.exceptions import RedisError
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db

router = APIRouter(prefix="/health", tags=["health"])


@router.get("/database")
def health_database(db: Session = Depends(get_db)) -> dict:
    try:
        db.execute(text("SELECT 1"))
        return {"status": "ok"}
    except Exception as exc:  # noqa: BLE001
        return {"status": "error", "detail": str(exc)}


@router.get("/redis")
def health_redis() -> dict:
    try:
        client = Redis.from_url(settings.redis_url, socket_connect_timeout=2)
        client.ping()
        return {"status": "ok"}
    except RedisError as exc:
        return {"status": "error", "detail": str(exc)}


@router.get("/gee")
def health_gee() -> dict:
    if not settings.gee_enabled:
        return {"status": "disabled", "detail": "GEE_ENABLED=false — ระบบใช้ข้อมูลจำลองแทน"}
    return {"status": "ok"}
