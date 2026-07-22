from app.models.user import UserRole
from app.tests.conftest import login, make_user


def test_login_success(client, db_session):
    make_user(db_session, role=UserRole.VIEWER, email="viewer@flood.dev", password="Viewer@123")
    response = client.post(
        "/api/v1/auth/login", json={"email": "viewer@flood.dev", "password": "Viewer@123"}
    )
    assert response.status_code == 200
    body = response.json()
    assert "access_token" in body
    assert "refresh_token" in body


def test_login_wrong_password(client, db_session):
    make_user(db_session, email="viewer2@flood.dev", password="Viewer@123")
    response = client.post(
        "/api/v1/auth/login", json={"email": "viewer2@flood.dev", "password": "wrong-password"}
    )
    assert response.status_code == 401


def test_me_requires_token(client):
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401


def test_me_returns_current_user(client, db_session):
    make_user(db_session, email="viewer3@flood.dev", password="Viewer@123")
    token = login(client, "viewer3@flood.dev", "Viewer@123")
    response = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert response.json()["email"] == "viewer3@flood.dev"


def test_refresh_token(client, db_session):
    make_user(db_session, email="viewer4@flood.dev", password="Viewer@123")
    login_response = client.post(
        "/api/v1/auth/login", json={"email": "viewer4@flood.dev", "password": "Viewer@123"}
    )
    refresh_token = login_response.json()["refresh_token"]
    response = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
    assert response.status_code == 200
    assert "access_token" in response.json()
