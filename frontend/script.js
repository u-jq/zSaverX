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

    for (let listing of listings) {

        let productCard = document.createElement("div");

        productCard.classList.add("product-card");

        // Find a matching discounted product
        let discount = discounts.find(function(deal) {

            return (
                deal.product_name === listing.product_name &&
                deal.supermarket === listing.supermarket
            );

        });
        if (discount) {
        productCard.classList.add("discounted-card");
        }
        // If a discount exists, display discounted price
        if (discount) {

            productCard.innerHTML = `
            <span class="special-deal-label">SPECIAL DEAL</span>
                <h3>${listing.product_name}</h3>

                <p>
                Supermarket:
                <span class="supermarket-name ${listing.supermarket.toLowerCase().replace(" ", "-")}">
                ${listing.supermarket}
                </span>
                </p>

                <p>Location: ${listing.location}</p>

                <p>
                    <span class="original-price">
                        $${discount.original_price.toFixed(2)}
                    </span>

                    <span class="discounted-price">
                        $${discount.discounted_price.toFixed(2)}
                    </span>
                </p>

                <span class="discount-badge">
                    ${discount.discount_percent}% OFF
                </span>

                <p>Quantity: ${discount.quantity} packs</p>

                <p>Expires: ${discount.expiry_date}</p>
            `;

        } else {

            productCard.innerHTML = `
                <h3>${listing.product_name}</h3>

            <p>
            Supermarket:
            <span class="supermarket-name ${listing.supermarket.toLowerCase().replace(" ", "-")}">
            ${listing.supermarket}
            </span>
            </p>

                <p>Location: ${listing.location}</p>

                <p>Price: $${listing.price.toFixed(2)}</p>
            `;

        }

        productList.appendChild(productCard);

    }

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

    if (selectedLocation === "") {

      let matchingProducts = allProducts.filter(function(product) {

    let matchesName = product[1].toLowerCase().includes(searchTerm);

    let matchesCategory = selectedCategory === "" || product[2] === selectedCategory;

    return matchesName && matchesCategory;

    });
        let sortOption = sortSelect.value;

    if (sortOption === "price-low") {

    matchingProducts.sort(function(a, b) {
        return a[3] - b[3];
    });

    }

    if (sortOption === "price-high") {

    matchingProducts.sort(function(a, b) {
        return b[3] - a[3];
    });

    }
       if (searchTerm === "") {
    displayProducts(matchingProducts);
    searchMessage.textContent = "";
    return;
    }

        if (matchingProducts.length === 0) {

            productList.innerHTML = "";
            searchMessage.textContent = "No such product found in our database.";
            searchMessage.className = "search-error";

        } else {

            displayProducts(matchingProducts);
            searchMessage.textContent = "Found " + matchingProducts.length + " products.";
            searchMessage.className = "search-success";

        }

        return;
    }

    let response = await fetch(
        `http://127.0.0.1:8000/listings/${selectedLocation}`
    );

    let listings = await response.json();

    let discountResponse = await fetch(
        `http://127.0.0.1:8000/discounted-listings/${selectedLocation}`
    );

    let discounts = await discountResponse.json();

    let matchingListings = listings.filter(function(listing) {

    let matchesName = listing.product_name.toLowerCase().includes(searchTerm);

    let matchesCategory = selectedCategory === "" || listing.category === selectedCategory;

    return matchesName && matchesCategory;

});
    let sortOption = sortSelect.value;

if (sortOption === "price-low") {

    matchingListings.sort(function(a, b) {

        return getActualPrice(a, discounts) - getActualPrice(b, discounts);

    });

}

if (sortOption === "price-high") {

    matchingListings.sort(function(a, b) {

        return getActualPrice(b, discounts) - getActualPrice(a, discounts);

    });

}

    if (matchingListings.length === 0) {

        productList.innerHTML = "";
        searchMessage.textContent = "No such product found in this location.";
        searchMessage.className = "search-error";

    } else {

        displayListings(matchingListings, discounts);
        searchMessage.textContent = "Found " + matchingListings.length + " listings.";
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