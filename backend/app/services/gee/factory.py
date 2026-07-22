"""Selects the active flood-extent processing provider based on configuration."""
from app.core.config import settings
from app.core.exceptions import AppError
from app.services.gee.base import ProcessingProvider
from app.services.gee.mock_provider import MockProcessingProvider


def get_processing_provider() -> ProcessingProvider:
    if not settings.gee_enabled:
        return MockProcessingProvider()

    try:
        from app.services.gee.earth_engine_provider import EarthEngineProvider

        return EarthEngineProvider()
    except Exception as exc:  # noqa: BLE001
        raise AppError(
            "เปิดใช้งาน Google Earth Engine ไว้ แต่ยังตั้งค่า Service Account ไม่ครบถ้วน", 503
        ) from exc
