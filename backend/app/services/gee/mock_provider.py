"""Mock processing provider used when GEE_ENABLED=false (the default in
development). Produces a deterministic, plausible flood polygon inside the
requested area of interest so the full UI workflow can be exercised without
real satellite imagery.
"""
import hashlib
from datetime import date
from typing import Any

from shapely.geometry import mapping, shape

from app.services.gee.base import FloodExtentResult, ProcessingProvider


class MockProcessingProvider(ProcessingProvider):
    def classify_flood_extent(
        self,
        aoi_geojson: dict[str, Any],
        before_date: date,
        after_date: date,
        satellite: str,
        threshold: float,
        cloud_filter: bool,
    ) -> FloodExtentResult:
        aoi = shape(aoi_geojson)
        minx, miny, maxx, maxy = aoi.bounds

        seed = int(hashlib.sha256(f"{aoi.wkt}{before_date}{after_date}".encode()).hexdigest(), 16)
        shrink = 0.25 + (seed % 30) / 100.0  # 0.25 - 0.54

        cx, cy = (minx + maxx) / 2, (miny + maxy) / 2
        half_w, half_h = (maxx - minx) / 2 * shrink, (maxy - miny) / 2 * shrink
        flood_geom = aoi.intersection(
            shape(
                {
                    "type": "Polygon",
                    "coordinates": [
                        [
                            (cx - half_w, cy - half_h),
                            (cx + half_w, cy - half_h),
                            (cx + half_w, cy + half_h),
                            (cx - half_w, cy + half_h),
                            (cx - half_w, cy - half_h),
                        ]
                    ],
                }
            )
        )

        area_sq_km = _approx_area_sq_km(flood_geom.area, cy)
        aoi_area_sq_km = _approx_area_sq_km(aoi.area, cy)

        return FloodExtentResult(
            geometry=mapping(flood_geom),
            area_sq_km=round(area_sq_km, 4),
            confidence_score=round(0.65 + (seed % 25) / 100.0, 2),
            water_area_before_sq_km=round(aoi_area_sq_km * 0.05, 4),
            water_area_after_sq_km=round(area_sq_km, 4),
            metadata={
                "provider": "mock",
                "satellite": satellite,
                "threshold": threshold,
                "cloud_filter": cloud_filter,
                "before_date": before_date.isoformat(),
                "after_date": after_date.isoformat(),
                "note": "ผลลัพธ์จำลองสำหรับการพัฒนา ไม่ใช่ข้อมูลจากภาพถ่ายดาวเทียมจริง",
            },
        )


def _approx_area_sq_km(area_deg2: float, latitude_deg: float) -> float:
    import math

    km_per_deg_lat = 111.32
    km_per_deg_lon = 111.32 * math.cos(math.radians(latitude_deg))
    return area_deg2 * km_per_deg_lat * km_per_deg_lon
