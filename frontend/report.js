
const REPORT_API_URL = "http://127.0.0.1:8000";

const reportForm = document.getElementById("reportForm");
const productName = document.getElementById("productName");
const supermarket = document.getElementById("supermarket");
const branchName = document.getElementById("branchName");
const expiryDate = document.getElementById("expiryDate");
const submitReportBtn = document.getElementById("submitReportBtn");
const reportMessage = document.getElementById("reportMessage");

let allBranches = [];


// =========================
// LOAD BRANCH OPTIONS
// =========================

async function loadBranchOptions() {

    try {

        const response = await fetch(
            `${REPORT_API_URL}/report-branch-options`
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

    // Clear existing options
    branchName.innerHTML = "";

    // No supermarket selected
    if (!selectedSupermarket) {

        const option = document.createElement("option");
        option.value = "";
        option.textContent = "Select a supermarket first";

        branchName.appendChild(option);
        branchName.disabled = true;

        return;
    }

    // Find branches belonging to selected supermarket
    const filteredBranches = allBranches.filter(branch =>
        branch.supermarket === selectedSupermarket
    );

    // Add default option
    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Select a branch";

    branchName.appendChild(defaultOption);

    // Add matching branches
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

    const token = localStorage.getItem("access_token");

    if (!token) {

        reportMessage.textContent =
            "Please log in before submitting an expiry report.";

        return;
    }

    if (!supermarket.value || !branchName.value) {

        reportMessage.textContent =
            "Please select a supermarket and branch.";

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
            `${REPORT_API_URL}/expiry-reports`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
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

        // Reset form
        reportForm.reset();

        // Reset branch dropdown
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

    await loadBranchOptions();

    updateBranchOptions();

}

initialiseReportPage();
