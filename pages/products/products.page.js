import { initApp } from "../../shared/app.js";
import { showToast, confirmAction } from "../../shared/ui.js";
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

initApp("products", "../../");

// Page elements
const searchInput = document.getElementById("search-input");
const categoryFilter = document.getElementById("category-filter");
const sortSelect = document.getElementById("sort-select");
const addButton = document.getElementById("add-product-button");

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

// null = the form is adding a product; otherwise the ID of the product being edited
let editingId = null;

const statusLabels = {
  ok: "In stock",
  low: "Low stock",
  out: "Out of stock",
};

// ---------- Start ----------

showCategories();
showProducts();

searchInput.addEventListener("input", showProducts);
categoryFilter.addEventListener("change", showProducts);
sortSelect.addEventListener("change", showProducts);
addButton.addEventListener("click", openAddForm);
cancelButton.addEventListener("click", () => productDialog.close());
productForm.addEventListener("submit", handleFormSubmit);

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

// Read the toolbar, ask the logic for the matching products, draw the table.
function showProducts() {
  const products = getFilteredProducts({
    text: searchInput.value,
    category: categoryFilter.value,
    sortBy: sortSelect.value,
  });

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
    createStatusCell(product),
    createActionsCell(product)
  );

  return row;
}

// textContent (not innerHTML), so names with symbols can never break the page
function createCell(text, className = "") {
  const cell = document.createElement("td");
  cell.textContent = text;
  cell.className = className;
  return cell;
}

function createStatusCell(product) {
  const status = getStockStatus(product);

  const badge = document.createElement("span");
  badge.className = `badge badge-${status}`;
  badge.textContent = statusLabels[status];

  const cell = document.createElement("td");
  cell.append(badge);
  return cell;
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

async function handleDelete(product) {
  const confirmed = await confirmAction(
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
