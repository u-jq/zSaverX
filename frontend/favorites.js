
const API_URL = "http://127.0.0.1:8000";

const favoritesList = document.getElementById("favoritesList");
const favoritesMessage = document.getElementById("favoritesMessage");

const token = localStorage.getItem("access_token");
const userData = localStorage.getItem("user");

// Check customer login
if (!token || !userData) {
    window.location.href = "login-role.html";
} else {
    const user = JSON.parse(userData);

    if (user.role !== "customer") {
        window.location.href = "index.html";
    } else {
        loadFavorites();
    }
}


// Load customer's favourites
async function loadFavorites() {

    favoritesList.textContent = "Loading your favourites...";
    favoritesMessage.textContent = "";

    try {

        const response = await fetch(`${API_URL}/favorites`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Unable to load favourites.");
        }

        displayFavorites(result);

    } catch (error) {

        favoritesList.textContent = error.message;

    }
}


// Display favourites
function displayFavorites(favorites) {

    favoritesList.innerHTML = "";

    if (favorites.length === 0) {
        favoritesList.textContent = "You haven't saved any favourites yet.";
        return;
    }

    favorites.forEach(function(product) {

        const card = document.createElement("div");
        card.classList.add("favorite-item");

        const name = document.createElement("h3");
        name.textContent = product.name;

        const category = document.createElement("p");
        category.textContent = `Category: ${product.category}`;

        const price = document.createElement("p");
        price.textContent = `Price: $${Number(product.price).toFixed(2)}`;

        const removeButton = document.createElement("button");
        removeButton.textContent = "Remove Favourite";

        removeButton.addEventListener("click", function() {
            removeFavorite(product.product_id);
        });

        card.appendChild(name);
        card.appendChild(category);
        card.appendChild(price);
        card.appendChild(removeButton);

        favoritesList.appendChild(card);

    });

}


// Remove a favourite
async function removeFavorite(productId) {

    favoritesMessage.textContent = "Removing favourite...";

    try {

        const response = await fetch(
            `${API_URL}/favorites/${productId}`,
            {
                method: "DELETE",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Unable to remove favourite.");
        }

        favoritesMessage.textContent = result.message;

        loadFavorites();

    } catch (error) {

        favoritesMessage.textContent = error.message;

    }

}
