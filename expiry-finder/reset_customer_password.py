
from getpass import getpass
from pwdlib import PasswordHash
from database import get_connection

password_hasher = PasswordHash.recommended()

email = input("Customer email: ").strip().lower()
password = getpass("New password (minimum 8 characters): ")

if len(password) < 8:
    print("Password must be at least 8 characters.")
    raise SystemExit

hashed_password = password_hasher.hash(password)

with get_connection() as connection:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            UPDATE users
            SET password_hash = %s
            WHERE email = %s
            AND role = 'customer'
            RETURNING id, username, email;
            """,
            (hashed_password, email)
        )

        customer = cursor.fetchone()

if customer:
    print("Customer password updated successfully!")
    print("Username:", customer[1])
    print("Email:", customer[2])
else:
    print("Customer account not found.")
