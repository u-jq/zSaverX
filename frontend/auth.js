
const authButtons = document.getElementById("authButtons");

// Check the actual backend session using the HttpOnly cookie
async function updateNavigation() {

    authButtons.replaceChildren();

    try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
            method: "GET",
            credentials: "include"
        });

        // No valid login session
        if (!response.ok) {
            handleExpiredSession(response);

            addLink("Register", "register.html");
            addLink("Login", "login-role.html");
            return;
        }

        const data = await response.json();
        const user = data.user;

        if (!user) {
            clearStoredSession();
            addLink("Register", "register.html");
            addLink("Login", "login-role.html");
            return;
        }

        // Keep user information temporarily for existing frontend features
        localStorage.setItem("user", JSON.stringify(user));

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
        }

        else {
            clearStoredSession();
            addLink("Register", "register.html");
            addLink("Login", "login-role.html");
            return;
        }

        // Logout button
        const logoutButton = document.createElement("button");

        logoutButton.textContent = "Logout";
        logoutButton.className = "auth-btn";

        logoutButton.addEventListener("click", async function() {

            try {
                const csrfToken = sessionStorage.getItem("csrf_token");

                if (!csrfToken) {
                    clearStoredSession();
                    alert("Your session has expired. Please log in again.");
                    window.location.href = "login-role.html";
                    return;
                }

                const logoutResponse = await fetch(`${API_BASE_URL}/auth/logout`, {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "X-CSRF-Token": csrfToken
                    }
                });

                if (!logoutResponse.ok) {
                    if (handleExpiredSession(logoutResponse)) {
                        window.location.href = "login-role.html";
                        return;
                    }

                    alert("Unable to log out. Please try again.");
                    return;
                }

                clearStoredSession();
                window.location.href = "index.html";

            } catch (error) {
                console.error("Logout error:", error);
                alert("Unable to contact the server. Please try again.");
            }

        });

        authButtons.appendChild(logoutButton);

    } catch (error) {
        console.error("Session check failed:", error);

        addLink("Register", "register.html");
        addLink("Login", "login-role.html");
    }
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
