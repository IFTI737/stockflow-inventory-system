import { initApp } from "../../shared/app.js";
import { showToast, createCell, createStatusCell, downloadCsv } from "../../shared/ui.js";
import { updateStockAlerts } from "../../shared/alerts.js";
import { formatDateTime } from "../../shared/format.js";
import { getProductById, getStockStatus } from "../../logic/products.logic.js";
import {
  getInventory,
  getStockHistory,
  adjustStock,
  setThreshold,
  getStockWarning,
} from "../../logic/inventory.logic.js";
import { inventoryToCsv, stockHistoryToCsv } from "../../logic/csv.logic.js";

initApp("inventory", "../../");

// Stock table elements
const statusFilter = document.getElementById("status-filter");
const exportStockButton = document.getElementById("export-stock-button");
const exportHistoryButton = document.getElementById("export-history-button");
const loadingState = document.getElementById("loading-state");
const emptyState = document.getElementById("empty-state");
const tableWrapper = document.getElementById("table-wrapper");
const inventoryBody = document.getElementById("inventory-body");

// History table elements
const historyEmpty = document.getElementById("history-empty");
const historyWrapper = document.getElementById("history-wrapper");
const historyBody = document.getElementById("history-body");

// Adjust dialog elements
const adjustDialog = document.getElementById("adjust-dialog");
const adjustTitle = document.getElementById("adjust-title");
const adjustCurrent = document.getElementById("adjust-current");
const adjustForm = document.getElementById("adjust-form");
const adjustType = document.getElementById("adjust-type");
const adjustQuantity = document.getElementById("adjust-quantity");
const adjustReason = document.getElementById("adjust-reason");
const adjustError = document.getElementById("adjust-error");
const adjustCancel = document.getElementById("adjust-cancel");

// Threshold dialog elements
const thresholdDialog = document.getElementById("threshold-dialog");
const thresholdTitle = document.getElementById("threshold-title");
const thresholdForm = document.getElementById("threshold-form");
const thresholdValue = document.getElementById("threshold-value");
const thresholdError = document.getElementById("threshold-error");
const thresholdCancel = document.getElementById("threshold-cancel");

// The product the open dialog is about
let selectedProductId = null;

// ---------- Start ----------

showInventory();
showHistory();

statusFilter.addEventListener("change", showInventory);
exportStockButton.addEventListener("click", handleExportStock);
exportHistoryButton.addEventListener("click", handleExportHistory);
adjustForm.addEventListener("submit", handleAdjustSubmit);
adjustCancel.addEventListener("click", () => adjustDialog.close());
thresholdForm.addEventListener("submit", handleThresholdSubmit);
thresholdCancel.addEventListener("click", () => thresholdDialog.close());

// ---------- Current stock table ----------

function showInventory() {
  updateStockAlerts();
  const products = getInventory(statusFilter.value);

  loadingState.hidden = true;
  inventoryBody.innerHTML = "";

  if (products.length === 0) {
    const hasAnyProducts = getInventory("all").length > 0;
    emptyState.textContent = hasAnyProducts
      ? "No products match this filter."
      : "No products yet. Add some on the Products page.";
    emptyState.hidden = false;
    tableWrapper.hidden = true;
    return;
  }

  emptyState.hidden = true;
  tableWrapper.hidden = false;
  products.forEach((product) => {
    inventoryBody.append(createInventoryRow(product));
  });
}

function createInventoryRow(product) {
  const row = document.createElement("tr");

  row.append(
    createCell(product.sku),
    createCell(product.name),
    createCell(String(product.stock), "number-column"),
    createCell(String(product.lowStockThreshold), "number-column"),
    createStatusCell(getStockStatus(product)),
    createActionsCell(product)
  );

  return row;
}

function createActionsCell(product) {
  const adjustButton = document.createElement("button");
  adjustButton.type = "button";
  adjustButton.className = "btn btn-primary btn-small";
  adjustButton.textContent = "Adjust stock";
  adjustButton.addEventListener("click", () => openAdjustDialog(product.id));

  const thresholdButton = document.createElement("button");
  thresholdButton.type = "button";
  thresholdButton.className = "btn btn-secondary btn-small";
  thresholdButton.textContent = "Threshold";
  thresholdButton.addEventListener("click", () => openThresholdDialog(product.id));

  const actions = document.createElement("div");
  actions.className = "actions";
  actions.append(adjustButton, thresholdButton);

  const cell = document.createElement("td");
  cell.append(actions);
  return cell;
}

// ---------- History table ----------

function showHistory() {
  const history = getStockHistory();

  historyBody.innerHTML = "";

  if (history.length === 0) {
    historyEmpty.hidden = false;
    historyWrapper.hidden = true;
    return;
  }

  historyEmpty.hidden = true;
  historyWrapper.hidden = false;
  history.forEach((record) => {
    historyBody.append(createHistoryRow(record));
  });
}

function createHistoryRow(record) {
  const row = document.createElement("tr");

  // +20 in green, -5 in red
  const isIncrease = record.change > 0;
  const changeText = isIncrease ? `+${record.change}` : String(record.change);
  const changeClass = isIncrease ? "change-positive" : "change-negative";

  row.append(
    createCell(formatDateTime(record.createdAt)),
    createCell(record.productName),
    createCell(changeText, `number-column ${changeClass}`),
    createCell(`${record.stockBefore} to ${record.stockAfter}`, "number-column"),
    createCell(record.reason)
  );

  return row;
}

// ---------- Adjust stock dialog ----------

function openAdjustDialog(productId) {
  const product = getProductById(productId);

  selectedProductId = productId;
  adjustForm.reset();
  adjustTitle.textContent = `Adjust stock: ${product.name}`;
  adjustCurrent.textContent = `Current stock: ${product.stock}`;
  adjustError.hidden = true;
  adjustDialog.showModal();
}

function handleAdjustSubmit(event) {
  event.preventDefault();

  let product;
  try {
    product = adjustStock(
      selectedProductId,
      adjustType.value,
      adjustQuantity.value,
      adjustReason.value
    );
  } catch (error) {
    adjustError.textContent = error.message;
    adjustError.hidden = false;
    return; // keep the dialog open so the user can fix it
  }

  adjustDialog.close();
  showToast("Stock updated.");
  showStockWarning(product);
  showInventory();
  showHistory();
}

// ---------- Threshold dialog ----------

function openThresholdDialog(productId) {
  const product = getProductById(productId);

  selectedProductId = productId;
  thresholdForm.reset();
  thresholdTitle.textContent = `Low-stock threshold: ${product.name}`;
  thresholdValue.value = product.lowStockThreshold;
  thresholdError.hidden = true;
  thresholdDialog.showModal();
}

function handleThresholdSubmit(event) {
  event.preventDefault();

  try {
    setThreshold(selectedProductId, thresholdValue.value);
  } catch (error) {
    thresholdError.textContent = error.message;
    thresholdError.hidden = false;
    return;
  }

  thresholdDialog.close();
  showToast("Threshold updated.");
  showInventory();
}

// Warn when the new stock is low or zero.
function showStockWarning(product) {
  const warning = getStockWarning(product);
  if (warning !== "") {
    showToast(warning, "warning");
  }
}

// ---------- Export ----------

// Export the stock table as you see it (after the status filter).
// Choose "Low stock" in the filter first to get a low-stock report.
function handleExportStock() {
  const products = getInventory(statusFilter.value);
  if (products.length === 0) {
    showToast("There are no products to export.", "error");
    return;
  }

  downloadCsv("stock", inventoryToCsv(products));
  showToast(`Exported ${products.length} products.`);
}

function handleExportHistory() {
  const history = getStockHistory();
  if (history.length === 0) {
    showToast("There is no stock history to export.", "error");
    return;
  }

  downloadCsv("stock-history", stockHistoryToCsv(history));
  showToast(`Exported ${history.length} history records.`);
}
