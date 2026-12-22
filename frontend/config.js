
// Shared API configuration
const API_BASE_URL =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
        ? "http://127.0.0.1:8000"
        : "";

// Clear outdated frontend login information
function clearStoredSession() {
    localStorage.removeItem("user");
    sessionStorage.removeItem("csrf_token");
}

// Detect an expired or invalid login session
function handleExpiredSession(response) {
    if (response.status === 401) {
        clearStoredSession();
        return true;
    }

    return false;
}
