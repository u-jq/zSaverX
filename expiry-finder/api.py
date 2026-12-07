from fastapi import FastAPI, Query, HTTPException
from pydantic import BaseModel
from database import get_connection, get_discounted_deals
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class Pokemon(BaseModel):
    name: str
    type: str

pokemons = [
    {"name": "Bulbasaur", "type": "Grass"},
    {"name": "Charmander", "type": "Fire"},
    {"name": "Squirtle", "type": "Water"}
]

@app.get("/")
def home():
    return {"message": "Welcome to Prof Oak Pokedex"}

@app.get("/pokemon")
def get_pokemon():
    return pokemons

@app.get("/pokemon/{pokemon_name}")
def get_one_pokemon(pokemon_name: str):

    for pokemon in pokemons:
        if pokemon["name"].lower() == pokemon_name.lower():
            return pokemon

    return {"error": "Pokemon not found"}

@app.post("/pokemon")
def add_pokemon(new_pokemon: Pokemon):

    pokemons.append(new_pokemon.model_dump())

    return {
        "message": "Pokemon added successfully!",
        "pokemon": new_pokemon
    }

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

@app.post("/products")
def add_product(new_product: Product):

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
        "product": new_product
    }

@app.put("/products/{product_id}")
def update_product(product_id: int, updated_product: Product):

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute(
        """
        UPDATE products
        SET name = %s, category = %s, price = %s
        WHERE id = %s
        RETURNING id;
        """,
        (updated_product.name,
        updated_product.category, 
        updated_product.price, 
        product_id)
    )

    result = cursor.fetchone()

    connection.commit()

    cursor.close()
    connection.close()

    if result is None:
        return {"Message": "Product not found"}

    return {
        "message": "Product updated successfully!",
        "id": product_id,
        "product": updated_product
    }

@app.delete("/products/{product_id}")
def delete_product(product_id: int):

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
        return {"Message": "Product not found"}

    return {
        "message": "Product deleted successfully!",
        "id": product_id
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

