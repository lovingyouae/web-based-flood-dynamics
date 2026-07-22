def test_health_root(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_health_database(client):
    response = client.get("/api/v1/health/database")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_health_gee_disabled_by_default(client):
    response = client.get("/api/v1/health/gee")
    assert response.status_code == 200
    assert response.json()["status"] == "disabled"
