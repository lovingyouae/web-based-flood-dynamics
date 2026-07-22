from app.models.user import UserRole
from app.tests.conftest import login, make_user


def test_create_flood_event_requires_editor_role(client, db_session):
    make_user(db_session, role=UserRole.VIEWER, email="viewer5@flood.dev", password="Viewer@123")
    token = login(client, "viewer5@flood.dev", "Viewer@123")
    response = client.post(
        "/api/v1/flood-events",
        json={
            "event_code": "FL-TEST-001",
            "event_name": "Test event",
            "start_date": "2026-01-01",
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 403


def test_flood_event_crud_as_analyst(client, db_session):
    make_user(db_session, role=UserRole.ANALYST, email="analyst1@flood.dev", password="Analyst@123")
    token = login(client, "analyst1@flood.dev", "Analyst@123")
    headers = {"Authorization": f"Bearer {token}"}

    create_response = client.post(
        "/api/v1/flood-events",
        json={
            "event_code": "FL-TEST-002",
            "event_name": "Test flood event",
            "start_date": "2026-01-01",
            "status": "monitoring",
        },
        headers=headers,
    )
    assert create_response.status_code == 201
    event_id = create_response.json()["id"]

    get_response = client.get(f"/api/v1/flood-events/{event_id}")
    assert get_response.status_code == 200
    assert get_response.json()["event_code"] == "FL-TEST-002"

    update_response = client.put(
        f"/api/v1/flood-events/{event_id}", json={"status": "active"}, headers=headers
    )
    assert update_response.status_code == 200
    assert update_response.json()["status"] == "active"

    list_response = client.get("/api/v1/flood-events")
    assert list_response.status_code == 200
    assert any(e["id"] == event_id for e in list_response.json())


def test_get_nonexistent_flood_event(client):
    response = client.get("/api/v1/flood-events/00000000-0000-0000-0000-000000000000")
    assert response.status_code == 404


def test_duplicate_event_code_rejected(client, db_session):
    make_user(db_session, role=UserRole.ADMINISTRATOR, email="admin1@flood.dev", password="Admin@123")
    token = login(client, "admin1@flood.dev", "Admin@123")
    headers = {"Authorization": f"Bearer {token}"}
    payload = {"event_code": "FL-TEST-003", "event_name": "Dup test", "start_date": "2026-01-01"}

    first = client.post("/api/v1/flood-events", json=payload, headers=headers)
    assert first.status_code == 201

    second = client.post("/api/v1/flood-events", json=payload, headers=headers)
    assert second.status_code == 409
