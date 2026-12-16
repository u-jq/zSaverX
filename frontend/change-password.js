
const form = document.getElementById("changePasswordForm");
const message = document.getElementById("passwordMessage");

form.addEventListener("submit", async function(event) {

    event.preventDefault();

    const currentPassword =
        document.getElementById("currentPassword").value;

    const newPassword =
        document.getElementById("newPassword").value;

    const confirmPassword =
        document.getElementById("confirmPassword").value;

    if (newPassword !== confirmPassword) {
        message.textContent = "New passwords do not match.";
        return;
    }

    if (newPassword.length < 8) {
        message.textContent = "Password must be at least 8 characters.";
        return;
    }

    // Get CSRF token
    const csrfToken = sessionStorage.getItem("csrf_token");

    if (!csrfToken) {
        message.textContent =
            "Your security token is missing. Please log in again.";
        return;
    }

    try {

        const response = await fetch(
            `${API_BASE_URL}/auth/change-password`,
            {
                method: "PUT",

                credentials: "include",

                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": csrfToken
                },

                body: JSON.stringify({
                    current_password: currentPassword,
                    new_password: newPassword,
                    confirm_password: confirmPassword
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Password update failed.");
        }

        message.textContent = result.message;

        form.reset();

    } catch (error) {

        message.textContent = error.message;

    }

});
