import os
import jwt

from datetime import datetime, timedelta, timezone
from pwdlib import PasswordHash

from fastapi import Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field

from psycopg.errors import UniqueViolation

from fastapi import FastAPI, Query, HTTPException
from database import (
    get_connection,
    get_discounted_deals,
    get_listings_by_location,
    get_discounted_listings_by_location,
    create_user,
    get_user_by_email,
    get_user_by_id,
    add_favorite,
    remove_favorite,
    get_user_favorites,
    update_user_password
)
from fastapi.middleware.cors import CORSMiddleware


# =========================
# AUTHENTICATION SETTINGS
# =========================

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

password_hasher = PasswordHash.recommended()

security = HTTPBearer(auto_error=False)


# =========================
# AUTHENTICATION MODELS
# =========================

class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=100)
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=8)


class LoginRequest(BaseModel):
    email: str
    password: str

class FavoriteRequest(BaseModel):
    product_id: int = Field(gt=0)

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8)
    confirm_password: str = Field(min_length=8)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class Product(BaseModel):
    name: str
    category: str
    price: float


class Deal(BaseModel):
    product_name: str
    supermarket: str
    location: str
    original_price: float
    quantity: int
    days_until_expiry: int
    discount_percent: float
    discounted_price: float

@app.get("/products")
def get_products(
    category: str = None,
    search: str = None,
    sort_order: str = "asc",
    limit: int = Query(default=10, ge=1, le=100),
    page: int = Query(default=1, ge=1)
    ):

    offset = (page - 1) * limit

    connection = get_connection()

    cursor = connection.cursor()

    query = "SELECT * FROM products WHERE 1=1"
    parameters = []

    if category:
        query += " AND category ILIKE %s"
        parameters.append(category)

    if search: 
        query += " AND name ILIKE %s"
        parameters.append(f"%{search}%")

    print(query)
    print(parameters)

    if sort_order.lower() == "desc":
        query += " ORDER BY price DESC, id ASC"
    else:
        query += " ORDER BY price ASC, id ASC"
    query += " LIMIT %s"
    parameters.append(limit)
    query += " OFFSET %s"
    parameters.append(offset)

    cursor.execute(query, parameters)

    products = cursor.fetchall()

    cursor.close()
    connection.close()

    return products 

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):

    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Please log in first."
        )

    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM]
        )

        user_id = int(payload["sub"])

    except (jwt.InvalidTokenError, KeyError, ValueError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired login token."
        )

    current_user = get_user_by_id(user_id)

    if current_user is None:
        raise HTTPException(
            status_code=401,
            detail="User account not found."
        )

    return {
        "id": current_user[0],
        "username": current_user[1],
        "email": current_user[2],
        "role": current_user[3],
        "branch_id": current_user[4]
    }
def require_customer(
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "customer":
        raise HTTPException(
            status_code=403,
            detail="Customer access only."
        )

    return current_user


def require_employee(
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "employee":
        raise HTTPException(
            status_code=403,
            detail="Employee access only."
        )

    return current_user

@app.post("/products")
def add_product(
    new_product: Product,
    current_user: dict = Depends(require_employee)
):

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute(
        """
        INSERT INTO products (name, category, price)
        VALUES (%s, %s, %s)
        RETURNING id;
        """,
        (new_product.name, new_product.category, new_product.price)
    )

    new_id = cursor.fetchone()[0]

    connection.commit()

    cursor.close()
    connection.close()

    return {
        "message": "Product added successfully!",
        "id": new_id,
        "product": new_product,
        "added_by": current_user["username"]
    }


@app.put("/products/{product_id}")
def update_product(
    product_id: int,
    updated_product: Product,
    current_user: dict = Depends(require_employee)
):

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute(
        """
        UPDATE products
        SET name = %s, category = %s, price = %s
        WHERE id = %s
        RETURNING id;
        """,
        (
            updated_product.name,
            updated_product.category,
            updated_product.price,
            product_id
        )
    )

    result = cursor.fetchone()

    connection.commit()

    cursor.close()
    connection.close()

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Product not found."
        )

    return {
        "message": "Product updated successfully!",
        "id": product_id,
        "product": updated_product,
        "updated_by": current_user["username"]
    }


@app.delete("/products/{product_id}")
def delete_product(
    product_id: int,
    current_user: dict = Depends(require_employee)
):

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute(
        """
        DELETE FROM products
        WHERE id = %s
        RETURNING id;
        """,
        (product_id,)
    )

    result = cursor.fetchone()

    connection.commit()

    cursor.close()
    connection.close()

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Product not found."
        )

    return {
        "message": "Product deleted successfully!",
        "id": product_id,
        "deleted_by": current_user["username"]
    }

@app.get("/deals/{location}", response_model=list[Deal])
def get_deals(location: str):

    valid_locations = ["Hougang", "Sengkang", "Serangoon"]

    if location not in valid_locations:
        raise HTTPException(
            status_code=404,
            detail="Location not found"
        )

    deals = get_discounted_deals(location)

    results = []

    for deal in deals:
        results.append({
            "product_name": deal[0],
            "supermarket": deal[1],
            "location": deal[2],
            "original_price": float(deal[3]),
            "quantity": deal[4],
            "days_until_expiry": deal[5],
            "discount_percent": float(deal[6]),
            "discounted_price": float(deal[7])
        })

    return results

@app.get("/listings")
def get_all_listings():

    listings = get_listings_by_location(None)

    results = []

    for listing in listings:

        results.append({
            "product_name": listing[0],
            "supermarket": listing[1],
            "location": listing[2],
            "price": float(listing[3]),
            "category": listing[4],
            "batch_id": listing[5],
            "quantity": listing[6],
            "expiry_date": listing[7].isoformat(),
            "discount_percent": float(listing[8])
        })

    return results

@app.get("/listings/{location}")
def get_listings(location: str):

    valid_locations = ["Hougang", "Sengkang", "Serangoon"]

    if location not in valid_locations:
        raise HTTPException(
            status_code=404,
            detail="Location not found"
        )

    listings = get_listings_by_location(location)

    results = []

    for listing in listings:

        results.append({
            "product_name": listing[0],
            "supermarket": listing[1],
            "location": listing[2],
            "price": float(listing[3]),
            "category": listing[4],
            "batch_id": listing[5],
            "quantity": listing[6],
            "expiry_date": listing[7].isoformat(),
            "discount_percent": float(listing[8])
        })

    return results

@app.get("/discounted-listings")
def get_all_discounted_listings():

    deals = get_discounted_listings_by_location(None)

    results = []

    for deal in deals:

        results.append({
            "product_name": deal[0],
            "supermarket": deal[1],
            "location": deal[2],
            "original_price": float(deal[3]),
            "quantity": deal[4],
            "expiry_date": deal[5].isoformat(),
            "discount_percent": float(deal[6]),
            "discounted_price": float(deal[7])
        })

    return results

@app.get("/discounted-listings/{location}")
def get_discounted_listings(location: str):

    valid_locations = ["Hougang", "Sengkang", "Serangoon"]

    if location not in valid_locations:
        raise HTTPException(
            status_code=404,
            detail="Location not found"
        )

    deals = get_discounted_listings_by_location(location)

    results = []

    for deal in deals:
        results.append({
            "product_name": deal[0],
            "supermarket": deal[1],
            "location": deal[2],
            "original_price": float(deal[3]),
            "quantity": deal[4],
            "expiry_date": deal[5],
            "discount_percent": float(deal[6]),
            "discounted_price": float(deal[7])
        })

    return results

# =========================
# CUSTOMER REGISTRATION
# =========================

@app.post("/auth/register")
def register_customer(user: RegisterRequest):

    username = user.username.strip()
    email = user.email.strip().lower()

    if not username or not email:
        raise HTTPException(
            status_code=400,
            detail="Username and email are required."
        )

    hashed_password = password_hasher.hash(user.password)

    try:
        new_user = create_user(
            username,
            email,
            hashed_password
        )

    except UniqueViolation:
        raise HTTPException(
            status_code=409,
            detail="Username or email already exists."
        )

    return {
        "message": "Account created successfully!",
        "user": {
            "id": new_user[0],
            "username": new_user[1],
            "email": new_user[2],
            "role": new_user[3]
        }
    }

# =========================
# USER LOGIN
# =========================

@app.post("/auth/login")
def login_user(user: LoginRequest):

    email = user.email.strip().lower()

    existing_user = get_user_by_email(email)

    print("LOGIN EMAIL FOUND:", existing_user is not None)

    if existing_user is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    password_valid = password_hasher.verify(
        user.password,
        existing_user[3]
    )
    print("PASSWORD VALID:", password_valid)

    if not password_valid:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    access_token = jwt.encode(
        {
            "sub": str(existing_user[0]),
            "exp": datetime.now(timezone.utc)
                   + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        },
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": existing_user[0],
            "username": existing_user[1],
            "email": existing_user[2],
            "role": existing_user[4],
            "branch_id": existing_user[5]
        }
    }

# =========================
# CUSTOMER FAVOURITES API
# =========================

@app.post("/favorites")
def save_favorite(
    favorite: FavoriteRequest,
    current_user: dict = Depends(require_customer)
):

    try:
        result = add_favorite(
            current_user["id"],
            favorite.product_id
        )

    except UniqueViolation:
        raise HTTPException(
            status_code=409,
            detail="Product already in favourites."
        )

    if result is None:
        # Check whether the product exists
        with get_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    "SELECT id FROM products WHERE id = %s",
                    (favorite.product_id,)
                )
                product = cursor.fetchone()

        if product is None:
            raise HTTPException(
                status_code=404,
                detail="Product not found."
            )

        return {"message": "Product already in favourites."}

    return {"message": "Product added to favourites!"}


@app.get("/favorites")
def view_favorites(
    current_user: dict = Depends(require_customer)
):

    favorites = get_user_favorites(current_user["id"])

    return [
        {
            "product_id": item[0],
            "name": item[1],
            "category": item[2],
            "price": float(item[3]),
            "saved_at": item[4]
        }
        for item in favorites
    ]


@app.delete("/favorites/{product_id}")
def delete_favorite(
    product_id: int,
    current_user: dict = Depends(require_customer)
):

    result = remove_favorite(
        current_user["id"],
        product_id
    )

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Favourite not found."
        )

    return {"message": "Product removed from favourites!"}

# =========================
# CHANGE PASSWORD API
# =========================

@app.post("/auth/change-password")
def change_password(
    request: ChangePasswordRequest,
    current_user: dict = Depends(get_current_user)
):

    # 1. Check that the new passwords match
    if request.new_password != request.confirm_password:
        raise HTTPException(
            status_code=400,
            detail="New passwords do not match."
        )

    # 2. Prevent reusing the current password
    if password_hasher.verify(
        request.new_password,
        get_user_by_email(current_user["email"])[3]
    ):
        raise HTTPException(
            status_code=400,
            detail="New password must be different from current password."
        )

    # 3. Verify the current password
    existing_user = get_user_by_email(current_user["email"])

    if not password_hasher.verify(
        request.current_password,
        existing_user[3]
    ):
        raise HTTPException(
            status_code=400,
            detail="Current password is incorrect."
        )

    # 4. Hash the new password
    new_password_hash = password_hasher.hash(
        request.new_password
    )

    # 5. Update the database
    update_user_password(
        current_user["id"],
        new_password_hash
    )

    return {
        "message": "Password changed successfully!"
    }


