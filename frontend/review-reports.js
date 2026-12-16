
const reportsList = document.getElementById("employeeReportsList");
const reportsMessage = document.getElementById("reportsMessage");

async function loadEmployeeReports() {

    // Check the actual backend login session
    try {

        const sessionResponse = await fetch(`${API_BASE_URL}/auth/me`, {
            credentials: "include"
        });

        if (!sessionResponse.ok) {
            window.location.href = "login-role.html";
            return;
        }

        const sessionData = await sessionResponse.json();
        const user = sessionData.user;

        if (!user || user.role !== "employee") {
            reportsList.textContent = "Employees only.";
            return;
        }

    } catch (error) {

        console.error("Employee session check failed:", error);

        reportsList.textContent =
            "Unable to verify your login. Please refresh the page.";

        reportsList.style.color = "#B42318";
        return;

    }


    // Load employee expiry reports using the HttpOnly cookie
    try {

        const response = await fetch(
            `${API_BASE_URL}/employee/expiry-reports`,
            {
                credentials: "include"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Unable to load reports.");
        }

        displayReports(result.reports);

    } catch (error) {

        reportsList.textContent = error.message;
        reportsList.style.color = "#B42318";

    }
}


function displayReports(reports) {

    reportsList.replaceChildren();

    if (!Array.isArray(reports) || reports.length === 0) {

        reportsList.textContent = "No pending reports for your branch.";
        return;

    }

    reports.forEach(report => {

        const card = document.createElement("div");
        card.classList.add("employee-report-card");

        const title = document.createElement("h3");
        title.textContent = report.product_name;

        const supermarket = document.createElement("p");
        supermarket.textContent = `Supermarket: ${report.supermarket}`;

        const branch = document.createElement("p");
        branch.textContent = `Branch: ${report.branch_name}`;

        const reportedExpiry = document.createElement("p");
        reportedExpiry.textContent =
            `Customer-reported expiry: ${formatDate(report.reported_expiry_date)}`;

        const match = document.createElement("p");
        match.textContent = `Matching status: ${report.match_status}`;

        card.appendChild(title);
        card.appendChild(supermarket);
        card.appendChild(branch);
        card.appendChild(reportedExpiry);
        card.appendChild(match);

        const batchSelect = document.createElement("select");
        batchSelect.classList.add("batch-select");

        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "Select an inventory batch";
        batchSelect.appendChild(placeholder);

        const availableBatches = report.available_batches || [];

        availableBatches.forEach(batch => {

            const option = document.createElement("option");

            option.value = batch.batch_id;

            option.textContent =
                `Batch ${batch.batch_id} | Current expiry: ${formatDate(batch.current_expiry_date)} | Quantity: ${batch.quantity}`;

            if (report.inventory_batch_id === batch.batch_id) {
                option.selected = true;
            }

            batchSelect.appendChild(option);

        });

        if (availableBatches.length > 0) {

            const batchLabel = document.createElement("p");
            batchLabel.textContent = "Available inventory batches:";

            card.appendChild(batchLabel);
            card.appendChild(batchSelect);

        } else {

            const noBatch = document.createElement("p");
            noBatch.textContent =
                "No matching inventory batches found. This report needs further investigation.";

            card.appendChild(noBatch);

        }

        const reasonInput = document.createElement("textarea");
        reasonInput.placeholder = "Enter a reason if rejecting this report...";
        reasonInput.classList.add("rejection-input");

        card.appendChild(reasonInput);

        const buttonContainer = document.createElement("div");
        buttonContainer.classList.add("review-buttons");

        const approveButton = document.createElement("button");
        approveButton.textContent = "Approve";
        approveButton.classList.add("approve-btn");

        const rejectButton = document.createElement("button");
        rejectButton.textContent = "Reject";
        rejectButton.classList.add("reject-btn");

        if (availableBatches.length === 0) {
            approveButton.disabled = true;
        }

        approveButton.addEventListener("click", () => {

            reviewReport(
                report.id,
                "approve",
                batchSelect.value,
                ""
            );

        });

        rejectButton.addEventListener("click", () => {

            reviewReport(
                report.id,
                "reject",
                null,
                reasonInput.value.trim()
            );

        });

        buttonContainer.appendChild(approveButton);
        buttonContainer.appendChild(rejectButton);

        card.appendChild(buttonContainer);

        reportsList.appendChild(card);

    });
}


async function reviewReport(reportId, action, selectedBatchId, reviewNotes) {

    if (action === "approve" && !selectedBatchId) {

        reportsMessage.textContent = "Please select an inventory batch.";
        reportsMessage.style.color = "#B42318";
        return;

    }

    if (action === "reject" && !reviewNotes) {

        reportsMessage.textContent = "Please provide a rejection reason.";
        reportsMessage.style.color = "#B42318";
        return;

    }

    // Get CSRF token
    const csrfToken = sessionStorage.getItem("csrf_token");

    if (!csrfToken) {

        reportsMessage.textContent =
            "Your security token is missing. Please log in again.";

        reportsMessage.style.color = "#B42318";
        return;

    }

    try {

        const response = await fetch(
            `${API_BASE_URL}/employee/expiry-reports/${reportId}/review`,
            {
                method: "POST",

                credentials: "include",

                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": csrfToken
                },

                body: JSON.stringify({
                    action: action,
                    selected_batch_id: selectedBatchId
                        ? Number(selectedBatchId)
                        : null,
                    review_notes: reviewNotes || null
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Unable to review report.");
        }

        reportsMessage.textContent =
            `Report #${reportId} successfully ${action}d!`;

        reportsMessage.style.color = "#426F98";

        await loadEmployeeReports();

    } catch (error) {

        reportsMessage.textContent = error.message;
        reportsMessage.style.color = "#B42318";

    }
}


function formatDate(dateString) {

    if (!dateString) return "Not available";

    return new Date(dateString + "T00:00:00")
        .toLocaleDateString("en-GB");

}


loadEmployeeReports();
