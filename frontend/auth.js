
const authButtons = document.getElementById("authButtons");

function updateNavigation() {

    const token = localStorage.getItem("access_token");
    const userData = localStorage.getItem("user");

    authButtons.replaceChildren();

    // If nobody is logged in
    if (!token || !userData) {
        addLink("Register", "register.html");
        addLink("Login", "login-role.html");
        return;
    }

    let user;

    try {
        user = JSON.parse(userData);
    } catch (error) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");

        window.location.href = "index.html";
        return;
    }

    // Customer navigation
    if (user.role === "customer") {

        addLink("Submit Product Report", "report.html");
        addLink("My Favourites", "favorites.html");
        addLink("Change Password", "change-password.html");

    }

    // Employee navigation
    else if (user.role === "employee") {

        addLink("Update Inventory", "inventory.html");
        addLink("Review Product Reports", "review-reports.html");
        addLink("Change Password", "change-password.html");

    } else {

        localStorage.removeItem("access_token");
        localStorage.removeItem("user");

        window.location.href = "index.html";
        return;
    }

    // Logout button
    const logoutButton = document.createElement("button");

    logoutButton.textContent = "Logout";
    logoutButton.className = "auth-btn";

    logoutButton.addEventListener("click", function() {

        localStorage.removeItem("access_token");
        localStorage.removeItem("user");

        window.location.href = "index.html";

    });

    authButtons.appendChild(logoutButton);
}

// Safely create navigation links
function addLink(text, href) {

    const link = document.createElement("a");

    link.textContent = text;
    link.href = href;
    link.className = "auth-btn";

    authButtons.appendChild(link);
}

updateNavigation();
