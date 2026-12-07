from database import get_discounted_deals
from product import Product 
from search import find_expiring_products, sort_products_by_price 


product1 = Product("Yogurt", 5.50, 2)
product2 = Product("Milk", 3.20, 10)
product3 = Product("Cheese", 4.80, 0)
product4 = Product("Bread", 2.50, 3)
product5 = Product("Eggs", 4.00, 1)
product6 = Product("Chicken", 8.50, 2)
products = [product1, product2, product3, product4, product5, product6]

expiring_products = find_expiring_products(products)
sorted_products = sort_products_by_price(expiring_products)

for product in sorted_products:
    print(f"\nProduct: {product.name}, Price: ${product.price:.2f}, Days Remaining: {product.days_remaining}, Status: {product.check_expiry()}")


deals = get_discounted_deals("Hougang")

for deal in deals:
    print(f"""
Product: {deal[0]}
Supermarket: {deal[1]}
Location: {deal[2]}
Original Price: ${deal[3]}
Quantity: {deal[4]}
Days Until Expiry: {deal[5]}
Discount: {deal[6]}%
Discounted Price: ${deal[7]}
------------------------------
""")
