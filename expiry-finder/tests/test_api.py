
import pytest
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

import api


@pytest.fixture
def client():
    with TestClient(api.app) as test_client:
        yield test_client


def add_auth_cookie(client, monkeypatch, role="customer"):
    csrf_token = "test-csrf-token"

    token = api.jwt.encode(
        {
            "sub": "123",
            "exp": datetime.now(timezone.utc) + timedelta(minutes=5),
            "csrf": csrf_token
        },
        api.JWT_SECRET_KEY,
        algorithm=api.JWT_ALGORITHM
    )

    client.cookies.set(api.AUTH_COOKIE_NAME, token)

    monkeypatch.setattr(
        api,
        "get_user_by_id",
        lambda user_id: (
            123,
            "testuser",
            "test@example.com",
            role,
            1 if role == "employee" else None
        )
    )

    return csrf_token


# -----------------------------------------
# Existing deals tests
# -----------------------------------------

def test_invalid_deals_location_returns_404(client):
    response = client.get("/deals/InvalidLocation")

    assert response.status_code == 404
    assert response.json() == {
        "detail": "Location not found"
    }


def test_deals_returns_results(client, monkeypatch):
    monkeypatch.setattr(
        api,
        "get_discounted_deals",
        lambda location: [
            (
                "Greek Yogurt",
                "FairPrice",
                location,
                5.00,
                10,
                2,
                20.0,
                4.00
            )
        ]
    )

    response = client.get("/deals/Hougang")

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 1
    assert data[0]["product_name"] == "Greek Yogurt"
    assert data[0]["location"] == "Hougang"
    assert data[0]["discounted_price"] == 4.00


# -----------------------------------------
# Authentication and role tests
# -----------------------------------------

def test_auth_me_without_cookie_returns_401(client):
    response = client.get("/auth/me")

    assert response.status_code == 401


def test_customer_cannot_access_employee_endpoint(
    client,
    monkeypatch
):
    add_auth_cookie(client, monkeypatch, role="customer")

    response = client.get("/employee/expiry-reports")

    assert response.status_code == 403


def test_employee_cannot_access_customer_favorites(
    client,
    monkeypatch
):
    add_auth_cookie(client, monkeypatch, role="employee")

    response = client.get("/favorites")

    assert response.status_code == 403

def test_post_without_csrf_token_returns_403(
    client,
    monkeypatch
):
    add_auth_cookie(client, monkeypatch, role="customer")

    response = client.post(
        "/favorites",
        json={"product_id": 123}
    )

    assert response.status_code == 403


def test_post_with_wrong_csrf_token_returns_403(
    client,
    monkeypatch
):
    add_auth_cookie(client, monkeypatch, role="customer")

    response = client.post(
        "/favorites",
        json={"product_id": 123},
        headers={"X-CSRF-Token": "wrong-token"}
    )

    assert response.status_code == 403

def test_customer_can_add_favorite_with_valid_csrf(
    client,
    monkeypatch
):
    csrf_token = add_auth_cookie(
        client,
        monkeypatch,
        role="customer"
    )

    monkeypatch.setattr(
        api,
        "add_favorite",
        lambda user_id, product_id: (1,)
    )

    response = client.post(
        "/favorites",
        json={"product_id": 123},
        headers={"X-CSRF-Token": csrf_token}
    )

    assert response.status_code == 200