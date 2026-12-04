// Product rules: add, edit, delete, validate, search, filter and sort.
// Every change is written to the activity log after it succeeds.
// Pages call these functions and show any error message they throw.

import { STORAGE_KEYS, getData, saveData, generateId } from "./storage.logic.js";
import { logActivity } from "./activity.logic.js";

// ---------- Reading ----------

export function getProducts() {
  return getData(STORAGE_KEYS.PRODUCTS);
}

export function getProductById(id) {
  return getProducts().find((product) => product.id === id);
}

// All different categories, for the filter dropdown.
export function getCategories() {
  const categories = getProducts().map((product) => product.category);
  return [...new Set(categories)].sort();
}

// "out" = no stock, "low" = at or below the threshold, "ok" = fine.
export function getStockStatus(product) {
  if (product.stock <= 0) {
    return "out";
  }
  if (product.stock <= product.lowStockThreshold) {
    return "low";
  }
  return "ok";
}

// ---------- Validation ----------

// Form values arrive as text. Empty text must not become 0, so it gives NaN.
function toNumber(value) {
  if (value === "" || value === null || value === undefined) {
    return NaN;
  }
  return Number(value);
}

// Check the product fields and return clean values.
// If something is wrong, throw an Error with a clear message.
// ignoreId is the product being edited, so its own SKU does not count as a duplicate.
function validateProduct(data, ignoreId) {
  const name = String(data.name ?? "").trim();
  const sku = String(data.sku ?? "").trim().toUpperCase();
  const category = String(data.category ?? "").trim();
  const price = toNumber(data.price);
  const lowStockThreshold = toNumber(data.lowStockThreshold);

  if (name === "") {
    throw new Error("Product name is required.");
  }
  if (sku === "") {
    throw new Error("SKU is required.");
  }

  const skuInUse = getProducts().some(
    (product) => product.sku === sku && product.id !== ignoreId
  );
  if (skuInUse) {
    throw new Error(`SKU ${sku} is already used by another product.`);
  }

  if (category === "") {
    throw new Error("Category is required.");
  }
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error("Price must be a number greater than 0.");
  }
  if (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0) {
    throw new Error("Low-stock threshold must be a whole number, 0 or more.");
  }

  return { name, sku, category, price, lowStockThreshold };
}

// ---------- Add, edit, delete ----------

export function addProduct(data) {
  const cleaned = validateProduct(data);

  const stock = toNumber(data.stock);
  if (!Number.isInteger(stock) || stock < 0) {
    throw new Error("Stock must be a whole number, 0 or more.");
  }

  const product = {
    id: generateId("P"),
    name: cleaned.name,
    sku: cleaned.sku,
    category: cleaned.category,
    price: cleaned.price,
    stock: stock,
    lowStockThreshold: cleaned.lowStockThreshold,
  };

  const products = getProducts();
  products.push(product);
  saveData(STORAGE_KEYS.PRODUCTS, products);

  logActivity(`Product created: ${product.name} (${product.sku})`);
  return product;
}

// Edit a product. Stock is NOT changed here: stock changes only happen in
// Inventory, so every change is kept in the stock history.
export function updateProduct(id, data) {
  const products = getProducts();
  const product = products.find((item) => item.id === id);
  if (!product) {
    throw new Error("Product not found.");
  }

  const cleaned = validateProduct(data, id);

  const changes = describeChanges(product, cleaned);
  if (changes === "") {
    return product; // nothing changed, so nothing to save or log
  }

  Object.assign(product, cleaned);
  saveData(STORAGE_KEYS.PRODUCTS, products);

  logActivity(`Product updated: ${product.name} (${product.sku}) - ${changes}`);
  return product;
}

export function deleteProduct(id) {
  const products = getProducts();
  const product = products.find((item) => item.id === id);
  if (!product) {
    throw new Error("Product not found.");
  }

  const remaining = products.filter((item) => item.id !== id);
  saveData(STORAGE_KEYS.PRODUCTS, remaining);

  logActivity(`Product deleted: ${product.name} (${product.sku})`);
}

// Build text like "price 15 to 18, category Audio to Storage" for the log.
function describeChanges(oldProduct, newValues) {
  const labels = {
    name: "name",
    sku: "SKU",
    category: "category",
    price: "price",
    lowStockThreshold: "low-stock threshold",
  };

  const parts = [];
  for (const field in labels) {
    if (oldProduct[field] !== newValues[field]) {
      parts.push(`${labels[field]} ${oldProduct[field]} to ${newValues[field]}`);
    }
  }
  return parts.join(", ");
}

// ---------- Search, filter and sort ----------

const sorters = {
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
  "stock-asc": (a, b) => a.stock - b.stock,
  "stock-desc": (a, b) => b.stock - a.stock,
};

// options: { text, category, sortBy }
//   text      searches the name and the SKU
//   category  "all" or one category name
//   sortBy    "price-asc", "price-desc", "stock-asc", "stock-desc" or nothing
export function getFilteredProducts(options = {}) {
  const { text = "", category = "all", sortBy = "" } = options;
  let products = getProducts();

  const search = text.trim().toLowerCase();
  if (search !== "") {
    products = products.filter(
      (product) =>
        product.name.toLowerCase().includes(search) ||
        product.sku.toLowerCase().includes(search)
    );
  }

  if (category !== "all") {
    products = products.filter((product) => product.category === category);
  }

  if (sorters[sortBy]) {
    products.sort(sorters[sortBy]);
  }

  return products;
}
