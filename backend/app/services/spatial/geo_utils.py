"""Conversion helpers between PostGIS geometry columns and GeoJSON."""
import json
from typing import Any

from geoalchemy2.shape import to_shape
from geoalchemy2.types import WKBElement
from shapely.geometry import mapping, shape
from shapely.geometry.base import BaseGeometry

WGS84_SRID = 4326
METRIC_SRID = 3857  # Web Mercator, used only for rough area/length math when geography cast is unavailable


def geometry_to_geojson(geom: WKBElement | None) -> dict[str, Any] | None:
    if geom is None:
        return None
    return mapping(to_shape(geom))


def geojson_to_wkt(geojson_geometry: dict[str, Any]) -> str:
    geom: BaseGeometry = shape(geojson_geometry)
    return f"SRID={WGS84_SRID};{geom.wkt}"


def feature_collection(features: list[dict[str, Any]]) -> dict[str, Any]:
    return {"type": "FeatureCollection", "features": features}


def to_feature(geom: WKBElement | None, properties: dict[str, Any]) -> dict[str, Any]:
    return {
        "type": "Feature",
        "geometry": geometry_to_geojson(geom),
        "properties": properties,
    }
