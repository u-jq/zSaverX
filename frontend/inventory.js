
const INVENTORY_API_URL = "http://127.0.0.1:8000";

const inventoryList = document.getElementById("inventoryList");
const inventoryMessage = document.getElementById("inventoryMessage");
const inventoryBranch = document.getElementById("inventoryBranch");
const inventorySearch = document.getElementById("inventorySearch");
const expiryFilter = document.getElementById("expiryFilter");
const expirySort = document.getElementById("expirySort");

let allInventory = [];


// Update employee inventory dashboard
function updateInventorySummary(inventory) {

    // Total number of inventory batches
    document.getElementById("totalBatches").textContent =
        inventory.length;

    // Count batches with 5 or fewer items
    const lowStockCount = inventory.filter(item =>
        item.quantity <= 5
    ).length;

    document.getElementById("lowStock").textContent =
        lowStockCount;

    // Calculate today's date
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sevenDaysLater = new Date(today);
    sevenDaysLater.setDate(today.getDate() + 7);

    // Count batches expiring within the next 7 days
    const expiringSoonCount = inventory.filter(item => {

        const expiryDate = new Date(
            item.expiry_date + "T00:00:00"
        );

        return expiryDate >= today &&
               expiryDate <= sevenDaysLater;

    }).length;

    document.getElementById("expiringSoon").textContent =
        expiringSoonCount;
}

const token = localStorage.getItem("access_token");
const storedUser = localStorage.getItem("user");

// Check employee login
if (!token || !storedUser) {
    window.location.href = "login-role.html";
} else {
    const currentUser = JSON.parse(storedUser);

    if (currentUser.role !== "employee") {
        window.location.href = "index.html";
    } else {
        loadInventory();
    }
}


// Display success or error messages
function showInventoryMessage(message, type) {
    inventoryMessage.textContent = message;
    inventoryMessage.className = "inventory-message " + type;
}
// Listen for search and filter changes
inventorySearch.addEventListener("input", () => {
    displayInventory(allInventory);
});

expiryFilter.addEventListener("change", () => {
    displayInventory(allInventory);
});

expirySort.addEventListener("change", () => {
    displayInventory(allInventory);
});

// Load employee inventory
async function loadInventory() {

    inventoryList.innerHTML = "<p>Loading inventory...</p>";

    try {
        const response = await fetch(
            `${INVENTORY_API_URL}/employee/inventory`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Unable to load inventory.");
        }

        allInventory = result.inventory;
        const inventory = allInventory;

        if (inventory.length > 0) {
            inventoryBranch.textContent =
                inventory[0].supermarket + " - " + inventory[0].branch_name;
        } else {
            inventoryBranch.textContent = "No inventory found";
        }

        displayInventory(inventory);

    } catch (error) {
        inventoryList.innerHTML = "";
        inventoryList.textContent = error.message;
    }
}

    function displayInventory(inventory) {

    inventoryList.innerHTML = "";

    // Get search and filter values
    const searchText = inventorySearch.value.toLowerCase().trim();
    const selectedFilter = expiryFilter.value;
    const selectedSort = expirySort.value;

    // Get today's date at midnight
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sevenDaysLater = new Date(today);
    sevenDaysLater.setDate(today.getDate() + 7);

    // Search by product name or batch ID
    let filteredInventory = inventory.filter(item => {

        const matchesSearch =
            item.product_name.toLowerCase().includes(searchText) ||
            String(item.batch_id).includes(searchText);

        if (!matchesSearch) {
            return false;
        }

        const expiryDate = new Date(item.expiry_date + "T00:00:00");

        // Expired products
        if (selectedFilter === "expired") {
            return expiryDate < today;
        }

        // Products expiring within 7 days
        if (selectedFilter === "expiring") {
            return expiryDate >= today && expiryDate <= sevenDaysLater;
        }

        return true;
    });

    // Sort by expiry date
    if (selectedSort === "earliest") {
        filteredInventory.sort((a, b) =>
            new Date(a.expiry_date) - new Date(b.expiry_date)
        );
    }

    if (selectedSort === "latest") {
        filteredInventory.sort((a, b) =>
            new Date(b.expiry_date) - new Date(a.expiry_date)
        );
    }

    // Update dashboard based on currently filtered inventory
    updateInventorySummary(filteredInventory);

    // No matching results
    if (filteredInventory.length === 0) {
        inventoryList.innerHTML =
            '<div class="inventory-empty">No matching inventory found.</div>';
        return;
    }

    // Display inventory cards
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

        // Quantity field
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

        // Expiry date field
        const expiryField = document.createElement("div");
        expiryField.className = "inventory-field";

        const expiryLabel = document.createElement("label");
        expiryLabel.textContent = "Expiry Date (DD/MM/YYYY)";

        const expiryInput = document.createElement("input");
        expiryInput.type = "date";
        expiryInput.value = item.expiry_date;
        expiryInput.required = true;

        expiryField.append(expiryLabel, expiryInput);

        fields.append(quantityField, expiryField);

        // Discount (read-only)
        const discount = document.createElement("div");
        discount.className = "inventory-discount";
        discount.textContent =
            `Current discount: ${item.discount_percent}%`;

        // Save button
        const saveButton = document.createElement("button");
        saveButton.className = "inventory-save-btn";
        saveButton.type = "button";
        saveButton.textContent = "Save Changes";

        saveButton.addEventListener("click", async () => {

            const quantity = quantityInput.value;
            const expiryDate = expiryInput.value;

            if (
                quantity === "" ||
                !Number.isInteger(Number(quantity)) ||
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

            saveButton.disabled = true;
            saveButton.textContent = "Saving...";

            try {
                const response = await fetch(
                    `${INVENTORY_API_URL}/employee/inventory/${item.batch_id}`,
                    {
                        method: "PUT",
                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${token}`
                        },
                        body: JSON.stringify({
                            quantity: Number(quantity),
                            expiry_date: expiryDate
                        })
                    }
                );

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

        card.append(
            heading,
            meta,
            fields,
            discount,
            saveButton
        );

        inventoryList.appendChild(card);
    });
}

