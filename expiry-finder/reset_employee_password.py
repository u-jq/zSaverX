
from getpass import getpass
from pwdlib import PasswordHash
from database import get_connection

password_hash = PasswordHash.recommended()

email = input("Enter employee email: ").strip()

new_password = getpass("Enter new password: ")
confirm_password = getpass("Confirm new password: ")

if len(new_password) < 8:
    print("Password must be at least 8 characters.")
    raise SystemExit

if new_password != confirm_password:
    print("Passwords do not match.")
    raise SystemExit

hashed_password = password_hash.hash(new_password)

with get_connection() as connection:
    with connection.cursor() as cursor:
        cursor.execute("""
            UPDATE users
            SET password_hash = %s
            WHERE LOWER(email) = LOWER(%s)
            AND role = 'employee'
            RETURNING id, username, email, branch_id;
        """, (hashed_password, email))

        employee = cursor.fetchone()

if employee:
    print("\nEmployee password reset successfully!")
    print("ID:", employee[0])
    print("Username:", employee[1])
    print("Email:", employee[2])
    print("Branch ID:", employee[3])
else:
    print("\nEmployee account not found.")
