import psycopg
import os
from dotenv import load_dotenv

load_dotenv()

def get_connection():
    connection = psycopg.connect(
        host=os.getenv("DB_HOST"),
        dbname=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        port=os.getenv("DB_PORT")
    )

    return connection

def get_discounted_deals(selected_location):

    connection = get_connection()

    cursor = connection.cursor()

    cursor.execute(
        "SELECT * FROM get_discounted_deals(%s)",
        (selected_location,)
    )

    deals = cursor.fetchall()

    cursor.close()
    connection.close()

    return deals



def get_listings_by_location(selected_location):

    connection = get_connection()
    cursor = connection.cursor()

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
        (selected_location,selected_location)
    )

    listings = cursor.fetchall()

    cursor.close()
    connection.close()

    return listings


def get_discounted_listings_by_location(selected_location):

    connection = get_connection()

    cursor = connection.cursor()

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
        (selected_location,selected_location)
    )

    deals = cursor.fetchall()

    cursor.close()
    connection.close()

    return deals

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

def create_expiry_report(user_id, inventory_batch_id, reported_expiry_date):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            # Create the customer's expiry report
            cursor.execute(
                """
                INSERT INTO expiry_reports
                    (user_id, inventory_batch_id, reported_expiry_date)
                VALUES (%s, %s, %s)
                RETURNING id, status, created_at;
                """,
                (user_id, inventory_batch_id, reported_expiry_date)
            )

            report = cursor.fetchone()

            # Count this customer's reports in the last 10 minutes
            cursor.execute(
                """
                SELECT COUNT(*)
                FROM expiry_reports
                WHERE user_id = %s
                AND created_at >= CURRENT_TIMESTAMP - INTERVAL '10 minutes';
                """,
                (user_id,)
            )

            report_count = cursor.fetchone()[0]

            # Record a security warning if the threshold is reached
            if report_count >= 5:
                cursor.execute(
                    """
                    INSERT INTO audit_logs
                        (user_id, inventory_batch_id, action)
                    VALUES (%s, %s, %s);
                    """,
                    (
                        user_id,
                        inventory_batch_id,
                        'SECURITY_FLAG:REPEATED_EXPIRY_REPORTS'
                    )
                )

    return report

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
