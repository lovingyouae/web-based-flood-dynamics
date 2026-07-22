"""Processing provider interface for flood-extent classification.

Concrete providers (Google Earth Engine, local raster processing, or a mock
for development) all implement this interface so the API layer never depends
on a specific backend.
"""
from abc import ABC, abstractmethod
from datetime import date
from typing import Any


class FloodExtentResult:
    def __init__(
        self,
        geometry: dict[str, Any],
        area_sq_km: float,
        confidence_score: float,
        water_area_before_sq_km: float,
        water_area_after_sq_km: float,
        metadata: dict[str, Any],
    ):
        self.geometry = geometry
        self.area_sq_km = area_sq_km
        self.confidence_score = confidence_score
        self.water_area_before_sq_km = water_area_before_sq_km
        self.water_area_after_sq_km = water_area_after_sq_km
        self.metadata = metadata


class ProcessingProvider(ABC):
    @abstractmethod
    def classify_flood_extent(
        self,
        aoi_geojson: dict[str, Any],
        before_date: date,
        after_date: date,
        satellite: str,
        threshold: float,
        cloud_filter: bool,
    ) -> FloodExtentResult:
        raise NotImplementedError
