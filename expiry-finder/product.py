class Product:
    def __init__(self, name, price, days_remaining):
        self.name = name
        self.price = price
        self.days_remaining = days_remaining

    def check_expiry(self):
        if self.days_remaining <= 0:
            return "Expired!"
        elif self.days_remaining <= 3:
            return "Expiring soon!"
        else:
            return "Fresh!"