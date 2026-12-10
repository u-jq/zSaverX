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

