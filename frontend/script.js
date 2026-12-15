
const API_URL = "http://127.0.0.1:8000";

const searchBox = document.getElementById("productSearch");
const searchButton = document.getElementById("searchButton");
const searchMessage = document.getElementById("searchMessage");
const productList = document.getElementById("productList");
const locationSelect = document.getElementById("locationSelect");
const sortSelect = document.getElementById("sortSelect");
const categorySelect = document.getElementById("categorySelect");

console.log("JavaScript is connected!");

let allProducts = [];

function getCurrentUser() {
    const userData = localStorage.getItem("user");

    if (!userData) return null;

    try {
        return JSON.parse(userData);
    } catch (error) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");
        return null;
    }
}

async function getCustomerFavorites() {
    const token = localStorage.getItem("access_token");

    if (!token) return [];

    try {
        const response = await fetch(`${API_URL}/favorites`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (!response.ok) return [];

        const favorites = await response.json();
        return Array.isArray(favorites) ? favorites : [];

    } catch (error) {
        console.error("Unable to load favourites:", error);
        return [];
    }
}

function createFavoriteButton(productId, currentUser, favoritesPromise) {
    if (currentUser && currentUser.role !== "customer") {
        return null;
    }

    const token = localStorage.getItem("access_token");
    const button = document.createElement("button");

    button.classList.add("favorite-btn");
    button.textContent = "Add to Favourites";

    if (token && currentUser) {
        button.disabled = true;
        button.textContent = "Checking...";

        favoritesPromise.then(favorites => {
            const alreadySaved = favorites.some(favorite =>
                Number(favorite.product_id) === Number(productId)
            );

            if (alreadySaved) {
                button.textContent = "Already in Favourites";
                button.classList.add("saved");
            } else {
                button.textContent = "Add to Favourites";
                button.disabled = false;
            }
        });
    }

    button.addEventListener("click", async function(event) {
        event.stopPropagation();

        if (!token || !currentUser) {
            window.location.href = "login-role.html";
            return;
        }

        if (currentUser.role !== "customer") {
            return;
        }

        button.disabled = true;
        button.textContent = "Saving...";

        try {
            const response = await fetch(`${API_URL}/favorites`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    product_id: productId
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.detail || "Unable to save favourite."
                );
            }

            if (
                result.message &&
                result.message.toLowerCase().includes("already")
            ) {
                button.textContent = "Already in Favourites";
            } else {
                button.textContent = "Saved";
            }

            button.classList.add("saved");

        } catch (error) {
            button.textContent = "Add to Favourites";
            button.disabled = false;
            alert(error.message);
        }
    });

    return button;
}

function displayProducts(products) {
    productList.replaceChildren();

    const currentUser = getCurrentUser();
    const favoritesPromise = getCustomerFavorites();

    products.forEach(product => {
        const productCard = document.createElement("div");
        productCard.classList.add("product-card");

        productCard.addEventListener("click", function() {
            window.location.href =
                `product.html?id=${encodeURIComponent(product[0])}`;
        });

        const productName = document.createElement("h3");
        productName.textContent = product[1];

        const category = document.createElement("p");
        category.textContent = `Category: ${product[2]}`;

        productCard.appendChild(productName);
        productCard.appendChild(category);

        const favoriteButton = createFavoriteButton(
            product[0],
            currentUser,
            favoritesPromise
        );

        if (favoriteButton) {
            productCard.appendChild(favoriteButton);
        }

        productList.appendChild(productCard);
    });
}

function displayListings(listings) {
    productList.replaceChildren();

    const currentUser = getCurrentUser();
    const favoritesPromise = getCustomerFavorites();

    // Group batches by product name.
    const productGroups = new Map();

    listings.forEach(listing => {
        const productName = listing.product_name;

        if (!productGroups.has(productName)) {
            productGroups.set(productName, []);
        }

        productGroups.get(productName).push(listing);
    });

    productGroups.forEach((batches, productName) => {
        const productCard = document.createElement("div");
        productCard.classList.add("product-card");

        const product = allProducts.find(item =>
            item[1] === productName
        );

        if (product) {
            productCard.addEventListener("click", function() {
                window.location.href =
                    `product.html?id=${encodeURIComponent(product[0])}`;
            });
        }

        const heading = document.createElement("h3");
        heading.textContent = productName;
        productCard.appendChild(heading);

        const location = document.createElement("p");
        location.textContent = `Location: ${batches[0].location}`;
        productCard.appendChild(location);

        batches.forEach(batch => {
            const batchInfo = document.createElement("div");
            batchInfo.classList.add("batch-info");

            const supermarketParagraph = document.createElement("p");
            supermarketParagraph.append("Supermarket: ");

            const supermarketName = document.createElement("span");
            supermarketName.classList.add("supermarket-name");

            const supermarketClasses = {
                "FairPrice": "fairprice",
                "Cold Storage": "cold-storage",
                "Giant": "giant"
            };

            const supermarketClass =
                supermarketClasses[batch.supermarket];

            if (supermarketClass) {
                supermarketName.classList.add(supermarketClass);
            }

            supermarketName.textContent = batch.supermarket;
            supermarketParagraph.appendChild(supermarketName);

            const expiryParagraph = document.createElement("p");
            const expiryDate = new Date(
                batch.expiry_date + "T00:00:00"
            );

            expiryParagraph.textContent =
                `Expiry: ${Number.isNaN(expiryDate.getTime()) ? "Unknown" : expiryDate.toLocaleDateString("en-GB")}`;

            const quantityParagraph = document.createElement("p");
            quantityParagraph.textContent =
                `Quantity: ${batch.quantity} packs`;

            const price = Number(batch.price);
            const discountPercent = Number(batch.discount_percent || 0);

            const priceParagraph = document.createElement("p");

            if (discountPercent > 0) {
                const actualPrice =
                    price * (1 - discountPercent / 100);

                const originalPrice = document.createElement("s");
                originalPrice.textContent = `$${price.toFixed(2)}`;

                const discountedPrice = document.createElement("strong");
                discountedPrice.textContent =
                    `$${actualPrice.toFixed(2)}`;

                priceParagraph.append(
                    originalPrice,
                    document.createTextNode(" "),
                    discountedPrice
                );

                const discountBadge = document.createElement("span");
                discountBadge.classList.add("discount-badge");
                discountBadge.textContent =
                    `${discountPercent}% OFF`;

                batchInfo.appendChild(discountBadge);

            } else {
                priceParagraph.textContent = `Price: $${price.toFixed(2)}`;
            }

            batchInfo.append(
                supermarketParagraph,
                expiryParagraph,
                quantityParagraph,
                priceParagraph
            );

            productCard.appendChild(batchInfo);
        });

        if (product) {
            const favoriteButton = createFavoriteButton(
                product[0],
                currentUser,
                favoritesPromise
            );

            if (favoriteButton) {
                productCard.appendChild(favoriteButton);
            }
        }

        productList.appendChild(productCard);
    });
}

async function getProducts() {
    try {
        const response = await fetch(`${API_URL}/products?limit=100`);

        if (!response.ok) {
            throw new Error("Unable to retrieve products.");
        }

        allProducts = await response.json();

        if (!Array.isArray(allProducts)) {
            throw new Error("Invalid product data received.");
        }

        displayProducts(allProducts);

    } catch (error) {
        console.error("Unable to load products:", error);
        searchMessage.textContent = error.message;
        searchMessage.className = "search-error";
    }
}

async function performSearch() {
    try {
        const searchTerm = searchBox.value.toLowerCase().trim();
        const selectedLocation = locationSelect.value;
        const selectedCategory = categorySelect.value;
        const selectedSupermarket = sortSelect.value;

        const supermarkets = [
            "FairPrice",
            "Cold Storage",
            "Giant"
        ];

        const isSupermarketSelected =
            supermarkets.includes(selectedSupermarket);

        const isPriceSort =
            selectedSupermarket === "price-low" ||
            selectedSupermarket === "price-high";

        if (
            selectedLocation === "" &&
            !isSupermarketSelected &&
            !isPriceSort &&
            searchTerm === ""
        ) {
            const matchingProducts = allProducts.filter(product =>
                selectedCategory === "" ||
                product[2] === selectedCategory
            );

            displayProducts(matchingProducts);
            searchMessage.textContent = "";
            return;
        }

        let listingsURL = selectedLocation === ""
            ? `${API_URL}/listings`
            : `${API_URL}/listings/${encodeURIComponent(selectedLocation)}`;

        const response = await fetch(listingsURL);

        if (!response.ok) {
            throw new Error("Unable to retrieve inventory listings.");
        }

        const listings = await response.json();

        let matchingListings = listings.filter(listing => {
            const matchesName =
                listing.product_name.toLowerCase().includes(searchTerm);

            const matchesCategory =
                selectedCategory === "" ||
                listing.category === selectedCategory;

            const matchesSupermarket =
                !isSupermarketSelected ||
                listing.supermarket === selectedSupermarket;

            return (
                matchesName &&
                matchesCategory &&
                matchesSupermarket
            );
        });

        if (selectedSupermarket === "price-low") {
            matchingListings.sort((a, b) => {
                const priceA = Number(a.price) *
                    (1 - Number(a.discount_percent || 0) / 100);

                const priceB = Number(b.price) *
                    (1 - Number(b.discount_percent || 0) / 100);

                return priceA - priceB;
            });
        }

        if (selectedSupermarket === "price-high") {
            matchingListings.sort((a, b) => {
                const priceA = Number(a.price) *
                    (1 - Number(a.discount_percent || 0) / 100);

                const priceB = Number(b.price) *
                    (1 - Number(b.discount_percent || 0) / 100);

                return priceB - priceA;
            });
        }

        if (matchingListings.length === 0) {
            productList.replaceChildren();
            searchMessage.textContent = "No matching products found.";
            searchMessage.className = "search-error";
        } else {
            displayListings(matchingListings);
            searchMessage.textContent =
                `Found ${matchingListings.length} listings.`;
            searchMessage.className = "search-success";
        }

    } catch (error) {
        console.error("Search failed:", error);
        productList.replaceChildren();
        searchMessage.textContent =
            "Something went wrong while searching. Please try again.";
        searchMessage.className = "search-error";
    }
}

locationSelect.addEventListener("change", function() {
    searchMessage.textContent = "";
    performSearch();
});

categorySelect.addEventListener("change", performSearch);
sortSelect.addEventListener("change", performSearch);
searchButton.addEventListener("click", performSearch);

searchBox.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        performSearch();
    }
});

searchBox.addEventListener("input", performSearch);

getProducts();
