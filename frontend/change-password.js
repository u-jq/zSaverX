
const API_URL = "http://127.0.0.1:8000";

const form = document.getElementById("changePasswordForm");
const message = document.getElementById("passwordMessage");

form.addEventListener("submit", async function(event) {

    event.preventDefault();

    const token = localStorage.getItem("access_token");

    if (!token) {
        message.textContent = "Please log in first.";
        return;
    }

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
    try {

        const response = await fetch(
            `${API_URL}/auth/change-password`,
            {
                method: "PUT",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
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
