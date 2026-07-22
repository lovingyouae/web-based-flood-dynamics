"""Aggregates all v1 API routers."""
from fastapi import APIRouter

from app.api.routes import (
    admin,
    administrative_areas,
    auth,
    flood_events,
    flood_extents,
    health,
    impact_assessments,
    processing,
    reports,
    telemetry,
)

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(flood_events.router)
api_router.include_router(administrative_areas.router)
api_router.include_router(telemetry.router)
api_router.include_router(flood_extents.router)
api_router.include_router(impact_assessments.router)
api_router.include_router(processing.router)
api_router.include_router(reports.router)
api_router.include_router(admin.router)
