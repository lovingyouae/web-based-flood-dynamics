"""Tests for GeoJSON responses and the flood/administrative-area spatial overlay."""
import datetime as dt

from geoalchemy2.shape import from_shape
from shapely.geometry import Polygon, box

from app.models.administrative_area import AdministrativeArea, AdminLevel
from app.models.flood_event import FloodEvent, FloodEventStatus
from app.models.user import UserRole
from app.tests.conftest import login, make_user


def _make_subdistrict(db_session, admin_code="999999", bbox=(100.0, 14.0, 100.1, 14.1), population=10_000):
    area = AdministrativeArea(
        admin_code=admin_code,
        admin_name="ตำบลทดสอบ",
        admin_level=AdminLevel.SUBDISTRICT,
        province_code="99",
        district_code="9901",
        subdistrict_code=admin_code,
        population=population,
        households=population // 3,
        geometry=from_shape(box(*bbox), srid=4326),
    )
    db_session.add(area)
    db_session.commit()
    db_session.refresh(area)
    return area


def test_administrative_area_geojson_response(client, db_session):
    _make_subdistrict(db_session)
    response = client.get("/api/v1/administrative-areas/999999/geometry")
    assert response.status_code == 200
    body = response.json()
    assert body["type"] == "Feature"
    # The column is typed MULTIPOLYGON, so PostGIS promotes the inserted Polygon on write.
    assert body["geometry"]["type"] == "MultiPolygon"
    assert body["properties"]["admin_code"] == "999999"


def test_flood_extent_geojson_and_impact_calculation(client, db_session):
    area = _make_subdistrict(db_session, admin_code="888888", bbox=(100.0, 14.0, 100.1, 14.1), population=20_000)

    make_user(db_session, role=UserRole.ANALYST, email="analyst2@flood.dev", password="Analyst@123")
    token = login(client, "analyst2@flood.dev", "Analyst@123")
    headers = {"Authorization": f"Bearer {token}"}

    event = FloodEvent(
        event_code="FL-SPATIAL-001",
        event_name="Spatial test event",
        start_date=dt.date(2026, 1, 1),
        status=FloodEventStatus.ACTIVE,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)

    # Flood polygon covers exactly the left half of the subdistrict box.
    half_flood = Polygon([(100.0, 14.0), (100.05, 14.0), (100.05, 14.1), (100.0, 14.1)])
    create_response = client.post(
        "/api/v1/flood-extents",
        json={
            "event_id": str(event.id),
            "analysis_date": "2026-01-02",
            "method": "test_method",
            "confidence_score": 0.9,
            "geometry": {
                "type": "Polygon",
                "coordinates": [list(half_flood.exterior.coords)],
            },
        },
        headers=headers,
    )
    assert create_response.status_code == 201
    extent_id = create_response.json()["id"]
    assert create_response.json()["area_sq_km"] > 0

    geojson_response = client.get(f"/api/v1/flood-extents/{extent_id}/geojson")
    assert geojson_response.status_code == 200
    assert geojson_response.json()["type"] == "FeatureCollection"

    calc_response = client.post(
        "/api/v1/impact-assessments/calculate",
        json={"event_id": str(event.id)},
        headers=headers,
    )
    assert calc_response.status_code == 200
    results = calc_response.json()
    assert len(results) == 1
    result = results[0]
    assert result["admin_area_id"] == str(area.id)
    # Roughly half the subdistrict's population should be marked as affected.
    assert 8_000 <= result["affected_population"] <= 12_000
    assert result["estimated_damage"] > 0
