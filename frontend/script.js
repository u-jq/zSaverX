let searchBox = document.getElementById("productSearch");

let searchButton = document.getElementById("searchButton");

let searchMessage = document.getElementById("searchMessage");

let productList = document.getElementById("productList");

let locationSelect = document.getElementById("locationSelect"); 

console.log("JavaScript is connected!");

locationSelect.addEventListener("change", function() {

    console.log(locationSelect.value);

});


// Store all products retrieved from PostgreSQL
let allProducts = [];


// Display products on the website
function displayProducts(products) {

    productList.innerHTML = "";

    for (let product of products) {

        let productCard = document.createElement("div");

        productCard.classList.add("product-card");

        productCard.innerHTML = `
            <h3>${product[1]}</h3>
            <p>Category: ${product[2]}</p>
            <p>Price: $${product[3].toFixed(2)}</p>
        `;

        productList.appendChild(productCard);

    }

}


// Retrieve products from FastAPI
async function getProducts() {

    let response = await fetch("http://127.0.0.1:8000/products?limit=100");

    allProducts = await response.json();

    displayProducts(allProducts);

}


// Search for products
function performSearch() {

    let searchTerm = searchBox.value.toLowerCase().trim();
    if (searchTerm === "") {

    displayProducts(allProducts);

    searchMessage.textContent = "";

    return;

}

    let matchingProducts = allProducts.filter(function(product) {

        return product[1].toLowerCase().includes(searchTerm);

    });

    if (matchingProducts.length === 0) {

        productList.innerHTML = "";

        searchMessage.textContent = "No such product found in our database.";

        searchMessage.className = "search-error";

    } else {

        displayProducts(matchingProducts);

        searchMessage.textContent = "Found " + matchingProducts.length + " products.";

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