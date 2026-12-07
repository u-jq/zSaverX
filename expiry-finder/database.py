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
