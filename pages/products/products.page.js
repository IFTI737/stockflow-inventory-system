import { initApp } from "../../shared/app.js";
import {
  showToast,
  confirmAction,
  createCell,
  createStatusCell,
  downloadCsv,
} from "../../shared/ui.js";
import { updateStockAlerts } from "../../shared/alerts.js";
import { formatPrice } from "../../shared/format.js";
import {
  getProducts,
  getProductById,
  getFilteredProducts,
  getCategories,
  getStockStatus,
  addProduct,
  updateProduct,
  deleteProduct,
} from "../../logic/products.logic.js";
import { productsToCsv, importProductsFromCsv } from "../../logic/csv.logic.js";

initApp("products", "../../");

// Page elements
const searchInput = document.getElementById("search-input");
const categoryFilter = document.getElementById("category-filter");
const sortSelect = document.getElementById("sort-select");
const addButton = document.getElementById("add-product-button");
const exportButton = document.getElementById("export-button");
const importButton = document.getElementById("import-button");
const importFile = document.getElementById("import-file");

const loadingState = document.getElementById("loading-state");
const emptyState = document.getElementById("empty-state");
const tableWrapper = document.getElementById("table-wrapper");
const productsBody = document.getElementById("products-body");

const productDialog = document.getElementById("product-dialog");
const dialogTitle = document.getElementById("dialog-title");
const productForm = document.getElementById("product-form");
const stockField = document.getElementById("stock-field");
const formError = document.getElementById("form-error");
const cancelButton = document.getElementById("cancel-button");
const categoryList = document.getElementById("category-list");

const importDialog = document.getElementById("import-dialog");
const importSummary = document.getElementById("import-summary");
const importErrors = document.getElementById("import-errors");
const importClose = document.getElementById("import-close");

// null = the form is adding a product; otherwise the ID of the product being edited
let editingId = null;

// ---------- Start ----------

showCategories();
showProducts();

searchInput.addEventListener("input", showProducts);
categoryFilter.addEventListener("change", showProducts);
sortSelect.addEventListener("change", showProducts);
addButton.addEventListener("click", openAddForm);
cancelButton.addEventListener("click", () => productDialog.close());
productForm.addEventListener("submit", handleFormSubmit);
exportButton.addEventListener("click", handleExport);
importButton.addEventListener("click", () => importFile.click());
importFile.addEventListener("change", handleImport);
importClose.addEventListener("click", () => importDialog.close());

// ---------- Showing data ----------

// Fill the category filter and the form suggestions from the saved products.
function showCategories() {
  const categories = getCategories();
  const selected = categoryFilter.value;

  categoryFilter.innerHTML = "";
  categoryFilter.append(new Option("All categories", "all"));
  categories.forEach((category) => {
    categoryFilter.append(new Option(category, category));
  });

  // Keep the old choice if that category still exists.
  categoryFilter.value = categories.includes(selected) ? selected : "all";

  categoryList.innerHTML = "";
  categories.forEach((category) => {
    categoryList.append(new Option(category));
  });
}

// The products that match the search, filter and sort in the toolbar.
function getShownProducts() {
  return getFilteredProducts({
    text: searchInput.value,
    category: categoryFilter.value,
    sortBy: sortSelect.value,
  });
}

// Ask the logic for the matching products and draw the table.
function showProducts() {
  updateStockAlerts();
  const products = getShownProducts();

  loadingState.hidden = true;
  productsBody.innerHTML = "";

  if (products.length === 0) {
    const hasAnyProducts = getProducts().length > 0;
    emptyState.textContent = hasAnyProducts
      ? "No products match your search or filter."
      : "No products yet. Click Add Product to create the first one.";
    emptyState.hidden = false;
    tableWrapper.hidden = true;
    return;
  }

  emptyState.hidden = true;
  tableWrapper.hidden = false;
  products.forEach((product) => {
    productsBody.append(createProductRow(product));
  });
}

function createProductRow(product) {
  const row = document.createElement("tr");

  row.append(
    createCell(product.sku),
    createCell(product.name),
    createCell(product.category),
    createCell(formatPrice(product.price), "number-column"),
    createCell(String(product.stock), "number-column"),
    createStatusCell(getStockStatus(product)),
    createActionsCell(product)
  );

  return row;
}

function createActionsCell(product) {
  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.className = "btn btn-secondary btn-small";
  editButton.textContent = "Edit";
  editButton.addEventListener("click", () => openEditForm(product.id));

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "btn btn-danger btn-small";
  deleteButton.textContent = "Delete";
  deleteButton.addEventListener("click", () => handleDelete(product));

  const actions = document.createElement("div");
  actions.className = "actions";
  actions.append(editButton, deleteButton);

  const cell = document.createElement("td");
  cell.append(actions);
  return cell;
}

// ---------- Add and edit form ----------

function openAddForm() {
  editingId = null;
  productForm.reset();
  dialogTitle.textContent = "Add Product";
  stockField.hidden = false;
  formError.hidden = true;
  productDialog.showModal();
}

function openEditForm(id) {
  const product = getProductById(id);

  editingId = id;
  productForm.reset();
  dialogTitle.textContent = "Edit Product";
  stockField.hidden = true; // stock is changed in Inventory
  formError.hidden = true;

  ["name", "sku", "category", "price", "lowStockThreshold"].forEach((field) => {
    productForm.elements[field].value = product[field];
  });

  productDialog.showModal();
}

// Save button: the logic validates. If it throws, show the message in the form.
function handleFormSubmit(event) {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(productForm));

  try {
    if (editingId === null) {
      addProduct(values);
      showToast("Product added.");
    } else {
      updateProduct(editingId, values);
      showToast("Product updated.");
    }
  } catch (error) {
    formError.textContent = error.message;
    formError.hidden = false;
    return; // keep the form open so the user can fix it
  }

  productDialog.close();
  showCategories();
  showProducts();
}

// ---------- Delete ----------

function handleDelete(product) {
  const confirmed = confirmAction(
    `Delete "${product.name}" (${product.sku})? This cannot be undone.`
  );
  if (!confirmed) {
    return;
  }

  try {
    deleteProduct(product.id);
    showToast("Product deleted.");
  } catch (error) {
    showToast(error.message, "error");
    return;
  }

  showCategories();
  showProducts();
}

// ---------- Export and import ----------

// Export the products you see in the table (after search, filter and sort).
function handleExport() {
  const products = getShownProducts();
  if (products.length === 0) {
    showToast("There are no products to export.", "error");
    return;
  }

  downloadCsv("products", productsToCsv(products));
  showToast(`Exported ${products.length} products.`);
}

// The user chose a file: read it, import it, then show the result.
async function handleImport() {
  const file = importFile.files[0];
  if (!file) {
    return;
  }

  try {
    const text = await file.text();
    showImportResult(importProductsFromCsv(text));
  } catch (error) {
    showToast(error.message, "error");
  }

  importFile.value = ""; // so the same file can be chosen again
  showCategories();
  showProducts();
}

// All rows fine -> a toast. Some rows skipped -> a dialog that lists them.
function showImportResult(result) {
  if (result.errors.length === 0) {
    if (result.added === 0) {
      showToast("No product rows found in the file.", "error");
    } else {
      showToast(`${result.added} products imported.`);
    }
    return;
  }

  importSummary.textContent = `${result.added} products added, ${result.errors.length} rows skipped:`;
  importErrors.innerHTML = "";
  result.errors.forEach((message) => {
    const item = document.createElement("li");
    item.textContent = message;
    importErrors.append(item);
  });
  importDialog.showModal();
}
