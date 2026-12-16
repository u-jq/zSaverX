
const reportsList = document.getElementById("reportsList");
const reportsMessage = document.getElementById("reportsMessage");

async function loadMyReports() {

    // Check the actual backend session
    try {

        const authResponse = await fetch(`${API_BASE_URL}/auth/me`, {
            credentials: "include"
        });

        if (!authResponse.ok) {
            window.location.href = "login-role.html";
            return;
        }

        const authResult = await authResponse.json();
        const user = authResult.user;

        // Check customer role
        if (!user || user.role !== "customer") {
            reportsList.textContent = "This page is for customers only.";
            return;
        }

        const response = await fetch(
            `${API_BASE_URL}/expiry-reports/my-reports`,
            {
                credentials: "include"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.detail || "Unable to load your reports."
            );
        }

        const reports = Array.isArray(result)
            ? result
            : result.reports;

        if (!Array.isArray(reports)) {
            throw new Error("Unexpected response from the server.");
        }

        displayReports(reports);

    } catch (error) {

        reportsList.textContent = error.message;
        reportsList.style.color = "#B42318";

    }
}


function displayReports(reports) {

    reportsList.replaceChildren();

    if (reports.length === 0) {

        reportsList.textContent = "You haven't submitted any reports yet.";
        return;

    }

    reports.forEach(report => {

        const reportCard = document.createElement("div");
        reportCard.classList.add("report-card");

        const status = (report.status || "pending").toLowerCase();

        const statusBadge = document.createElement("span");
        statusBadge.classList.add("report-status", status);
        statusBadge.textContent =
            status.charAt(0).toUpperCase() + status.slice(1);

        const productName = document.createElement("h3");
        productName.textContent = report.product_name;

        const supermarket = document.createElement("p");
        supermarket.textContent = `Supermarket: ${report.supermarket}`;

        const branch = document.createElement("p");
        branch.textContent = `Branch: ${report.branch_name}`;

        const expiry = document.createElement("p");
        expiry.textContent =
            `Reported expiry date: ${formatDate(report.reported_expiry_date)}`;

        const submitted = document.createElement("p");
        submitted.textContent =
            `Submitted: ${formatDateTime(report.created_at)}`;

        const matchStatus = document.createElement("p");
        matchStatus.textContent =
            `Matching status: ${report.match_status || "Pending review"}`;

        reportCard.appendChild(statusBadge);
        reportCard.appendChild(productName);
        reportCard.appendChild(supermarket);
        reportCard.appendChild(branch);
        reportCard.appendChild(expiry);
        reportCard.appendChild(submitted);
        reportCard.appendChild(matchStatus);

        // Show employee's rejection reason
        if (status === "rejected" && report.review_notes) {

            const rejectionReason = document.createElement("p");
            rejectionReason.classList.add("rejection-reason");
            rejectionReason.textContent =
                `Reason: ${report.review_notes}`;

            reportCard.appendChild(rejectionReason);

        }

        reportsList.appendChild(reportCard);

    });

}


function formatDate(dateString) {

    if (!dateString) return "Not available";

    return new Date(dateString + "T00:00:00")
        .toLocaleDateString("en-GB");

}


function formatDateTime(dateString) {

    if (!dateString) return "Not available";

    return new Date(dateString).toLocaleString("en-GB", {
        timeZone: "Asia/Singapore",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    });

}


// Load reports when the page opens
loadMyReports();
