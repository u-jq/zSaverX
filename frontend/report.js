
const reportForm = document.getElementById("reportForm");
const productName = document.getElementById("productName");
const supermarket = document.getElementById("supermarket");
const branchName = document.getElementById("branchName");
const expiryDate = document.getElementById("expiryDate");
const submitReportBtn = document.getElementById("submitReportBtn");
const reportMessage = document.getElementById("reportMessage");

let allBranches = [];


// =========================
// CHECK CUSTOMER SESSION
// =========================

async function checkCustomerSession() {

    try {

        const response = await fetch(`${API_BASE_URL}/auth/me`, {
            credentials: "include"
        });

        if (!response.ok) {
            window.location.href = "login-role.html";
            return false;
        }

        const data = await response.json();

        if (!data.user || data.user.role !== "customer") {
            window.location.href = "index.html";
            return false;
        }

        return true;

    } catch (error) {

        console.error("Session check error:", error);

        reportMessage.textContent =
            "Unable to verify your login. Please refresh the page.";

        return false;
    }
}


// =========================
// LOAD BRANCH OPTIONS
// =========================

async function loadBranchOptions() {

    try {

        const response = await fetch(
            `${API_BASE_URL}/report-branch-options`
        );

        if (!response.ok) {
            throw new Error("Could not load branch options.");
        }

        const data = await response.json();

        allBranches = data.branches || [];

    } catch (error) {

        console.error("Branch loading error:", error);

        reportMessage.textContent =
            "Unable to load branch options. Please refresh the page.";

        branchName.disabled = true;
    }
}


// =========================
// UPDATE BRANCH DROPDOWN
// =========================

function updateBranchOptions() {

    const selectedSupermarket = supermarket.value;

    branchName.replaceChildren();

    if (!selectedSupermarket) {

        const option = document.createElement("option");
        option.value = "";
        option.textContent = "Select a supermarket first";

        branchName.appendChild(option);
        branchName.disabled = true;

        return;
    }

    const filteredBranches = allBranches.filter(branch =>
        branch.supermarket === selectedSupermarket
    );

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Select a branch";

    branchName.appendChild(defaultOption);

    filteredBranches.forEach(branch => {

        const option = document.createElement("option");

        option.value = branch.branch_name;
        option.textContent = branch.branch_name;

        branchName.appendChild(option);
    });

    branchName.disabled = filteredBranches.length === 0;
}


// =========================
// SUPERMARKET CHANGE EVENT
// =========================

supermarket.addEventListener("change", function () {

    updateBranchOptions();

});


// =========================
// FORM SUBMISSION
// =========================

reportForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    if (!supermarket.value || !branchName.value) {

        reportMessage.textContent =
            "Please select a supermarket and branch.";

        return;
    }

    const csrfToken = sessionStorage.getItem("csrf_token");

    if (!csrfToken) {

        reportMessage.textContent =
            "Your security token is missing. Please log in again.";

        return;
    }

    const reportData = {

        product_name: productName.value.trim(),
        supermarket: supermarket.value,
        branch_name: branchName.value,
        reported_expiry_date: expiryDate.value

    };

    submitReportBtn.disabled = true;
    submitReportBtn.textContent = "Submitting...";

    reportMessage.textContent = "";

    try {

        const response = await fetch(
            `${API_BASE_URL}/expiry-reports`,
            {
                method: "POST",

                credentials: "include",

                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": csrfToken
                },

                body: JSON.stringify(reportData)
            }
        );

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.detail || "Unable to submit expiry report."
            );
        }

        reportMessage.textContent =
            `Report submitted successfully! Report ID: ${data.report.id}`;

        reportForm.reset();

        updateBranchOptions();

    } catch (error) {

        console.error("Report submission error:", error);

        reportMessage.textContent = error.message;

    } finally {

        submitReportBtn.disabled = false;
        submitReportBtn.textContent = "Submit Report";

    }

});


// =========================
// INITIALISE PAGE
// =========================

async function initialiseReportPage() {

    const isCustomer = await checkCustomerSession();

    if (!isCustomer) {
        return;
    }

    await loadBranchOptions();

    updateBranchOptions();

}

initialiseReportPage();
