import { initApp } from "../../shared/app.js";
import {
  showToast,
  confirmAction,
  createCell,
  downloadCsv,
  createOrderBadge,
  createOrderStatusCell,
} from "../../shared/ui.js";
import { formatDateTime, formatPrice } from "../../shared/format.js";
import { getProducts, getProductById } from "../../logic/products.logic.js";
import { getStockWarning } from "../../logic/inventory.logic.js";
import { updateStockAlerts } from "../../shared/alerts.js";
import {
  getFilteredOrders,
  getOrderById,
  getNextStatuses,
  createOrder,
  updateOrderStatus,
  cancelOrder,
} from "../../logic/orders.logic.js";
import { ordersToCsv } from "../../logic/csv.logic.js";

initApp("orders", "../../");

// Orders table elements
const searchInput = document.getElementById("search-input");
const statusFilter = document.getElementById("status-filter");
const createButton = document.getElementById("create-order-button");
const exportButton = document.getElementById("export-button");
const loadingState = document.getElementById("loading-state");
const emptyState = document.getElementById("empty-state");
const tableWrapper = document.getElementById("table-wrapper");
const ordersBody = document.getElementById("orders-body");

// Create dialog elements
const createDialog = document.getElementById("create-dialog");
const createForm = document.getElementById("create-form");
const customerName = document.getElementById("customer-name");
const itemRows = document.getElementById("item-rows");
const addItemButton = document.getElementById("add-item-button");
const orderTotalPreview = document.getElementById("order-total-preview");
const createError = document.getElementById("create-error");
const createCancel = document.getElementById("create-cancel");

// Details dialog elements
const detailsDialog = document.getElementById("details-dialog");
const detailsTitle = document.getElementById("details-title");
const detailsCustomer = document.getElementById("details-customer");
const detailsDate = document.getElementById("details-date");
const detailsStatus = document.getElementById("details-status");
const detailsItems = document.getElementById("details-items");
const detailsTotal = document.getElementById("details-total");
const statusSection = document.getElementById("status-section");
const statusSelect = document.getElementById("status-select");
const updateStatusButton = document.getElementById("update-status-button");
const finalMessage = document.getElementById("final-message");
const detailsError = document.getElementById("details-error");
const cancelOrderButton = document.getElementById("cancel-order-button");
const detailsClose = document.getElementById("details-close");

// The order shown in the details dialog
let selectedOrderId = null;

// ---------- Start ----------

showOrders();

searchInput.addEventListener("input", showOrders);
statusFilter.addEventListener("change", showOrders);
createButton.addEventListener("click", openCreateDialog);
exportButton.addEventListener("click", handleExport);
addItemButton.addEventListener("click", addItemRow);
createForm.addEventListener("submit", handleCreateSubmit);
createCancel.addEventListener("click", () => createDialog.close());
updateStatusButton.addEventListener("click", handleStatusUpdate);
cancelOrderButton.addEventListener("click", handleCancelOrder);
detailsClose.addEventListener("click", () => detailsDialog.close());

// ---------- Orders table ----------

// The orders that match the search and the status filter.
function getShownOrders() {
  return getFilteredOrders({
    text: searchInput.value,
    status: statusFilter.value,
  });
}

function showOrders() {
  updateStockAlerts();
  const orders = getShownOrders();

  loadingState.hidden = true;
  ordersBody.innerHTML = "";

  if (orders.length === 0) {
    const hasAnyOrders = getFilteredOrders().length > 0;
    emptyState.textContent = hasAnyOrders
      ? "No orders match your search or filter."
      : "No orders yet. Click Create Order to add the first one.";
    emptyState.hidden = false;
    tableWrapper.hidden = true;
    return;
  }

  emptyState.hidden = true;
  tableWrapper.hidden = false;
  orders.forEach((order) => {
    ordersBody.append(createOrderRow(order));
  });
}

function createOrderRow(order) {
  const row = document.createElement("tr");

  const viewButton = document.createElement("button");
  viewButton.type = "button";
  viewButton.className = "btn btn-secondary btn-small";
  viewButton.textContent = "View";
  viewButton.addEventListener("click", () => openDetails(order.id));

  const actionsCell = document.createElement("td");
  actionsCell.append(viewButton);

  row.append(
    createCell(order.id),
    createCell(order.customerName),
    createCell(formatDateTime(order.createdAt)),
    createCell(String(order.items.length), "number-column"),
    createCell(formatPrice(order.total), "number-column"),
    createOrderStatusCell(order.status),
    actionsCell
  );

  return row;
}

// ---------- Create order dialog ----------

function openCreateDialog() {
  const hasStock = getProducts().some((product) => product.stock > 0);
  if (!hasStock) {
    showToast("No products are in stock, so no order can be created.", "error");
    return;
  }

  createForm.reset();
  itemRows.innerHTML = "";
  createError.hidden = true;
  addItemRow();
  updateTotalPreview();
  createDialog.showModal();
}

// Add one line: a product dropdown, a quantity and a remove button.
function addItemRow() {
  const select = document.createElement("select");
  getProducts()
    .filter((product) => product.stock > 0)
    .forEach((product) => {
      const label = `${product.name} - ${formatPrice(product.price)} (${product.stock} in stock)`;
      select.append(new Option(label, product.id));
    });

  const quantity = document.createElement("input");
  quantity.type = "number";
  quantity.min = "1";
  quantity.step = "1";
  quantity.value = "1";

  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.className = "btn btn-secondary btn-small";
  removeButton.textContent = "Remove";

  const row = document.createElement("div");
  row.className = "item-row";
  row.append(select, quantity, removeButton);
  itemRows.append(row);

  select.addEventListener("change", updateTotalPreview);
  quantity.addEventListener("input", updateTotalPreview);
  removeButton.addEventListener("click", () => {
    row.remove();
    updateTotalPreview();
  });

  updateTotalPreview();
}

// Read the lines of the form as a list of { productId, quantity }.
function getItemsFromRows() {
  const items = [];

  itemRows.querySelectorAll(".item-row").forEach((row) => {
    items.push({
      productId: row.querySelector("select").value,
      quantity: row.querySelector("input").value,
    });
  });

  return items;
}

// Show a live total while the user fills the form (the real total is made by the logic).
function updateTotalPreview() {
  const products = getProducts();
  let total = 0;

  getItemsFromRows().forEach((item) => {
    const product = products.find((p) => p.id === item.productId);
    const quantity = Number(item.quantity);
    if (product && quantity > 0) {
      total += product.price * quantity;
    }
  });

  orderTotalPreview.textContent = formatPrice(total);
}

function handleCreateSubmit(event) {
  event.preventDefault();

  let order;
  try {
    order = createOrder(customerName.value, getItemsFromRows());
  } catch (error) {
    createError.textContent = error.message;
    createError.hidden = false;
    return; // keep the dialog open so the user can fix it
  }

  createDialog.close();
  showToast(`Order ${order.id} created.`);
  showStockWarnings(order);
  showOrders();
}

// Warn about every product of the order that is now low or out of stock.
function showStockWarnings(order) {
  order.items.forEach((item) => {
    const product = getProductById(item.productId);
    const warning = product ? getStockWarning(product) : "";
    if (warning !== "") {
      showToast(warning, "warning");
    }
  });
}

// ---------- Order details dialog ----------

function openDetails(orderId) {
  const order = getOrderById(orderId);
  selectedOrderId = orderId;

  detailsTitle.textContent = `Order ${order.id}`;
  detailsCustomer.textContent = order.customerName;
  detailsDate.textContent = formatDateTime(order.createdAt);
  detailsStatus.innerHTML = "";
  detailsStatus.append(createOrderBadge(order.status));
  detailsTotal.textContent = formatPrice(order.total);
  detailsError.hidden = true;

  showOrderItems(order);
  showOrderActions(order);
  detailsDialog.showModal();
}

function showOrderItems(order) {
  detailsItems.innerHTML = "";

  order.items.forEach((item) => {
    const row = document.createElement("tr");
    row.append(
      createCell(item.name),
      createCell(formatPrice(item.price), "number-column"),
      createCell(String(item.quantity), "number-column"),
      createCell(formatPrice(item.price * item.quantity), "number-column")
    );
    detailsItems.append(row);
  });
}

// Show only the actions that are allowed for this order's status.
function showOrderActions(order) {
  const nextStatuses = getNextStatuses(order);
  const forwardStatuses = nextStatuses.filter((status) => status !== "Cancelled");

  statusSelect.innerHTML = "";
  forwardStatuses.forEach((status) => {
    statusSelect.append(new Option(status, status));
  });

  statusSection.hidden = forwardStatuses.length === 0;
  cancelOrderButton.hidden = !nextStatuses.includes("Cancelled");

  finalMessage.hidden = nextStatuses.length > 0;
  finalMessage.textContent = `This order is ${order.status} and can no longer be changed.`;
}

function handleStatusUpdate() {
  try {
    updateOrderStatus(selectedOrderId, statusSelect.value);
  } catch (error) {
    detailsError.textContent = error.message;
    detailsError.hidden = false;
    return;
  }

  detailsDialog.close();
  showToast("Order status updated.");
  showOrders();
}

function handleCancelOrder() {
  const confirmed = confirmAction(
    `Cancel order ${selectedOrderId}? The stock of its products will be returned.`
  );
  if (!confirmed) {
    return;
  }

  try {
    cancelOrder(selectedOrderId);
  } catch (error) {
    detailsError.textContent = error.message;
    detailsError.hidden = false;
    return;
  }

  detailsDialog.close();
  showToast("Order cancelled. Stock restored.");
  showOrders();
}

// ---------- Export ----------

// Export the orders you see in the table (after search and filter).
function handleExport() {
  const orders = getShownOrders();
  if (orders.length === 0) {
    showToast("There are no orders to export.", "error");
    return;
  }

  downloadCsv("orders", ordersToCsv(orders));
  showToast(`Exported ${orders.length} orders.`);
}
