
const API_URL = "http://127.0.0.1:8000";

const searchBox = document.getElementById("productSearch");
const searchButton = document.getElementById("searchButton");
const searchMessage = document.getElementById("searchMessage");
const productList = document.getElementById("productList");
const dealsList = document.getElementById("dealsList");
const dealsExpiryFilter = document.getElementById("dealsExpiryFilter");
const toggleDealsButton = document.getElementById("toggleDealsButton");

let showAllDeals = false;
const locationSelect = document.getElementById("locationSelect");
const sortSelect = document.getElementById("sortSelect");
const categorySelect = document.getElementById("categorySelect");

console.log("JavaScript is connected!");

let allProducts = [];
let allListings = [];

const supermarkets = [
    "FairPrice",
    "Cold Storage",
    "Giant"
];

const locations = [
    "Hougang",
    "Sengkang",
    "Serangoon"
];


// =========================
// USER INFORMATION
// =========================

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


// =========================
// CUSTOMER FAVOURITES
// =========================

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


// =========================
// PRICE CALCULATION
// =========================

function getEffectivePrice(listing) {
    const price = Number(listing.price);
    const discount = Number(listing.discount_percent || 0);

    return price * (1 - discount / 100);
}


// =========================
// EXPIRY DATE CALCULATIONS
// =========================

function getExpiryTimestamp(expiryDate) {
    if (!expiryDate) {
        return Number.POSITIVE_INFINITY;
    }

    const dateString = String(expiryDate);

    const parsedDate = new Date(
        dateString.length === 10
            ? dateString + "T00:00:00"
            : dateString
    );

    if (Number.isNaN(parsedDate.getTime())) {
        return Number.POSITIVE_INFINITY;
    }

    return parsedDate.getTime();
}


function getDaysUntilExpiry(expiryDate) {
    if (!expiryDate) return null;

    const dateString = String(expiryDate);

    // Parse date-only values using local calendar dates.
    const parts = dateString.substring(0, 10).split("-");

    if (parts.length !== 3) return null;

    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);

    const expiry = new Date(year, month - 1, day);
    const today = new Date();

    today.setHours(0, 0, 0, 0);

    if (
        Number.isNaN(expiry.getTime()) ||
        expiry.getFullYear() !== year ||
        expiry.getMonth() !== month - 1 ||
        expiry.getDate() !== day
    ) {
        return null;
    }

    expiry.setHours(0, 0, 0, 0);

    return Math.round(
        (expiry.getTime() - today.getTime()) /
        (1000 * 60 * 60 * 24)
    );
}


function formatExpiryDate(expiryDate) {
    const timestamp = getExpiryTimestamp(expiryDate);

    if (!Number.isFinite(timestamp)) {
        return "Unknown";
    }

    return new Date(timestamp).toLocaleDateString("en-GB");
}


function getExpiryMessage(days) {
    if (days === 0) {
        return "Expires today";
    }

    if (days === 1) {
        return "Expires tomorrow";
    }

    return `Expires in ${days} days`;
}


// =========================
// DISPLAY NORMAL PRODUCTS
// =========================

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


// =========================
// DISPLAY INVENTORY LISTINGS
// =========================

function displayListings(listings) {
    productList.replaceChildren();

    const currentUser = getCurrentUser();
    const favoritesPromise = getCustomerFavorites();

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

        batches.forEach(batch => {
            const batchInfo = document.createElement("div");
            batchInfo.classList.add("batch-info");

            const locationParagraph = document.createElement("p");
            locationParagraph.textContent =
                `Location: ${batch.location}`;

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
            expiryParagraph.textContent =
                `Expiry: ${formatExpiryDate(batch.expiry_date)}`;

            const quantityParagraph = document.createElement("p");
            quantityParagraph.textContent =
                `Quantity: ${batch.quantity} packs`;

            const price = Number(batch.price);
            const discountPercent = Number(batch.discount_percent || 0);

            const priceParagraph = document.createElement("p");

            if (discountPercent > 0) {
                const actualPrice = getEffectivePrice(batch);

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
                priceParagraph.textContent =
                    `Price: $${price.toFixed(2)}`;
            }

            batchInfo.append(
                locationParagraph,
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


// =========================
// FILTER LISTINGS
// =========================

function filterListings(listings) {
    const searchTerm = searchBox.value.toLowerCase().trim();
    const selectedLocation = locationSelect.value;
    const selectedCategory = categorySelect.value;

    const isSupermarketSelected =
        supermarkets.includes(selectedLocation);

    return listings.filter(listing => {
        const matchesName =
            listing.product_name.toLowerCase().includes(searchTerm);

        const matchesCategory =
            selectedCategory === "" ||
            listing.category === selectedCategory;

        const matchesLocation =
            !locations.includes(selectedLocation) ||
            listing.location === selectedLocation;

        const matchesSupermarket =
            !isSupermarketSelected ||
            listing.supermarket === selectedLocation;

        return (
            matchesName &&
            matchesCategory &&
            matchesLocation &&
            matchesSupermarket
        );
    });
}


// =========================
// NEAR EXPIRY DEALS
// =========================

function displayNearExpiryDeals(listings) {
    if (!dealsList) return;

    dealsList.replaceChildren();

    const expiryLimit = Number(dealsExpiryFilter?.value || 7);
    const selectedSort = sortSelect.value;

    let nearExpiryListings = listings
        .map(listing => ({
            ...listing,
            daysUntilExpiry: getDaysUntilExpiry(listing.expiry_date)
        }))
        .filter(listing =>
            listing.daysUntilExpiry !== null &&
            listing.daysUntilExpiry >= 0 &&
            listing.daysUntilExpiry <= expiryLimit
        );

        
        // Apply the selected sorting option to Near Expiry Deals.

        if (selectedSort === "price-low") {

            nearExpiryListings.sort((a, b) =>
                getEffectivePrice(a) - getEffectivePrice(b)
            );

        } else if (selectedSort === "price-high") {

            nearExpiryListings.sort((a, b) =>
                getEffectivePrice(b) - getEffectivePrice(a)
            );

        } else if (selectedSort === "expiry-early") {

            nearExpiryListings.sort((a, b) =>
                getExpiryTimestamp(a.expiry_date) -
                getExpiryTimestamp(b.expiry_date)
            );

        } else if (selectedSort === "expiry-late") {

            nearExpiryListings.sort((a, b) =>
                getExpiryTimestamp(b.expiry_date) -
                getExpiryTimestamp(a.expiry_date)
            );

        } else {

            // Default: earliest expiry first.
            nearExpiryListings.sort((a, b) =>
                getExpiryTimestamp(a.expiry_date) -
                getExpiryTimestamp(b.expiry_date)
            );

        }


    if (nearExpiryListings.length === 0) {
        const message = document.createElement("p");
        message.textContent =
            "No products match your near-expiry filters.";

        dealsList.appendChild(message);

        if (toggleDealsButton) {
            toggleDealsButton.style.display = "none";
        }

        return;
    }

    const visibleListings = showAllDeals
        ? nearExpiryListings
        : nearExpiryListings.slice(0, 3);

    visibleListings.forEach(batch => {
        const dealCard = document.createElement("div");
        dealCard.classList.add("product-card", "deal-card");

        const product = allProducts.find(item =>
            item[1] === batch.product_name
        );

        if (product) {
            dealCard.addEventListener("click", function() {
                window.location.href =
                    `product.html?id=${encodeURIComponent(product[0])}`;
            });
        }

        const heading = document.createElement("h3");
        heading.textContent = batch.product_name;

        const supermarket = document.createElement("p");
        supermarket.textContent =
            `Supermarket: ${batch.supermarket}`;

        const location = document.createElement("p");
        location.textContent =
            `Location: ${batch.location}`;

        const expiry = document.createElement("p");
        expiry.textContent =
            `${getExpiryMessage(batch.daysUntilExpiry)} (${formatExpiryDate(batch.expiry_date)})`;

        expiry.classList.add("expiry-warning");

        const quantity = document.createElement("p");
        quantity.textContent =
            `Quantity: ${batch.quantity} packs`;

        const price = document.createElement("p");
        const originalPrice = Number(batch.price);
        const discountPercent = Number(batch.discount_percent || 0);

        if (discountPercent > 0) {
            const discountedPrice = getEffectivePrice(batch);

            const oldPrice = document.createElement("s");
            oldPrice.textContent = `$${originalPrice.toFixed(2)}`;

            const newPrice = document.createElement("strong");
            newPrice.textContent =
                `$${discountedPrice.toFixed(2)}`;

            price.append(
                oldPrice,
                document.createTextNode(" "),
                newPrice
            );

            const badge = document.createElement("span");
            badge.classList.add("discount-badge");
            badge.textContent = `${discountPercent}% OFF`;

            dealCard.appendChild(badge);
        } else {
            price.textContent =
                `Price: $${originalPrice.toFixed(2)}`;
        }

        dealCard.append(
            heading,
            supermarket,
            location,
            expiry,
            quantity,
            price
        );

        dealsList.appendChild(dealCard);
    });

    // Show or hide the View All button.
    if (toggleDealsButton) {
        if (nearExpiryListings.length <= 3) {
            toggleDealsButton.style.display = "none";
        } else {
            toggleDealsButton.style.display = "block";
            toggleDealsButton.textContent = showAllDeals
                ? "Show Less"
                : `View All ${nearExpiryListings.length} Deals`;
        }
    }
}

// =========================
// SORT LISTINGS
// =========================

function sortListings(listings, sortOption) {
    if (sortOption === "price-low") {
        listings.sort((a, b) =>
            getEffectivePrice(a) - getEffectivePrice(b)
        );
    }

    if (sortOption === "price-high") {
        listings.sort((a, b) =>
            getEffectivePrice(b) - getEffectivePrice(a)
        );
    }

    if (sortOption === "expiry-early") {
        listings.sort((a, b) =>
            getExpiryTimestamp(a.expiry_date) -
            getExpiryTimestamp(b.expiry_date)
        );
    }

    if (sortOption === "expiry-late") {
        listings.sort((a, b) => {
            const dateA = getExpiryTimestamp(a.expiry_date);
            const dateB = getExpiryTimestamp(b.expiry_date);

            if (!Number.isFinite(dateA)) return 1;
            if (!Number.isFinite(dateB)) return -1;

            return dateB - dateA;
        });
    }

    return listings;
}


// =========================
// GET PRODUCTS AND LISTINGS
// =========================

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

        // Load all inventory listings for the deals section.
        try {
            const listingsResponse = await fetch(`${API_URL}/listings`);

            if (!listingsResponse.ok) {
                throw new Error("Unable to retrieve inventory listings.");
            }

            allListings = await listingsResponse.json();

            if (!Array.isArray(allListings)) {
                throw new Error("Invalid inventory data received.");
            }

            displayNearExpiryDeals(allListings);

        } catch (error) {
            console.error("Unable to load near expiry deals:", error);

            if (dealsList) {
                dealsList.textContent =
                    "Unable to load near expiry deals.";
            }
        }

    } catch (error) {
        console.error("Unable to load products:", error);

        searchMessage.textContent = error.message;
        searchMessage.className = "search-error";
    }
}


// =========================
// SEARCH AND FILTER
// =========================

async function performSearch() {
    try {
        const selectedLocation = locationSelect.value;
        const selectedSort = sortSelect.value;

        const isSortSelected = selectedSort !== "";

        // Use the same filtered listings for both sections.
        let matchingListings = filterListings(allListings);

        // Update Near Expiry Deals using the active filters.
        // Its own sorting always remains earliest expiry first.
        displayNearExpiryDeals(matchingListings);

        // If no listing filters are active,
        // show the normal product catalogue.
        if (
            selectedLocation === "" &&
            !isSortSelected &&
            searchBox.value.trim() === ""
        ) {
            const matchingProducts = allProducts.filter(product =>
                categorySelect.value === "" ||
                product[2] === categorySelect.value
            );

            displayProducts(matchingProducts);

            searchMessage.textContent = "";
            searchMessage.className = "";

            return;
        }

        // Apply the selected sort to the main product results.
        matchingListings = sortListings(
            matchingListings,
            selectedSort
        );

        if (matchingListings.length === 0) {
            productList.replaceChildren();

            searchMessage.textContent =
                "No matching products found.";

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


// =========================
// EVENT LISTENERS
// =========================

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
dealsExpiryFilter.addEventListener("change", function() {
    showAllDeals = false;
    performSearch();
});

toggleDealsButton.addEventListener("click", function() {
    showAllDeals = !showAllDeals;
    performSearch();
});

// =========================
// INITIALISE HOMEPAGE
// =========================

getProducts();
