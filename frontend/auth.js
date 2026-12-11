
const authButtons = document.getElementById("authButtons");

function updateNavigation() {

    const token = localStorage.getItem("access_token");
    const userData = localStorage.getItem("user");

    // If nobody is logged in
    if (!token || !userData) {
        authButtons.innerHTML = `
            <a href="register.html" class="auth-btn">Register</a>
            <a href="login-role.html" class="auth-btn">Login</a>
        `;
        return;
    }

    const user = JSON.parse(userData);

    // Customer navigation
    if (user.role === "customer") {

        authButtons.innerHTML = `
            <a href="submit-report.html" class="auth-btn">
                Submit Product Report
            </a>

            <a href="favorites.html" class="auth-btn">
                My Favourites
            </a>

            <a href="change-password.html" class="auth-btn">
                Change Password
            </a>

            <button id="logoutButton" class="auth-btn">
                Logout
            </button>
        `;

    }

    // Employee navigation
    else if (user.role === "employee") {

        authButtons.innerHTML = `
            <a href="inventory.html" class="auth-btn">
                Update Inventory
            </a>

            <a href="reports.html" class="auth-btn">
                Review Product Reports
            </a>

            <a href="change-password.html" class="auth-btn">
                Change Password
            </a>

            <button id="logoutButton" class="auth-btn">
                Logout
            </button>
        `;

    }

    // Logout button
    const logoutButton = document.getElementById("logoutButton");

    if (logoutButton) {
        logoutButton.addEventListener("click", function() {

            localStorage.removeItem("access_token");
            localStorage.removeItem("user");

            window.location.href = "index.html";

        });
    }
}

updateNavigation();
