
const inventoryList = document.getElementById("inventoryList");
const inventoryMessage = document.getElementById("inventoryMessage");
const inventoryBranch = document.getElementById("inventoryBranch");
const inventorySearch = document.getElementById("inventorySearch");
const expiryFilter = document.getElementById("expiryFilter");
const stockFilter = document.getElementById("stockFilter");

let allInventory = [];

async function checkEmployeeLogin() {

    try {

        const response = await fetch(`${API_BASE_URL}/auth/me`, {
            credentials: "include"
        });

        if (!response.ok) {
            handleExpiredSession(response);
            window.location.href = "login-role.html";
            return false;
        }

        const result = await response.json();
        const currentUser = result.user;

        if (!currentUser || currentUser.role !== "employee") {
            clearStoredSession();
            window.location.href = "index.html";
            return false;
        }

        return true;

    } catch (error) {

        console.error("Employee session check failed:", error);

        inventoryList.textContent =
            "Unable to verify your login. Please refresh the page.";

        return false;
    }
}


// Update dashboard using currently filtered inventory
function updateInventorySummary(inventory) {

    document.getElementById("totalBatches").textContent =
        inventory.length;

    document.getElementById("lowStock").textContent =
        inventory.filter(item => Number(item.quantity) <= 5).length;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sevenDaysLater = new Date(today);
    sevenDaysLater.setDate(today.getDate() + 7);

    const expiringSoonCount = inventory.filter(item => {

        const expiryDate = new Date(item.expiry_date + "T00:00:00");

        return expiryDate >= today &&
               expiryDate <= sevenDaysLater;

    }).length;

    document.getElementById("expiringSoon").textContent =
        expiringSoonCount;
}


function showInventoryMessage(message, type) {

    inventoryMessage.textContent = message;
    inventoryMessage.className = "inventory-message " + type;

}


// Filter listeners
inventorySearch.addEventListener("input", () => {
    displayInventory(allInventory);
});

expiryFilter.addEventListener("change", () => {
    displayInventory(allInventory);
});

stockFilter.addEventListener("change", () => {
    displayInventory(allInventory);
});


// Load inventory
async function loadInventory() {

    inventoryList.replaceChildren();

    const loadingMessage = document.createElement("p");
    loadingMessage.textContent = "Loading inventory...";
    inventoryList.appendChild(loadingMessage);

    try {

        const response = await fetch(
            `${API_BASE_URL}/employee/inventory`,
            {
                method: "GET",
                credentials: "include"
            }
        );

        if (handleExpiredSession(response)) {
            window.location.href = "login-role.html";
            return;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.detail || "Unable to load inventory."
            );
        }

        if (!Array.isArray(result.inventory)) {
            throw new Error("Invalid inventory data received.");
        }

        allInventory = result.inventory;

        if (allInventory.length > 0) {

            inventoryBranch.textContent =
                allInventory[0].supermarket + " - " +
                allInventory[0].branch_name;

        } else {

            inventoryBranch.textContent = "No inventory found";

        }

        displayInventory(allInventory);

    } catch (error) {

        inventoryList.replaceChildren();
        inventoryList.textContent = error.message;

    }
}


// Display inventory
function displayInventory(inventory) {

    inventoryList.replaceChildren();

    const searchText = inventorySearch.value.toLowerCase().trim();
    const selectedExpiry = expiryFilter.value;
    const selectedStock = stockFilter.value;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let filteredInventory = inventory.filter(item => {

        // Search
        const matchesSearch =
            String(item.product_name || "")
                .toLowerCase()
                .includes(searchText) ||
            String(item.batch_id).includes(searchText);

        if (!matchesSearch) return false;

        const expiryDate = new Date(
            item.expiry_date + "T00:00:00"
        );

        // Expiry filtering
        if (selectedExpiry === "expired") {
            if (expiryDate >= today) return false;
        }

        if (["7", "14", "21", "30"].includes(selectedExpiry)) {

            const deadline = new Date(today);
            deadline.setDate(today.getDate() + Number(selectedExpiry));

            if (expiryDate < today || expiryDate > deadline) {
                return false;
            }
        }

        // Stock filtering
        if (
            ["10", "20", "30"].includes(selectedStock) &&
            Number(item.quantity) > Number(selectedStock)
        ) {
            return false;
        }

        return true;

    });


    // Update dashboard based on filtered results
    updateInventorySummary(filteredInventory);


    // Sorting
    if (selectedExpiry === "earliest") {

        filteredInventory.sort((a, b) =>
            new Date(a.expiry_date) - new Date(b.expiry_date)
        );

    }

    if (selectedExpiry === "latest") {

        filteredInventory.sort((a, b) =>
            new Date(b.expiry_date) - new Date(a.expiry_date)
        );

    }


    // Empty results
    if (filteredInventory.length === 0) {

        const emptyMessage = document.createElement("div");
        emptyMessage.className = "inventory-empty";
        emptyMessage.textContent = "No matching inventory found.";

        inventoryList.appendChild(emptyMessage);
        return;

    }


    // Inventory cards
    filteredInventory.forEach(item => {

        const card = document.createElement("div");
        card.className = "inventory-card";

        const heading = document.createElement("h3");
        heading.textContent = item.product_name;

        const meta = document.createElement("div");
        meta.className = "inventory-meta";
        meta.textContent = `Batch ID: ${item.batch_id}`;

        const fields = document.createElement("div");
        fields.className = "inventory-fields";


        // Quantity
        const quantityField = document.createElement("div");
        quantityField.className = "inventory-field";

        const quantityLabel = document.createElement("label");
        quantityLabel.textContent = "Quantity";

        const quantityInput = document.createElement("input");
        quantityInput.type = "number";
        quantityInput.min = "0";
        quantityInput.step = "1";
        quantityInput.value = item.quantity;
        quantityInput.required = true;

        quantityField.append(quantityLabel, quantityInput);


        // Expiry date
        const expiryField = document.createElement("div");
        expiryField.className = "inventory-field";

        const expiryLabel = document.createElement("label");
        expiryLabel.textContent = "Expiry Date";

        const expiryInput = document.createElement("input");
        expiryInput.type = "date";
        expiryInput.value = item.expiry_date;
        expiryInput.required = true;

        expiryField.append(expiryLabel, expiryInput);


        // Discount
        const discountField = document.createElement("div");
        discountField.className = "inventory-field";

        const discountLabel = document.createElement("label");
        discountLabel.textContent = "Discount (%)";

        const discountInput = document.createElement("input");
        discountInput.type = "number";
        discountInput.min = "0";
        discountInput.max = "100";
        discountInput.step = "0.01";
        discountInput.value = item.discount_percent ?? 0;
        discountInput.required = true;

        discountField.append(discountLabel, discountInput);

        fields.append(quantityField, expiryField, discountField);


        // Save button
        const saveButton = document.createElement("button");
        saveButton.className = "inventory-save-btn";
        saveButton.type = "button";
        saveButton.textContent = "Save Changes";

        saveButton.addEventListener("click", async () => {

            const quantity = quantityInput.value;
            const expiryDate = expiryInput.value;
            const discountPercent = discountInput.value;

            if (
                quantity === "" ||
                !Number.isSafeInteger(Number(quantity)) ||
                Number(quantity) < 0
            ) {

                showInventoryMessage(
                    "Please enter a valid quantity (zero or higher).",
                    "error"
                );

                return;
            }

            if (!expiryDate) {

                showInventoryMessage(
                    "Please select an expiry date.",
                    "error"
                );

                return;
            }

            if (
                discountPercent === "" ||
                !Number.isFinite(Number(discountPercent)) ||
                Number(discountPercent) < 0 ||
                Number(discountPercent) > 100
            ) {

                showInventoryMessage(
                    "Discount must be between 0 and 100%.",
                    "error"
                );

                return;
            }

            // Get CSRF token
            const csrfToken = sessionStorage.getItem("csrf_token");

            if (!csrfToken) {
                clearStoredSession();
                window.location.href = "login-role.html";
                return;
            }

            saveButton.disabled = true;
            saveButton.textContent = "Saving...";

            try {

                const response = await fetch(
                    `${API_BASE_URL}/employee/inventory/${encodeURIComponent(item.batch_id)}`,
                    {
                        method: "PUT",

                        credentials: "include",

                        headers: {
                            "Content-Type": "application/json",
                            "X-CSRF-Token": csrfToken
                        },

                        body: JSON.stringify({
                            quantity: Number(quantity),
                            expiry_date: expiryDate,
                            discount_percent: Number(discountPercent)
                        })
                    }
                );

                if (handleExpiredSession(response)) {
                    window.location.href = "login-role.html";
                    return;
                }

                const result = await response.json();

                if (!response.ok) {

                    throw new Error(
                        result.detail || "Unable to update inventory."
                    );

                }

                showInventoryMessage(
                    `Batch ${item.batch_id} updated successfully!`,
                    "success"
                );

                await loadInventory();

            } catch (error) {

                showInventoryMessage(error.message, "error");

                saveButton.disabled = false;
                saveButton.textContent = "Save Changes";

            }

        });

        card.append(heading, meta, fields, saveButton);
        inventoryList.appendChild(card);

    });

}


async function startInventoryDashboard() {

    const isEmployee = await checkEmployeeLogin();

    if (isEmployee) {
        loadInventory();
    }

}

startInventoryDashboard();
