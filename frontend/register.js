
const API_URL = "http://127.0.0.1:8000";

const registerForm = document.getElementById("registerForm");
const registerMessage = document.getElementById("registerMessage");

registerForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const username = document.getElementById("username").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    // Username validation
    if (username.length < 3 || username.length > 100) {
        registerMessage.textContent =
            "Username must be between 3 and 100 characters.";
        return;
    }

    // Email validation
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
        registerMessage.textContent =
            "Please enter a valid email address.";
        return;
    }

    // Password validation
    if (password.length < 8) {
        registerMessage.textContent =
            "Password must be at least 8 characters long.";
        return;
    }

    // Confirm password validation
    if (password !== confirmPassword) {
        registerMessage.textContent =
            "Passwords do not match.";
        return;
    }

    registerMessage.textContent = "Creating your account...";

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username: username,
                email: email,
                password: password
            })
        });

        const result = await response.json();

        if (!response.ok) {
            let errorMessage = "Registration failed.";

            if (typeof result.detail === "string") {
                errorMessage = result.detail;
            } else if (Array.isArray(result.detail)) {
                errorMessage = result.detail
                    .map(error => error.msg)
                    .join(" ");
            }

            throw new Error(errorMessage);
        }

        registerMessage.textContent =
            "Account created successfully! You can now log in.";

        registerForm.reset();

    } catch (error) {
        registerMessage.textContent = error.message;
    }
});
