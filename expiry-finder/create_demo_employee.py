
from getpass import getpass
from pwdlib import PasswordHash
from psycopg.errors import UniqueViolation

from database import get_connection


password_hasher = PasswordHash.recommended()

print("Create a demo zSaverX employee account")

username = input("Username: ").strip()
email = input("Email: ").strip().lower()

password = getpass("Password (minimum 8 characters): ")

if len(password) < 8:
    print("Password must be at least 8 characters.")
    raise SystemExit

hashed_password = password_hasher.hash(password)

# Branch 1 = FairPrice Hougang
branch_id = 1

try:
    with get_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO users
                    (username, email, password_hash, role, branch_id)
                VALUES (%s, %s, %s, 'employee', %s)
                RETURNING id, username, email, role, branch_id;
                """,
                (username, email, hashed_password, branch_id)
            )

            employee = cursor.fetchone()

    print("\nEmployee account created successfully!")
    print("User ID:", employee[0])
    print("Username:", employee[1])
    print("Email:", employee[2])
    print("Role:", employee[3])
    print("Branch ID:", employee[4])

except UniqueViolation:
    print("Username or email already exists.")

