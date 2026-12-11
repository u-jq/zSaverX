let searchBox = document.getElementById("productSearch");

let searchButton = document.getElementById("searchButton");

let searchMessage = document.getElementById("searchMessage");

let productList = document.getElementById("productList");

let locationSelect = document.getElementById("locationSelect"); 

let sortSelect = document.getElementById("sortSelect");

let categorySelect = document.getElementById("categorySelect");

console.log("JavaScript is connected!");

locationSelect.addEventListener("change", function() {
    searchMessage.textContent = "";
    performSearch();
});

categorySelect.addEventListener("change", function() {
    searchMessage.textContent = "";
    performSearch();
});

sortSelect.addEventListener("change", function() {
    performSearch();
});

async function getCustomerFavorites() {
    const token = localStorage.getItem("access_token");

    if (!token) return [];

    try {
        const response = await fetch("http://127.0.0.1:8000/favorites", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!response.ok) return [];

        return await response.json();

    } catch (error) {
        console.error("Unable to load favourites:", error);
        return [];
    }
}
// Store all products retrieved from PostgreSQL
let allProducts = [];

function displayProducts(products) {

    productList.innerHTML = "";

    // Get current user
    let userData = localStorage.getItem("user");
    let currentUser = userData ? JSON.parse(userData) : null;
    let token = localStorage.getItem("access_token");
    let favoritesPromise = getCustomerFavorites();

    // Check whether this product is already saved

    for (let product of products) {

        let productCard = document.createElement("div");

        productCard.classList.add("product-card");

        productCard.addEventListener("click", function() {
            window.location.href = `product.html?id=${product[0]}`;
        });

        productCard.innerHTML = `
            <h3>${product[1]}</h3>
            <p>Category: ${product[2]}</p>
        `;

        // Add favourite button
        if (!currentUser || currentUser.role === "customer") {

            let favoriteButton = document.createElement("button");

            favoriteButton.classList.add("favorite-btn");
            favoriteButton.textContent = "Add to Favourites";

            // Check whether this product is already saved
if (token && currentUser && currentUser.role === "customer") {

    favoriteButton.disabled = true;
    favoriteButton.textContent = "Checking...";

    favoritesPromise.then(favorites => {

        const alreadySaved = favorites.some(favorite =>
            Number(favorite.product_id) === Number(product[0])
        );

        if (alreadySaved) {
            favoriteButton.textContent = "Already in Favourites";
            favoriteButton.classList.add("saved");
        } else {
            favoriteButton.textContent = "Add to Favourites";
            favoriteButton.disabled = false;
        }

    });
}

            favoriteButton.addEventListener("click", async function(event) {

                event.stopPropagation();

                if (!token || !currentUser) {
                    window.location.href = "login-role.html";
                    return;
                }

                favoriteButton.disabled = true;
                favoriteButton.textContent = "Saving...";

                try {

                    const response = await fetch(
                        "http://127.0.0.1:8000/favorites",
                        {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`
                            },
                            body: JSON.stringify({
                                product_id: product[0]
                            })
                        }
                    );

                    const result = await response.json();

                    if (!response.ok) {
                        throw new Error(
                            result.detail || "Unable to save favourite."
                        );
                    }

                    if (result.message && result.message.toLowerCase().includes("already")) {
                        favoriteButton.textContent = "Already in Favourites";
                        favoriteButton.classList.add("saved");
                    } else {
                        favoriteButton.textContent = "Saved";
                        favoriteButton.classList.add("saved");
                    }
                } catch (error) {

                    favoriteButton.textContent = "Add to Favourites";
                    favoriteButton.disabled = false;

                    alert(error.message);

                }

            });

            productCard.appendChild(favoriteButton);

        }

        productList.appendChild(productCard);

    }

}

function displayListings(listings, discounts = []) {

    productList.innerHTML = "";

    // Group all batches by product name
    let productGroups = {};

    listings.forEach(listing => {

        let productName = listing.product_name;

        if (!productGroups[productName]) {
            productGroups[productName] = [];
        }

        productGroups[productName].push(listing);

    });

    // Get current user
    let userData = localStorage.getItem("user");
    let currentUser = userData ? JSON.parse(userData) : null;
    let token = localStorage.getItem("access_token");

    // Check saved favourites
    let favoritesPromise = Promise.resolve([]);

    if (token && currentUser && currentUser.role === "customer") {
        favoritesPromise = fetch("http://127.0.0.1:8000/favorites", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        })
        .then(response => response.ok ? response.json() : [])
        .catch(error => {
            console.error("Unable to load favourites:", error);
            return [];
        });
    }

    // Create one card for each product
    Object.entries(productGroups).forEach(([productName, batches]) => {

        let productCard = document.createElement("div");
        productCard.classList.add("product-card");

        // Find the product's database ID
        let product = allProducts.find(function(item) {
            return item[1] === productName;
        });

        // Open product details when card is clicked
        productCard.addEventListener("click", function() {

            if (product) {
                window.location.href = `product.html?id=${product[0]}`;
            }

        });

        let batchHTML = batches.map(batch => {

            let price = Number(batch.price);
            let discountPercent = Number(batch.discount_percent || 0);

            let actualPrice = price * (1 - discountPercent / 100);

            let expiryDate = new Date(
                batch.expiry_date + "T00:00:00"
            ).toLocaleDateString("en-GB");

            return `
                <div class="batch-info">

                    <p>
                        Supermarket:
                        <span class="supermarket-name ${batch.supermarket.toLowerCase().replace(" ", "-")}">
                            ${batch.supermarket}
                        </span>
                    </p>

                    <p>Expiry: ${expiryDate}</p>

                    <p>Quantity: ${batch.quantity} packs</p>

                    ${discountPercent > 0 ? `
                        <p>
                            <s>$${price.toFixed(2)}</s>
                            <strong>$${actualPrice.toFixed(2)}</strong>
                        </p>

                        <span class="discount-badge">
                            ${discountPercent}% OFF
                        </span>
                    ` : `
                        <p>Price: $${price.toFixed(2)}</p>
                    `}

                </div>
            `;

        }).join("");

        productCard.innerHTML = `
            <h3>${productName}</h3>

            <p>Location: ${batches[0].location}</p>

            ${batchHTML}
        `;

        // Add favourite button for customers and logged-out visitors
        if (!currentUser || currentUser.role === "customer") {

            let favoriteButton = document.createElement("button");

            favoriteButton.classList.add("favorite-btn");
            favoriteButton.textContent = "Add to Favourites";

            // Check whether this product is already saved
if (token && currentUser && currentUser.role === "customer") {

    favoriteButton.disabled = true;
    favoriteButton.textContent = "Checking...";

    favoritesPromise.then(favorites => {

        const alreadySaved = favorites.some(favorite =>
            Number(favorite.product_id) === Number(product[0])
        );

        if (alreadySaved) {
            favoriteButton.textContent = "Already in Favourites";
            favoriteButton.classList.add("saved");
        } else {
            favoriteButton.textContent = "Add to Favourites";
            favoriteButton.disabled = false;
        }

        });
    }

            favoriteButton.addEventListener("click", async function(event) {

                // Don't open the product detail page
                event.stopPropagation();

                // Ask visitors to log in first
                if (!token || !currentUser) {
                    window.location.href = "login-role.html";
                    return;
                }

                if (!product) {
                    alert("Unable to find this product.");
                    return;
                }

                favoriteButton.disabled = true;
                favoriteButton.textContent = "Saving...";

                try {

                    const response = await fetch(
                        "http://127.0.0.1:8000/favorites",
                        {
                            method: "POST",

                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`
                            },

                            body: JSON.stringify({
                                product_id: product[0]
                            })
                        }
                    );

                    const result = await response.json();

                    if (!response.ok) {
                        throw new Error(
                            result.detail || "Unable to save favourite."
                        );
                    }

                    if (result.message && result.message.toLowerCase().includes("already")) {
                        favoriteButton.textContent = "Already in Favourites";
                        favoriteButton.classList.add("saved");
                    } else {
                        favoriteButton.textContent = "Saved";
                        favoriteButton.classList.add("saved");
                    }
                } catch (error) {

                    favoriteButton.textContent = "Add to Favourites";
                    favoriteButton.disabled = false;

                    alert(error.message);

                }

            });

            productCard.appendChild(favoriteButton);

        }

        productList.appendChild(productCard);

    });

}

function getActualPrice(listing, discounts) {

    let discount = discounts.find(function(deal) {

        return (
            deal.product_name === listing.product_name &&
            deal.supermarket === listing.supermarket
        );

    });

    if (discount) {
        return discount.discounted_price;
    }

    return listing.price;
}


// Retrieve products from FastAPI
async function getProducts() {

    let response = await fetch("http://127.0.0.1:8000/products?limit=100");

    allProducts = await response.json();

    displayProducts(allProducts);

}

async function getListingsByLocation() {

    let selectedLocation = locationSelect.value;

    if (selectedLocation === "") {
        displayProducts(allProducts);
        return;
    }
    let selectedSupermarket = sortSelect.value;

if (
    ["FairPrice", "Cold Storage", "Giant"].includes(selectedSupermarket)
) {
    productList.innerHTML = "";
    searchMessage.textContent = "Please select a location before filtering by supermarket.";
    searchMessage.className = "search-error";
    return;
}

    // Get normal listings
    let response = await fetch(
        `http://127.0.0.1:8000/listings/${selectedLocation}`
    );

    let listings = await response.json();
    console.log("First listing:", listings[0]);

    // Get discounted listings
    let discountResponse = await fetch(
        `http://127.0.0.1:8000/discounted-listings/${selectedLocation}`
    );

    let discounts = await discountResponse.json();

    console.log("Normal listings:", listings);
    console.log("Discounted listings:", discounts);

    displayListings(listings, discounts);
}

// Search for products


async function performSearch() {

    let searchTerm = searchBox.value.toLowerCase().trim();

    let selectedLocation = locationSelect.value;

    let selectedCategory = categorySelect.value;

    let selectedSupermarket = sortSelect.value;

    // Check whether a supermarket has been selected
    let supermarkets = ["FairPrice", "Cold Storage", "Giant"];

    let isSupermarketSelected = supermarkets.includes(selectedSupermarket);

    // If no location, supermarket or search term is selected,
    // show the normal product catalogue.
    if (
        selectedLocation === "" &&
        !isSupermarketSelected &&
        searchTerm === ""
    ) {

        let matchingProducts = allProducts.filter(function(product) {

            return selectedCategory === "" || product[2] === selectedCategory;

        });

        displayProducts(matchingProducts);

        searchMessage.textContent = "";

        return;
    }

    // Choose the correct API depending on location selection
    let listingsURL;
    let discountsURL;

    if (selectedLocation === "") {

        listingsURL = "http://127.0.0.1:8000/listings";

        discountsURL = "http://127.0.0.1:8000/discounted-listings";

    } else {

        listingsURL = `http://127.0.0.1:8000/listings/${selectedLocation}`;

        discountsURL = `http://127.0.0.1:8000/discounted-listings/${selectedLocation}`;

    }

    // Get inventory listings
    let response = await fetch(listingsURL);

    let listings = await response.json();

    // Get discounted listings
    let discountResponse = await fetch(discountsURL);

    let discounts = await discountResponse.json();

    // Filter the inventory
    let matchingListings = listings.filter(function(listing) {

        let matchesName =
            listing.product_name.toLowerCase().includes(searchTerm);

        let matchesCategory =
            selectedCategory === "" ||
            listing.category === selectedCategory;

        let matchesSupermarket =
            !isSupermarketSelected ||
            listing.supermarket === selectedSupermarket;

        return matchesName && matchesCategory && matchesSupermarket;

    });

    // Sort by actual price after discount
    if (selectedSupermarket === "price-low") {

        matchingListings.sort(function(a, b) {

            let priceA = Number(a.price) *
                (1 - Number(a.discount_percent) / 100);

            let priceB = Number(b.price) *
                (1 - Number(b.discount_percent) / 100);

            return priceA - priceB;

        });

    }

    if (selectedSupermarket === "price-high") {

        matchingListings.sort(function(a, b) {

            let priceA = Number(a.price) *
                (1 - Number(a.discount_percent) / 100);

            let priceB = Number(b.price) *
                (1 - Number(b.discount_percent) / 100);

            return priceB - priceA;

        });

    }

    // Display results
    if (matchingListings.length === 0) {

        productList.innerHTML = "";

        searchMessage.textContent =
            "No matching products found.";

        searchMessage.className = "search-error";

    } else {

        displayListings(matchingListings, discounts);

        searchMessage.textContent =
            "Found " + matchingListings.length + " listings.";

        searchMessage.className = "search-success";

    }

}


// Search button click
searchButton.addEventListener("click", performSearch);


// Enter key
searchBox.addEventListener("keydown", function(event) {

    if (event.key === "Enter") {

        performSearch();

    }

});


// Live search while typing
searchBox.addEventListener("input", performSearch);

// Load products when website opens
getProducts();