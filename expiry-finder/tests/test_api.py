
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

# -----------------------------------------
# Product catalogue authorization tests
# -----------------------------------------

def test_employee_cannot_add_product(
    client,
    monkeypatch
):
    csrf_token = add_auth_cookie(
        client,
        monkeypatch,
        role="employee"
    )

    response = client.post(
        "/products",
        json={
            "name": "Test Yogurt",
            "category": "Dairy",
            "price": 5.00
        },
        headers={"X-CSRF-Token": csrf_token}
    )

    assert response.status_code == 403
    assert response.json()["detail"] == (
        "Product catalogue management is currently disabled."
    )


def test_employee_cannot_update_product(
    client,
    monkeypatch
):
    csrf_token = add_auth_cookie(
        client,
        monkeypatch,
        role="employee"
    )

    response = client.put(
        "/products/1",
        json={
            "name": "Renamed Yogurt",
            "category": "Dairy",
            "price": 1.00
        },
        headers={"X-CSRF-Token": csrf_token}
    )

    assert response.status_code == 403
    assert response.json()["detail"] == (
        "Product catalogue management is currently disabled."
    )


def test_customer_cannot_add_product(
    client,
    monkeypatch
):
    csrf_token = add_auth_cookie(
        client,
        monkeypatch,
        role="customer"
    )

    response = client.post(
        "/products",
        json={
            "name": "Test Yogurt",
            "category": "Dairy",
            "price": 5.00
        },
        headers={"X-CSRF-Token": csrf_token}
    )

    assert response.status_code == 403


def test_customer_cannot_update_product(
    client,
    monkeypatch
):
    csrf_token = add_auth_cookie(
        client,
        monkeypatch,
        role="customer"
    )

    response = client.put(
        "/products/1",
        json={
            "name": "Renamed Yogurt",
            "category": "Dairy",
            "price": 1.00
        },
        headers={"X-CSRF-Token": csrf_token}
    )

    assert response.status_code == 403

# -----------------------------------------
# Employee inventory branch authorization tests
# -----------------------------------------

def test_employee_inventory_update_uses_assigned_branch(
    client,
    monkeypatch
):
    csrf_token = add_auth_cookie(
        client,
        monkeypatch,
        role="employee"
    )

    captured = {}

    def mock_update_employee_inventory(**kwargs):
        captured.update(kwargs)
        return {"id": kwargs["batch_id"]}

    monkeypatch.setattr(
        api,
        "update_employee_inventory",
        mock_update_employee_inventory
    )

    response = client.put(
        "/employee/inventory/10",
        json={
            "quantity": 20,
            "expiry_date": "2027-01-15",
            "discount_percent": 10
        },
        headers={"X-CSRF-Token": csrf_token}
    )

    assert response.status_code == 200
    assert captured["batch_id"] == 10
    assert captured["branch_id"] == 1
    assert captured["user_id"] == 123


def test_employee_cannot_update_inventory_outside_assigned_branch(
    client,
    monkeypatch
):
    csrf_token = add_auth_cookie(
        client,
        monkeypatch,
        role="employee"
    )

    captured = {}

    def mock_update_employee_inventory(**kwargs):
        captured.update(kwargs)
        return None

    monkeypatch.setattr(
        api,
        "update_employee_inventory",
        mock_update_employee_inventory
    )

    response = client.put(
        "/employee/inventory/999",
        json={
            "quantity": 20,
            "expiry_date": "2027-01-15",
            "discount_percent": 10
        },
        headers={"X-CSRF-Token": csrf_token}
    )

    assert response.status_code == 404
    assert response.json()["detail"] == (
        "Inventory batch not found in your assigned branch."
    )
    assert captured["branch_id"] == 1
