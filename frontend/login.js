
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const loginTitle = document.getElementById("loginTitle");

// Get the selected role from the URL
const params = new URLSearchParams(window.location.search);
const selectedRole = params.get("role");

// Make sure the selected role is valid
if (selectedRole !== "customer" && selectedRole !== "employee") {
    window.location.href = "login-role.html";
}

// Update the page title
loginTitle.textContent =
    selectedRole === "employee"
        ? "Employee Login"
        : "Customer Login";


loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginMessage.textContent = "Logging in...";

    try {

        const response = await fetch(`${API_BASE_URL}/auth/login`, {

            method: "POST",

            credentials: "include",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                email: email,
                password: password
            })

        });

        let result = {};

        try {
            result = await response.json();
        } catch (error) {
            throw new Error("The server returned an invalid response.");
        }

        if (!response.ok) {
            throw new Error(
                typeof result.detail === "string"
                    ? result.detail
                    : "Unable to log in."
            );
        }

        // Make sure the backend returned a CSRF token
        if (!result.csrf_token) {
            throw new Error("The server did not return a CSRF token.");
        }

        // Check the actual role returned by the backend
        if (!result.user || result.user.role !== selectedRole) {

            // Remove the cookie created by the unsuccessful role selection
            try {

                await fetch(`${API_BASE_URL}/auth/logout`, {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "X-CSRF-Token": result.csrf_token
                    }
                });

            } catch (logoutError) {

                console.error("Unable to clear mismatched login:", logoutError);

            }

            sessionStorage.removeItem("csrf_token");
            localStorage.removeItem("user");

            throw new Error(
                "This account does not match the selected account type."
            );
        }

        // Save the CSRF token for protected requests
        sessionStorage.setItem("csrf_token", result.csrf_token);

        // Keep user information temporarily for frontend navigation
        localStorage.setItem(
            "user",
            JSON.stringify(result.user)
        );

        loginMessage.textContent = "Login successful!";

        // Return to homepage
        window.location.href = "index.html";

    } catch (error) {

        loginMessage.textContent = error.message;

    }

});
