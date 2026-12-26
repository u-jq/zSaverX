
import psycopg
import os
from dotenv import load_dotenv
from datetime import date

load_dotenv()


# =========================
# DATABASE CONNECTION
# =========================

def get_connection():
    connection = psycopg.connect(
        host=os.getenv("DB_HOST"),
        dbname=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        port=os.getenv("DB_PORT")
    )

    return connection


# =========================
# DISCOUNTED DEALS
# =========================

def get_discounted_deals(selected_location):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            cursor.execute(
                "SELECT * FROM get_discounted_deals(%s)",
                (selected_location,)
            )

            deals = cursor.fetchall()

    return deals


# =========================
# PRODUCT LISTINGS
# =========================

def get_listings_by_location(selected_location):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            cursor.execute(
                """
                SELECT
                    p.name,
                    b.supermarket,
                    b.location,
                    sl.price,
                    p.category,
                    ib.id,
                    ib.quantity,
                    (CURRENT_DATE + ib.days_until_expiry) AS expiry_date,
                    ib.discount_percent

                FROM store_listings sl

                JOIN products p
                    ON sl.product_id = p.id

                JOIN branches b
                    ON sl.branch_id = b.id

                JOIN inventory_batches ib
                    ON sl.id = ib.listing_id

                WHERE (%s::text IS NULL OR b.location = %s)
                AND ib.days_until_expiry >= 0
                AND ib.quantity > 0

                ORDER BY
                    p.name,
                    b.supermarket,
                    ib.days_until_expiry
                """,
                (selected_location, selected_location)
            )

            listings = cursor.fetchall()

    return listings


# =========================
# DISCOUNTED LISTINGS
# =========================

def get_discounted_listings_by_location(selected_location):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            cursor.execute(
                """
                SELECT
                    p.name,
                    b.supermarket,
                    b.location,
                    sl.price,
                    ib.quantity,
                    (CURRENT_DATE + ib.days_until_expiry) AS expiry_date,
                    ib.discount_percent,

                    ROUND(
                        sl.price * (1 - ib.discount_percent / 100),
                        2
                    ) AS discounted_price

                FROM inventory_batches ib

                JOIN store_listings sl
                    ON ib.listing_id = sl.id

                JOIN products p
                    ON sl.product_id = p.id

                JOIN branches b
                    ON sl.branch_id = b.id

                WHERE (%s::text IS NULL OR b.location = %s)
                AND ib.discount_percent > 0
                AND ib.quantity > 0
                AND ib.days_until_expiry >= 0

                ORDER BY ib.discount_percent DESC
                """,
                (selected_location, selected_location)
            )

            deals = cursor.fetchall()

    return deals


# =========================
# USER MANAGEMENT
# =========================

def create_user(username, email, password_hash):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            cursor.execute(
                """
                INSERT INTO users (username, email, password_hash, role)
                VALUES (%s, %s, %s, 'customer')
                RETURNING id, username, email, role, branch_id;
                """,
                (username, email, password_hash)
            )

            user = cursor.fetchone()

    return user


def get_user_by_email(email):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            cursor.execute(
                """
                SELECT id, username, email, password_hash, role, branch_id
                FROM users
                WHERE email = %s;
                """,
                (email,)
            )

            user = cursor.fetchone()

    return user


def get_user_by_id(user_id):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            cursor.execute(
                """
                SELECT id, username, email, role, branch_id
                FROM users
                WHERE id = %s;
                """,
                (user_id,)
            )

            user = cursor.fetchone()

    return user


def update_user_password(user_id, new_password_hash):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            cursor.execute(
                """
                UPDATE users
                SET password_hash = %s
                WHERE id = %s
                RETURNING id;
                """,
                (new_password_hash, user_id)
            )

            result = cursor.fetchone()

    return result


# =========================
# EXPIRY REPORT SUBMISSION
# =========================

def create_expiry_report(
    user_id,
    product_name,
    supermarket,
    branch_name,
    reported_expiry_date
):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            # 1. Find the branch
            cursor.execute("""
                SELECT id
                FROM branches
                WHERE LOWER(TRIM(supermarket)) = LOWER(TRIM(%s))
                AND LOWER(TRIM(branch_name)) = LOWER(TRIM(%s));
            """, (supermarket, branch_name))

            branch = cursor.fetchone()

            if not branch:
                return {"error": "branch_not_found"}

            branch_id = branch[0]

            # 2. Find the product
            cursor.execute("""
                SELECT id
                FROM products
                WHERE LOWER(TRIM(name)) = LOWER(TRIM(%s));
            """, (product_name,))

            product = cursor.fetchone()

            product_id = product[0] if product else None
            inventory_batch_id = None
            match_status = "unmatched"

            # 3. Find matching inventory batches
            if product_id is not None:

                cursor.execute("""
                    SELECT ib.id
                    FROM store_listings sl
                    JOIN inventory_batches ib
                        ON sl.id = ib.listing_id
                    WHERE sl.product_id = %s
                    AND sl.branch_id = %s
                    AND ib.quantity > 0
                    ORDER BY ib.days_until_expiry;
                """, (product_id, branch_id))

                batches = cursor.fetchall()

                if len(batches) == 1:
                    inventory_batch_id = batches[0][0]
                    match_status = "matched"

                elif len(batches) > 1:
                    match_status = "ambiguous"

            # 4. Save report without changing inventory
            cursor.execute("""
                INSERT INTO expiry_reports (
                    user_id,
                    reported_expiry_date,
                    inventory_batch_id,
                    branch_id,
                    product_id,
                    product_name_entered,
                    supermarket_entered,
                    branch_name_entered,
                    match_status
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING id, status, created_at;
            """, (
                user_id,
                reported_expiry_date,
                inventory_batch_id,
                branch_id,
                product_id,
                product_name,
                supermarket,
                branch_name,
                match_status
            ))

            report = cursor.fetchone()

            # 5. Check repeated reports
            cursor.execute("""
                SELECT COUNT(*)
                FROM expiry_reports
                WHERE user_id = %s
                AND created_at >=
                    CURRENT_TIMESTAMP - INTERVAL '10 minutes';
            """, (user_id,))

            report_count = cursor.fetchone()[0]

            if report_count >= 5:
                cursor.execute("""
                    INSERT INTO audit_logs (
                        user_id,
                        inventory_batch_id,
                        action
                    )
                    VALUES (%s, %s, %s);
                """, (
                    user_id,
                    inventory_batch_id,
                    'SECURITY_FLAG:REPEATED_EXPIRY_REPORTS'
                ))

    return {
        "id": report[0],
        "status": report[1],
        "created_at": report[2],
        "match_status": match_status
    }


# =========================
# SUPERMARKET AND BRANCH OPTIONS
# =========================

def get_report_branch_options():

    with get_connection() as connection:
        with connection.cursor() as cursor:

            cursor.execute("""
                SELECT DISTINCT
                    supermarket,
                    branch_name
                FROM branches
                ORDER BY supermarket, branch_name;
            """)

            rows = cursor.fetchall()

    return [
        {
            "supermarket": row[0],
            "branch_name": row[1]
        }
        for row in rows
    ]


# =========================
# CUSTOMER FAVOURITES
# =========================

def add_favorite(user_id, product_id):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            cursor.execute(
                """
                INSERT INTO favorites (user_id, product_id)
                VALUES (%s, %s)
                ON CONFLICT (user_id, product_id) DO NOTHING
                RETURNING id;
                """,
                (user_id, product_id)
            )

            result = cursor.fetchone()

    return result


def remove_favorite(user_id, product_id):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            cursor.execute(
                """
                DELETE FROM favorites
                WHERE user_id = %s
                AND product_id = %s
                RETURNING id;
                """,
                (user_id, product_id)
            )

            result = cursor.fetchone()

    return result


def get_user_favorites(user_id):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            cursor.execute(
                """
                SELECT
                    p.id,
                    p.name,
                    p.category,
                    p.price,
                    f.created_at
                FROM favorites f
                JOIN products p ON f.product_id = p.id
                WHERE f.user_id = %s
                ORDER BY f.created_at DESC;
                """,
                (user_id,)
            )

            favorites = cursor.fetchall()

    return favorites


# =========================
# CUSTOMER EXPIRY REPORT HISTORY
# =========================

def get_user_expiry_reports(user_id):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            cursor.execute("""
                SELECT
                    er.id,
                    er.product_name_entered,
                    er.supermarket_entered,
                    er.branch_name_entered,
                    er.reported_expiry_date,
                    er.status,
                    er.match_status,
                    er.review_notes,
                    er.created_at
                FROM expiry_reports er
                WHERE er.user_id = %s
                ORDER BY er.created_at DESC;
            """, (user_id,))

            reports = cursor.fetchall()

    return [
        {
            "id": row[0],
            "product_name": row[1],
            "supermarket": row[2],
            "branch_name": row[3],
            "reported_expiry_date": row[4],
            "status": row[5],
            "match_status": row[6],
            "review_notes": row[7],
            "created_at": row[8]
        }
        for row in reports
    ]


# =========================
# EMPLOYEE EXPIRY REPORT QUEUE
# =========================

def get_employee_expiry_reports(branch_id):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            cursor.execute("""
                SELECT
                    er.id,
                    er.product_name_entered,
                    er.supermarket_entered,
                    er.branch_name_entered,
                    er.reported_expiry_date,
                    er.match_status,
                    er.status,
                    er.created_at,
                    er.inventory_batch_id,
                    er.product_id,
                    ib.id,
                    CURRENT_DATE + ib.days_until_expiry AS current_expiry_date,
                    ib.quantity
                FROM expiry_reports er
                LEFT JOIN store_listings sl
                    ON sl.product_id = er.product_id
                    AND sl.branch_id = er.branch_id
                LEFT JOIN inventory_batches ib
                    ON ib.listing_id = sl.id
                    AND ib.quantity > 0
                WHERE er.branch_id = %s
                AND er.status = 'pending'
                ORDER BY er.created_at ASC, ib.id ASC;
            """, (branch_id,))

            rows = cursor.fetchall()

    reports_by_id = {}

    for row in rows:

        report_id = row[0]

        if report_id not in reports_by_id:
            reports_by_id[report_id] = {
                "id": row[0],
                "product_name": row[1],
                "supermarket": row[2],
                "branch_name": row[3],
                "reported_expiry_date": row[4],
                "match_status": row[5],
                "status": row[6],
                "created_at": row[7],
                "inventory_batch_id": row[8],
                "product_id": row[9],
                "available_batches": []
            }

        if row[10] is not None:
            reports_by_id[report_id]["available_batches"].append({
                "batch_id": row[10],
                "current_expiry_date": row[11],
                "quantity": row[12]
            })

    return list(reports_by_id.values())


# =========================
# EMPLOYEE REVIEW EXPIRY REPORT
# =========================

def review_expiry_report(
    report_id,
    employee_id,
    employee_branch_id,
    action,
    selected_batch_id=None,
    review_notes=None
):

    if action not in ("approve", "reject"):
        return {"error": "invalid_action"}

    with get_connection() as connection:
        with connection.cursor() as cursor:

            # 1. Lock report and verify branch ownership
            cursor.execute("""
                SELECT
                    id,
                    reported_expiry_date,
                    inventory_batch_id,
                    branch_id,
                    status,
                    match_status
                FROM expiry_reports
                WHERE id = %s
                AND branch_id = %s
                FOR UPDATE;
            """, (report_id, employee_branch_id))

            report = cursor.fetchone()

            if not report:
                return {"error": "report_not_found"}

            if report[4] != "pending":
                return {"error": "already_reviewed"}

            batch_id = report[2]
            reported_expiry_date = report[1]

            # 2. Approval requires the employee's selected existing batch
            if action == "approve":

                batch_id = selected_batch_id

                if batch_id is None:
                    return {"error": "batch_required"}

                cursor.execute("""
                    SELECT
                        ib.expiry_date,
                        ib.id
                    FROM inventory_batches ib
                    JOIN store_listings sl
                        ON sl.id = ib.listing_id
                    WHERE ib.id = %s
                    AND sl.branch_id = %s
                    AND sl.product_id = (
                        SELECT product_id
                        FROM expiry_reports
                        WHERE id = %s
                    )
                    AND ib.quantity > 0
                    FOR UPDATE OF ib;
                """, (batch_id, employee_branch_id, report_id))

                batch = cursor.fetchone()

                if not batch:
                    return {"error": "invalid_batch"}

                old_expiry_date = batch[0]

                # 3. Update existing batch expiry date
                cursor.execute("""
                    UPDATE inventory_batches
                    SET
                        expiry_date = %s,
                        days_until_expiry = %s - CURRENT_DATE
                    WHERE id = %s;
                """, (
                    reported_expiry_date,
                    reported_expiry_date,
                    batch_id
                ))

                # 4. Record inventory change
                cursor.execute("""
                    INSERT INTO audit_logs (
                        user_id,
                        inventory_batch_id,
                        action,
                        old_expiry_date,
                        new_expiry_date
                    )
                    VALUES (%s, %s, %s, %s, %s);
                """, (
                    employee_id,
                    batch_id,
                    "EXPIRY_REPORT_APPROVED",
                    old_expiry_date,
                    reported_expiry_date
                ))

            else:

                if not review_notes or not review_notes.strip():
                    return {"error": "rejection_reason_required"}

            # 5. Mark report reviewed
            cursor.execute("""
                UPDATE expiry_reports
                SET
                    status = %s,
                    inventory_batch_id = %s,
                    reviewed_by = %s,
                    reviewed_at = CURRENT_TIMESTAMP,
                    review_notes = %s
                WHERE id = %s;
            """, (
                "approved" if action == "approve" else "rejected",
                batch_id,
                employee_id,
                review_notes,
                report_id
            ))

    return {
        "success": True,
        "report_id": report_id,
        "status": "approved" if action == "approve" else "rejected",
        "inventory_batch_id": batch_id
    }


# =========================
# EMPLOYEE INVENTORY
# =========================

def get_employee_inventory(branch_id):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            cursor.execute("""
                SELECT
                    ib.id,
                    p.name,
                    b.supermarket,
                    b.branch_name,
                    ib.quantity,
                    CURRENT_DATE + ib.days_until_expiry AS expiry_date,
                    ib.discount_percent
                FROM inventory_batches ib
                JOIN store_listings sl
                    ON sl.id = ib.listing_id
                JOIN products p
                    ON p.id = sl.product_id
                JOIN branches b
                    ON b.id = sl.branch_id
                WHERE b.id = %s
                ORDER BY p.name, ib.id;
            """, (branch_id,))

            rows = cursor.fetchall()

    return [
        {
            "batch_id": row[0],
            "product_name": row[1],
            "supermarket": row[2],
            "branch_name": row[3],
            "quantity": row[4],
            "expiry_date": row[5],
            "discount_percent": row[6]
        }
        for row in rows
    ]

# =========================
# UPDATE EMPLOYEE INVENTORY
# =========================

def update_employee_inventory(
    batch_id,
    branch_id,
    user_id,
    quantity,
    expiry_date,
    discount_percent
):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            # 1. Find batch and confirm branch ownership
            cursor.execute("""
                SELECT
                    ib.quantity,
                    CURRENT_DATE + ib.days_until_expiry AS expiry_date,
                    ib.discount_percent
                FROM inventory_batches ib
                JOIN store_listings sl
                    ON sl.id = ib.listing_id
                JOIN branches b
                    ON b.id = sl.branch_id
                WHERE ib.id = %s
                AND b.id = %s
                FOR UPDATE OF ib;
            """, (batch_id, branch_id))

            old_record = cursor.fetchone()

            if old_record is None:
                return None

            old_quantity = old_record[0]
            old_expiry_date = old_record[1]
            old_discount_percent = old_record[2]

            # 2. Update quantity, expiry date and discount
            cursor.execute("""
                UPDATE inventory_batches
                SET
                    quantity = %s,
                    expiry_date = %s,
                    days_until_expiry = %s - CURRENT_DATE,
                    discount_percent = %s
                WHERE id = %s;
            """, (
                quantity,
                expiry_date,
                expiry_date,
                discount_percent,
                batch_id
            ))

            # 3. Record all inventory changes in audit log
            cursor.execute("""
                INSERT INTO audit_logs (
                    user_id,
                    inventory_batch_id,
                    action,
                    old_quantity,
                    new_quantity,
                    old_expiry_date,
                    new_expiry_date,
                    old_discount_percent,
                    new_discount_percent
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s);
            """, (
                user_id,
                batch_id,
                "INVENTORY_UPDATED",
                old_quantity,
                quantity,
                old_expiry_date,
                expiry_date,
                old_discount_percent,
                discount_percent
            ))

    return {
        "batch_id": batch_id,
        "quantity": quantity,
        "expiry_date": expiry_date,
        "discount_percent": discount_percent
    }

# =========================
# EMPLOYEE AUDIT LOGS
# =========================

def get_employee_audit_logs(branch_id):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            cursor.execute("""
                SELECT
                    al.id,
                    al.user_id,
                    u.username,
                    al.inventory_batch_id,
                    p.name,
                    b.supermarket,
                    b.branch_name,
                    al.action,
                    al.old_quantity,
                    al.new_quantity,
                    al.old_expiry_date,
                    al.new_expiry_date,
                    al.old_discount_percent,
                    al.new_discount_percent,
                    al.created_at
                FROM audit_logs al
                JOIN inventory_batches ib
                    ON ib.id = al.inventory_batch_id
                JOIN store_listings sl
                    ON sl.id = ib.listing_id
                JOIN products p
                    ON p.id = sl.product_id
                JOIN branches b
                    ON b.id = sl.branch_id
                JOIN users u
                    ON u.id = al.user_id
                WHERE b.id = %s
                ORDER BY al.created_at DESC;
            """, (branch_id,))

            rows = cursor.fetchall()

    return [
        {
            "id": row[0],
            "user_id": row[1],
            "username": row[2],
            "batch_id": row[3],
            "product_name": row[4],
            "supermarket": row[5],
            "branch_name": row[6],
            "action": row[7],
            "old_quantity": row[8],
            "new_quantity": row[9],
            "old_expiry_date": row[10],
            "new_expiry_date": row[11],
            "old_discount_percent": row[12],
            "new_discount_percent": row[13],
            "created_at": row[14]
        }
        for row in rows
    ]
