
const reportForm = document.getElementById("reportForm");
const reportMessage = document.getElementById("reportMessage");
const submitReportBtn = document.getElementById("submitReportBtn");

reportForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const token = localStorage.getItem("access_token");

    if (!token) {
        reportMessage.textContent = "Please log in before submitting a report.";
        reportMessage.style.color = "red";
        return;
    }

    const reportData = {
        product_name: document.getElementById("productName").value.trim(),
        supermarket: document.getElementById("supermarket").value.trim(),
        branch_name: document.getElementById("branchName").value.trim(),
        reported_expiry_date: document.getElementById("expiryDate").value
    };

    submitReportBtn.disabled = true;
    submitReportBtn.textContent = "Submitting...";

    try {
        const response = await fetch("http://127.0.0.1:8000/expiry-reports", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify(reportData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Unable to submit report.");
        }

        reportMessage.textContent =
            `Report submitted successfully! Report ID: ${result.report.id}`;

        reportMessage.style.color = "green";

        reportForm.reset();

    } catch (error) {
        reportMessage.textContent = error.message;
        reportMessage.style.color = "red";

    } finally {
        submitReportBtn.disabled = false;
        submitReportBtn.textContent = "Submit Report";
    }
});
