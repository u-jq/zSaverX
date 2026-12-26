
const auditLogsContainer = document.getElementById("auditLogsContainer");

async function loadAuditLogs() {

    try {

        // Verify the actual employee session
        const authResponse = await fetch(`${API_BASE_URL}/auth/me`, {
            credentials: "include"
        });

        if (!authResponse.ok) {
            window.location.href = "login-role.html";
            return;
        }

        const authResult = await authResponse.json();
        const user = authResult.user;

        if (!user || user.role !== "employee") {
            window.location.href = "login-role.html";
            return;
        }

        // Load audit logs using the HttpOnly cookie
        const response = await fetch(`${API_BASE_URL}/employee/audit-logs`, {
            credentials: "include"
        });

        if (response.status === 401) {
            alert("Your session has expired. Please log in again.");
            window.location.href = "login-role.html";
            return;
        }

        if (response.status === 403) {
            alert("You do not have permission to view these audit logs.");
            window.location.href = "index.html";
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

        // Quantity change
        const quantityChange =
            log.old_quantity !== null && log.old_quantity !== undefined &&
            log.new_quantity !== null && log.new_quantity !== undefined
                ? `${log.old_quantity} \u2192 ${log.new_quantity}`
                : "Not applicable";

        // Discount change
        const discountChange =
            log.old_discount_percent !== null &&
            log.old_discount_percent !== undefined &&
            log.new_discount_percent !== null &&
            log.new_discount_percent !== undefined
                ? Number(log.old_discount_percent) ===
                  Number(log.new_discount_percent)
                    ? `No change (${log.old_discount_percent}%)`
                    : `${log.old_discount_percent}% \u2192 ${log.new_discount_percent}%`
                : "Not recorded";

        // Format expiry dates
        const formatDate = (dateString) => {
            if (!dateString) return "N/A";

            const date = new Date(dateString + "T00:00:00");

            if (Number.isNaN(date.getTime())) return "N/A";

            return date.toLocaleDateString("en-GB");
        };

        const expiryChange =
            `${formatDate(log.old_expiry_date)} \u2192 ${formatDate(log.new_expiry_date)}`;

        // Format audit log timestamp using Singapore time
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

        // Product information
        const product = document.createElement("p");
        product.textContent = `Product: ${log.product_name ?? "N/A"}`;

        const supermarket = document.createElement("p");
        supermarket.textContent = `Supermarket: ${log.supermarket ?? "N/A"}`;

        const branch = document.createElement("p");
        branch.textContent = `Branch: ${log.branch_name ?? "N/A"}`;

        const employee = document.createElement("p");
        employee.textContent = `Employee: ${log.username ?? "N/A"}`;

        // Inventory changes
        const changes = document.createElement("div");
        changes.className = "audit-log-changes";

        const quantity = document.createElement("p");
        quantity.textContent = `Quantity: ${quantityChange}`;

        const expiry = document.createElement("p");
        expiry.textContent = `Expiry Date: ${expiryChange}`;

        const discount = document.createElement("p");
        discount.textContent = `Discount: ${discountChange}`;

        changes.appendChild(quantity);
        changes.appendChild(expiry);
        changes.appendChild(discount);

        // Timestamp
        const date = document.createElement("p");
        date.className = "audit-log-date";
        date.textContent = formattedDate;

        // Assemble audit log card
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
