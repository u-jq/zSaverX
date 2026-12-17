
const favoritesList = document.getElementById("favoritesList");
const favoritesMessage = document.getElementById("favoritesMessage");

// Check the actual customer session
async function checkCustomerLogin() {

    try {

        const response = await fetch(`${API_BASE_URL}/auth/me`, {
            credentials: "include"
        });

        if (!response.ok) {

            handleExpiredSession(response);

            window.location.href = "login-role.html";
            return;
        }

        const result = await response.json();
        const user = result.user;

        if (!user || user.role !== "customer") {
            clearStoredSession();
            window.location.href = "index.html";
            return;
        }

        loadFavorites();

    } catch (error) {

        console.error("Session check failed:", error);
        favoritesList.textContent =
            "Unable to verify your login. Please try again.";

    }
}

checkCustomerLogin();


// Load customer's favourites
async function loadFavorites() {

    favoritesList.textContent = "Loading your favourites...";
    favoritesMessage.textContent = "";

    try {

        const response = await fetch(`${API_BASE_URL}/favorites`, {
            credentials: "include"
        });

        if (handleExpiredSession(response)) {
            window.location.href = "login-role.html";
            return;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Unable to load favourites.");
        }

        if (!Array.isArray(result)) {
            throw new Error("Invalid favourites data received.");
        }

        displayFavorites(result);

    } catch (error) {

        favoritesList.textContent = error.message;

    }
}


// Display favourites
function displayFavorites(favorites) {

    favoritesList.replaceChildren();

    if (favorites.length === 0) {
        favoritesList.textContent =
            "You haven't saved any favourites yet.";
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

        const csrfToken = sessionStorage.getItem("csrf_token");

        if (!csrfToken) {
            clearStoredSession();
            window.location.href = "login-role.html";
            return;
        }

        const response = await fetch(
            `${API_BASE_URL}/favorites/${encodeURIComponent(productId)}`,
            {
                method: "DELETE",
                credentials: "include",
                headers: {
                    "X-CSRF-Token": csrfToken
                }
            }
        );

        if (handleExpiredSession(response)) {
            window.location.href = "login-role.html";
            return;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Unable to remove favourite.");
        }

        favoritesMessage.textContent = result.message;

        await loadFavorites();

    } catch (error) {

        favoritesMessage.textContent = error.message;

    }

}
