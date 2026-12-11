
const API_URL = "http://127.0.0.1:8000";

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

        const response = await fetch(`${API_URL}/auth/login`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                email: email,
                password: password
            })

        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Login failed.");
        }

        // Check the actual role returned by the backend
        if (result.user.role !== selectedRole) {
            throw new Error(
                "This account does not match the selected account type."
            );
        }

        // Save login session
        localStorage.setItem("access_token", result.access_token);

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
