
const API_BASE_URL = "http://127.0.0.1:8000";

const auditLogsContainer = document.getElementById("auditLogsContainer");

async function loadAuditLogs() {

    const token = localStorage.getItem("access_token");
    const userData = localStorage.getItem("user");

    if (!token || !userData) {
        window.location.href = "login-role.html";
        return;
    }

    let user;

    try {
        user = JSON.parse(userData);
    } catch (error) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");
        window.location.href = "login-role.html";
        return;
    }

    // Check employee login
    if (!user || user.role !== "employee") {
        window.location.href = "login-role.html";
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/employee/audit-logs`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (response.status === 401 || response.status === 403) {
            alert("Your session has expired. Please log in again.");
            localStorage.removeItem("access_token");
            localStorage.removeItem("user");
            window.location.href = "login-role.html";
            return;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Failed to load audit logs.");
        }

        displayAuditLogs(result.audit_logs);

    } catch (error) {
        console.error("Error loading audit logs:", error);
        auditLogsContainer.textContent =
            "Unable to load audit logs. Please try again.";
    }
}


function displayAuditLogs(logs) {

    auditLogsContainer.replaceChildren();

    if (!Array.isArray(logs) || logs.length === 0) {
        auditLogsContainer.textContent =
            "No audit logs found for this branch.";
        return;
    }

    logs.forEach(log => {

        const card = document.createElement("div");
        card.className = "audit-log-card";

        const actionLabel = log.action === "INVENTORY_UPDATED"
            ? "Inventory Updated"
            : log.action === "EXPIRY_REPORT_APPROVED"
                ? "Expiry Report Approved"
                : log.action || "Unknown Action";

        const quantityChange =
            log.old_quantity !== null && log.old_quantity !== undefined &&
            log.new_quantity !== null && log.new_quantity !== undefined
                ? `${log.old_quantity} → ${log.new_quantity}`
                : "Not applicable";

        const formatDate = (dateString) => {
            if (!dateString) return "N/A";

            const date = new Date(dateString + "T00:00:00");

            if (Number.isNaN(date.getTime())) return "N/A";

            return date.toLocaleDateString("en-GB");
        };

        const expiryChange =
            `${formatDate(log.old_expiry_date)} → ${formatDate(log.new_expiry_date)}`;

        const createdDate = new Date(log.created_at);

        const formattedDate = Number.isNaN(createdDate.getTime())
            ? "N/A"
            : createdDate.toLocaleString("en-GB", {
                timeZone: "Asia/Singapore",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false
            });

        // Header
        const header = document.createElement("div");
        header.className = "audit-log-header";

        const heading = document.createElement("h3");
        heading.textContent = actionLabel;

        const batch = document.createElement("span");
        batch.textContent = `Batch #${log.batch_id ?? "N/A"}`;

        header.appendChild(heading);
        header.appendChild(batch);

        // Audit log details
        const product = document.createElement("p");
        product.textContent = `Product: ${log.product_name ?? "N/A"}`;

        const supermarket = document.createElement("p");
        supermarket.textContent = `Supermarket: ${log.supermarket ?? "N/A"}`;

        const branch = document.createElement("p");
        branch.textContent = `Branch: ${log.branch_name ?? "N/A"}`;

        const employee = document.createElement("p");
        employee.textContent = `Employee: ${log.username ?? "N/A"}`;

        // Changes
        const changes = document.createElement("div");
        changes.className = "audit-log-changes";

        const quantity = document.createElement("p");
        quantity.textContent = `Quantity: ${quantityChange}`;

        const expiry = document.createElement("p");
        expiry.textContent = `Expiry Date: ${expiryChange}`;

        changes.appendChild(quantity);
        changes.appendChild(expiry);

        // Timestamp
        const date = document.createElement("p");
        date.className = "audit-log-date";
        date.textContent = formattedDate;

        // Assemble card
        card.appendChild(header);
        card.appendChild(product);
        card.appendChild(supermarket);
        card.appendChild(branch);
        card.appendChild(employee);
        card.appendChild(changes);
        card.appendChild(date);

        auditLogsContainer.appendChild(card);

    });
}

loadAuditLogs();
