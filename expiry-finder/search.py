def find_expiring_products(products, max_days=3):
    expiring_products = [
        product for product in products
        if product.days_remaining > 0 and product.days_remaining <= max_days
    ]

    return expiring_products


def sort_products_by_price(products):
    sorted_products = sorted(
        products,
        key=lambda product: product.price
    )

    return sorted_products