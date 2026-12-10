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

// Store all products retrieved from PostgreSQL
let allProducts = [];


// Display products on the website
    function displayProducts(products) {

        productList.innerHTML = "";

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

    // Create one card for each product
    Object.entries(productGroups).forEach(([productName, batches]) => {

        let productCard = document.createElement("div");

        productCard.classList.add("product-card");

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