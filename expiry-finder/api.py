
import os
import jwt
import hmac
import secrets

from datetime import date, datetime, timedelta, timezone
from pwdlib import PasswordHash

from fastapi import Depends
from pydantic import BaseModel, Field, EmailStr

from psycopg.errors import UniqueViolation

from fastapi import FastAPI, Query, HTTPException, Response
from fastapi import Request

from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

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
    update_user_password,
    create_expiry_report,
    get_user_expiry_reports,
    get_employee_expiry_reports,
    review_expiry_report,
    get_employee_inventory,
    update_employee_inventory,
    get_employee_audit_logs,
    get_report_branch_options
)

from fastapi.middleware.cors import CORSMiddleware


# =========================
# AUTHENTICATION SETTINGS
# =========================

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")

if not JWT_SECRET_KEY or len(JWT_SECRET_KEY) < 32:
    raise RuntimeError(
        "JWT_SECRET_KEY is missing or too short. "
        "Please configure a secure secret in your environment."
    )

JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60
AUTH_COOKIE_NAME = "zsaverx_access_token"

AUTH_COOKIE_HTTPONLY = True
AUTH_COOKIE_SECURE = os.getenv("AUTH_COOKIE_SECURE", "false").lower() == "true"
AUTH_COOKIE_SAMESITE = "lax"
AUTH_COOKIE_PATH = "/"

password_hasher = PasswordHash.recommended()

# =========================
# AUTHENTICATION MODELS
# =========================

class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=120)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=120)


class FavoriteRequest(BaseModel):
    product_id: int = Field(gt=0)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(max_length=128)
    new_password: str = Field(min_length=8, max_length=128)
    confirm_password: str = Field(min_length=8, max_length=128)


class ExpiryReportRequest(BaseModel):
    product_name: str = Field(min_length=1, max_length=255)
    supermarket: str = Field(min_length=1, max_length=100)
    branch_name: str = Field(min_length=1, max_length=255)
    reported_expiry_date: date


class ExpiryReportReviewRequest(BaseModel):
    action: str = Field(min_length=1)
    selected_batch_id: int | None = Field(default=None, gt=0)
    review_notes: str | None = None


class InventoryUpdateRequest(BaseModel):
    quantity: int = Field(ge=0)
    expiry_date: date
    discount_percent: float = Field(ge=0, le=100)


# =========================
# RATE LIMITING
# =========================

limiter = Limiter(key_func=get_remote_address)

app = FastAPI()

app.state.limiter = limiter

app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler
)


# =========================
# CORS SETTINGS
# =========================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================
# PRODUCT MODELS
# =========================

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


# =========================
# PRODUCTS API
# =========================

@app.get("/products")
def get_products(
    category: str = None,
    search: str = None,
    sort_order: str = "asc",
    limit: int = Query(default=10, ge=1, le=100),
    page: int = Query(default=1, ge=1)
):

    offset = (page - 1) * limit

    query = "SELECT * FROM products WHERE 1=1"
    parameters = []

    if category:
        query += " AND category ILIKE %s"
        parameters.append(category)

    if search:
        query += " AND name ILIKE %s"
        parameters.append(f"%{search}%")

    if sort_order.lower() == "desc":
        query += " ORDER BY price DESC, id ASC"
    else:
        query += " ORDER BY price ASC, id ASC"

    query += " LIMIT %s"
    parameters.append(limit)

    query += " OFFSET %s"
    parameters.append(offset)

    with get_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(query, parameters)
            products = cursor.fetchall()

    return products

# =========================
# AUTHENTICATION
# =========================

# =========================
# CSRF PROTECTION
# =========================

@app.middleware("http")
async def csrf_protection(request: Request, call_next):

    # Only protect requests that can change data
    if request.method in ("POST", "PUT", "PATCH", "DELETE"):

        # Login and registration do not require an existing session
        if request.url.path not in ("/auth/login", "/auth/register"):

            token = request.cookies.get(AUTH_COOKIE_NAME)
            csrf_header = request.headers.get("X-CSRF-Token")

            if not token or not csrf_header:
                return Response(
                    content='{"detail":"CSRF validation failed."}',
                    status_code=403,
                    media_type="application/json"
                )

            try:
                payload = jwt.decode(
                    token,
                    JWT_SECRET_KEY,
                    algorithms=[JWT_ALGORITHM]
                )

                csrf_claim = payload.get("csrf")

                if not csrf_claim or not hmac.compare_digest(
                    csrf_claim,
                    csrf_header
                ):
                    return Response(
                        content='{"detail":"CSRF validation failed."}',
                        status_code=403,
                        media_type="application/json"
                    )

            except jwt.InvalidTokenError:
                return Response(
                    content='{"detail":"Invalid or expired login token."}',
                    status_code=401,
                    media_type="application/json"
                )

    return await call_next(request)

def get_current_user(request: Request):

    # Get JWT from the HttpOnly cookie
    token = request.cookies.get(AUTH_COOKIE_NAME)

    if not token:
        raise HTTPException(
            status_code=401,
            detail="Please log in first."
        )

    # Validate the JWT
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

    # Check that the user account still exists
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

@app.get("/auth/me")
def get_logged_in_user(
    current_user: dict = Depends(get_current_user)
):
    return {
        "user": current_user
    }

@app.post("/auth/logout")
def logout_user(response: Response):

    response.delete_cookie(
        key=AUTH_COOKIE_NAME,
        path=AUTH_COOKIE_PATH,
        secure=AUTH_COOKIE_SECURE,
        httponly=AUTH_COOKIE_HTTPONLY,
        samesite=AUTH_COOKIE_SAMESITE
    )

    return {
        "message": "Logged out successfully."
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


# =========================
# ADD PRODUCT
# =========================

@app.post("/products")
def add_product(
    new_product: Product,
    current_user: dict = Depends(require_employee)
):

    with get_connection() as connection:
        with connection.cursor() as cursor:

            cursor.execute(
                """
                INSERT INTO products (name, category, price)
                VALUES (%s, %s, %s)
                RETURNING id;
                """,
                (
                    new_product.name,
                    new_product.category,
                    new_product.price
                )
            )

            new_id = cursor.fetchone()[0]

    return {
        "message": "Product added successfully!",
        "id": new_id,
        "product": new_product,
        "added_by": current_user["username"]
    }

# =========================
# UPDATE PRODUCT
# =========================

@app.put("/products/{product_id}")
def update_product(
    product_id: int,
    updated_product: Product,
    current_user: dict = Depends(require_employee)
):

    with get_connection() as connection:
        with connection.cursor() as cursor:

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

# =========================
# DEALS API
# =========================

@app.get("/deals/{location}", response_model=list[Deal])
def get_deals(location: str):

    valid_locations = [
        "Hougang",
        "Sengkang",
        "Serangoon"
    ]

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


# =========================
# ALL LISTINGS API
# =========================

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


# =========================
# LOCATION LISTINGS API
# =========================

@app.get("/listings/{location}")
def get_listings(location: str):

    valid_locations = [
        "Hougang",
        "Sengkang",
        "Serangoon"
    ]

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


# =========================
# ALL DISCOUNTED LISTINGS API
# =========================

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


# =========================
# LOCATION DISCOUNTED LISTINGS API
# =========================

@app.get("/discounted-listings/{location}")
def get_discounted_listings(location: str):

    valid_locations = [
        "Hougang",
        "Sengkang",
        "Serangoon"
    ]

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
@limiter.limit("5/hour")
def register_user(request: Request, user: RegisterRequest):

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


# =========================
# USER LOGIN
# =========================


# =========================
# USER LOGIN
# =========================

@app.post("/auth/login")
@limiter.limit("5/minute")
def login_user(request: Request, user: LoginRequest, response: Response):

    email = user.email.strip().lower()

    existing_user = get_user_by_email(email)

    if existing_user is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    password_valid = password_hasher.verify(
        user.password,
        existing_user[3]
    )

    if not password_valid:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    # Generate a CSRF token
    csrf_token = secrets.token_urlsafe(32)

    # Generate the JWT containing the CSRF token
    access_token = jwt.encode(
        {
            "sub": str(existing_user[0]),
            "exp": datetime.now(timezone.utc)
                   + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
            "csrf": csrf_token
        },
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM
    )

    # Store JWT in an HttpOnly cookie
    response.set_cookie(
        key=AUTH_COOKIE_NAME,
        value=access_token,
        httponly=AUTH_COOKIE_HTTPONLY,
        secure=AUTH_COOKIE_SECURE,
        samesite=AUTH_COOKIE_SAMESITE,
        path=AUTH_COOKIE_PATH,
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )

    # Return user details and CSRF token
    return {
        "user": {
            "id": existing_user[0],
            "username": existing_user[1],
            "email": existing_user[2],
            "role": existing_user[4],
            "branch_id": existing_user[5]
        },
        "csrf_token": csrf_token
    }

# =========================
# CUSTOMER REPORT BRANCH OPTIONS API
# =========================

@app.get("/report-branch-options")
def report_branch_options():

    options = get_report_branch_options()

    return {
        "branches": options
    }

# =========================
# CUSTOMER EXPIRY REPORT API
# =========================

@app.post("/expiry-reports")
@limiter.limit("5/hour")
def submit_expiry_report(
    request: Request,
    report_request: ExpiryReportRequest,
    current_user: dict = Depends(require_customer)
):

    product_name = report_request.product_name.strip()
    supermarket = report_request.supermarket.strip()
    branch_name = report_request.branch_name.strip()

    if not product_name or not supermarket or not branch_name:
        raise HTTPException(
            status_code=400,
            detail="Product, supermarket and branch names are required."
        )

    result = create_expiry_report(
        user_id=current_user["id"],
        product_name=product_name,
        supermarket=supermarket,
        branch_name=branch_name,
        reported_expiry_date=report_request.reported_expiry_date
    )

    if result.get("error") == "branch_not_found":
        raise HTTPException(
            status_code=404,
            detail=(
                "We couldn't find this branch. Please check "
                "the supermarket and branch names."
            )
        )

    return {
        "message": "Expiry report submitted successfully!",
        "report": result
    }


# =========================
# CUSTOMER EXPIRY REPORT HISTORY API
# =========================

@app.get("/expiry-reports/my-reports")
def get_my_expiry_reports(
    current_user: dict = Depends(require_customer)
):

    reports = get_user_expiry_reports(
        user_id=current_user["id"]
    )

    return {
        "reports": reports
    }


# =========================
# EMPLOYEE EXPIRY REPORT QUEUE API
# =========================

@app.get("/employee/expiry-reports")
def get_employee_reports(
    current_user: dict = Depends(require_employee)
):

    reports = get_employee_expiry_reports(
        branch_id=current_user["branch_id"]
    )

    return {
        "reports": reports
    }


# =========================
# EMPLOYEE REVIEW EXPIRY REPORT API
# =========================

@app.post("/employee/expiry-reports/{report_id}/review")
def review_employee_expiry_report(
    report_id: int,
    request: ExpiryReportReviewRequest,
    current_user: dict = Depends(require_employee)
):

    result = review_expiry_report(
        report_id=report_id,
        employee_id=current_user["id"],
        employee_branch_id=current_user["branch_id"],
        action=request.action.lower(),
        selected_batch_id=request.selected_batch_id,
        review_notes=request.review_notes
    )

    if result.get("error") == "report_not_found":
        raise HTTPException(
            status_code=404,
            detail="Report not found for your branch."
        )

    if result.get("error") == "already_reviewed":
        raise HTTPException(
            status_code=409,
            detail="This report has already been reviewed."
        )

    if result.get("error") in (
        "invalid_action",
        "batch_required",
        "invalid_batch",
        "rejection_reason_required"
    ):
        raise HTTPException(
            status_code=400,
            detail=result["error"]
        )

    return result


# =========================
# EMPLOYEE INVENTORY API
# =========================

@app.get("/employee/inventory")
def employee_inventory(
    current_user: dict = Depends(require_employee)
):

    inventory = get_employee_inventory(
        current_user["branch_id"]
    )

    return {
        "inventory": inventory
    }


# =========================
# UPDATE EMPLOYEE INVENTORY
# =========================

@app.put("/employee/inventory/{batch_id}")
def update_inventory(
    batch_id: int,
    request: InventoryUpdateRequest,
    current_user: dict = Depends(require_employee)
):

    result = update_employee_inventory(
        batch_id=batch_id,
        branch_id=current_user["branch_id"],
        user_id=current_user["id"],
        quantity=request.quantity,
        expiry_date=request.expiry_date,
        discount_percent=request.discount_percent
    )

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Inventory batch not found in your assigned branch."
        )

    return {
        "message": "Inventory updated successfully!",
        "inventory": result
    }


# =========================
# EMPLOYEE AUDIT LOG API
# =========================

@app.get("/employee/audit-logs")
def employee_audit_logs(
    current_user: dict = Depends(require_employee)
):

    logs = get_employee_audit_logs(
        current_user["branch_id"]
    )

    return {
        "audit_logs": logs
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

        return {
            "message": "Product already in favourites."
        }

    return {
        "message": "Product added to favourites!"
    }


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

    return {
        "message": "Product removed from favourites!"
    }


# =========================
# CHANGE PASSWORD API
# =========================

@app.put("/auth/change-password")
@limiter.limit("5/hour")
def change_password(
    request: Request,
    user: ChangePasswordRequest,
    current_user: dict = Depends(get_current_user)
):

    # 1. Check that the new passwords match
    if user.new_password != user.confirm_password:
        raise HTTPException(
            status_code=400,
            detail="New passwords do not match."
        )

    # 2. Get the existing account
    existing_user = get_user_by_email(
        current_user["email"]
    )

    if existing_user is None:
        raise HTTPException(
            status_code=404,
            detail="User account not found."
        )

    # 3. Verify the current password
    if not password_hasher.verify(
        user.current_password,
        existing_user[3]
    ):
        raise HTTPException(
            status_code=400,
            detail="Current password is incorrect."
        )

    # 4. Prevent reusing the current password
    if password_hasher.verify(
        user.new_password,
        existing_user[3]
    ):
        raise HTTPException(
            status_code=400,
            detail="New password must be different from current password."
        )

    # 5. Hash the new password
    new_password_hash = password_hasher.hash(
        user.new_password
    )

    # 6. Update the database
    update_user_password(
        current_user["id"],
        new_password_hash
    )

    return {
        "message": "Password changed successfully!"
    }
