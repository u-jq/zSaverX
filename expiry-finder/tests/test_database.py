
from datetime import date, datetime
from decimal import Decimal

import database


class FakeCursor:
    def __init__(self, old_record=None, rows=None):
        self.old_record = old_record
        self.rows = rows or []
        self.executed_queries = []

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        return False

    def execute(self, query, params=None):
        self.executed_queries.append((query, params))

    def fetchone(self):
        return self.old_record

    def fetchall(self):
        return self.rows


class FakeConnection:
    def __init__(self, cursor):
        self.fake_cursor = cursor

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        return False

    def cursor(self):
        return self.fake_cursor


def test_update_employee_inventory_records_discount_changes(monkeypatch):
    old_expiry = date(2027, 1, 10)
    new_expiry = date(2027, 1, 20)

    cursor = FakeCursor(
        old_record=(20, old_expiry, Decimal("10.00"))
    )

    connection = FakeConnection(cursor)

    monkeypatch.setattr(
        database,
        "get_connection",
        lambda: connection
    )

    result = database.update_employee_inventory(
        batch_id=101,
        branch_id=5,
        user_id=12,
        quantity=15,
        expiry_date=new_expiry,
        discount_percent=25
    )

    # Confirm the function returns the updated inventory details.
    assert result == {
        "batch_id": 101,
        "quantity": 15,
        "expiry_date": new_expiry,
        "discount_percent": 25
    }

    # Confirm all three SQL operations were executed.
    assert len(cursor.executed_queries) == 3

    # Inspect the audit INSERT statement.
    insert_query, insert_params = cursor.executed_queries[2]

    assert "old_discount_percent" in insert_query
    assert "new_discount_percent" in insert_query

    # Confirm the old and new discount values are recorded.
    assert insert_params == (
        12,
        101,
        "INVENTORY_UPDATED",
        20,
        15,
        old_expiry,
        new_expiry,
        Decimal("10.00"),
        25
    )


def test_update_employee_inventory_returns_none_for_missing_batch(
    monkeypatch
):
    cursor = FakeCursor(old_record=None)
    connection = FakeConnection(cursor)

    monkeypatch.setattr(
        database,
        "get_connection",
        lambda: connection
    )

    result = database.update_employee_inventory(
        batch_id=999,
        branch_id=5,
        user_id=12,
        quantity=15,
        expiry_date=date(2027, 1, 20),
        discount_percent=25
    )

      # A batch outside the employee's branch must not be updated.
    assert result is None

    # Confirm the query checks the employee's assigned branch.
    select_query, select_params = cursor.executed_queries[0]

    assert "AND b.id = %s" in select_query
    assert select_params == (999, 5)

    # Only the initial SELECT should have executed.
    assert len(cursor.executed_queries) == 1


def test_get_employee_audit_logs_returns_discount_values(monkeypatch):
    created_at = datetime(2026, 12, 26, 10, 30, 0)

    audit_row = (
        1,
        12,
        "employee_demo",
        101,
        "Yogurt",
        "Cold Storage",
        "Hougang Sample Outlet",
        "INVENTORY_UPDATED",
        20,
        15,
        date(2027, 1, 10),
        date(2027, 1, 20),
        Decimal("10.00"),
        Decimal("25.00"),
        created_at
    )

    cursor = FakeCursor(rows=[audit_row])
    connection = FakeConnection(cursor)

    monkeypatch.setattr(
        database,
        "get_connection",
        lambda: connection
    )

    result = database.get_employee_audit_logs(branch_id=5)

    # Confirm the branch ID is passed into the query.
    assert cursor.executed_queries[0][1] == (5,)

    # Confirm the returned audit log contains both discount values.
    assert len(result) == 1
    assert result[0]["old_discount_percent"] == Decimal("10.00")
    assert result[0]["new_discount_percent"] == Decimal("25.00")

    # Confirm other audit information is preserved.
    assert result[0]["product_name"] == "Yogurt"
    assert result[0]["old_quantity"] == 20
    assert result[0]["new_quantity"] == 15
    assert result[0]["created_at"] == created_at
