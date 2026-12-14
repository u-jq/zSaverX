
const API_BASE_URL = "http://127.0.0.1:8000";

const auditLogsContainer = document.getElementById("auditLogsContainer");

async function loadAuditLogs() {

    const token = localStorage.getItem("access_token");
    const user = JSON.parse(localStorage.getItem("user"));

    // Check employee login
    if (!token || !user || user.role !== "employee") {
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

        auditLogsContainer.innerHTML = `
            <p>Unable to load audit logs. Please try again.</p>
        `;
    }
}


function displayAuditLogs(logs) {

    auditLogsContainer.innerHTML = "";

    if (!logs || logs.length === 0) {
        auditLogsContainer.innerHTML = `
            <p>No audit logs found for this branch.</p>
        `;
        return;
    }

    logs.forEach(log => {

        const card = document.createElement("div");
        card.className = "audit-log-card";

        const actionLabel = log.action === "INVENTORY_UPDATED"
            ? "Inventory Updated"
            : log.action === "EXPIRY_REPORT_APPROVED"
                ? "Expiry Report Approved"
                : log.action;

        const quantityChange =
            log.old_quantity !== null && log.new_quantity !== null
                ? `${log.old_quantity} → ${log.new_quantity}`
                : "Not applicable";

        const formatDate = (dateString) => {
            if (!dateString) return "N/A";

            return new Date(dateString + "T00:00:00")
                .toLocaleDateString("en-GB");
    };

        const expiryChange =
        `${formatDate(log.old_expiry_date)} → ${formatDate(log.new_expiry_date)}`;
        const formattedDate = new Date(log.created_at).toLocaleString("en-GB", {
            timeZone: "Asia/Singapore",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false
        });
        card.innerHTML = `
            <div class="audit-log-header">
                <h3>${actionLabel}</h3>
                <span>Batch #${log.batch_id}</span>
            </div>

            <p><strong>Product:</strong> ${log.product_name}</p>
            <p><strong>Supermarket:</strong> ${log.supermarket}</p>
            <p><strong>Branch:</strong> ${log.branch_name}</p>
            <p><strong>Employee:</strong> ${log.username}</p>

            <div class="audit-log-changes">
                <p><strong>Quantity:</strong> ${quantityChange}</p>
                <p><strong>Expiry Date:</strong> ${expiryChange}</p>
            </div>

            <p class="audit-log-date">
                ${formattedDate}
            </p>
        `;

        auditLogsContainer.appendChild(card);

    });
}


loadAuditLogs();
