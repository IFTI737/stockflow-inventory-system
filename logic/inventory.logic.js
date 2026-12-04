// Inventory rules: view stock, change stock, set thresholds, keep the history.
// Stock can never go below 0.

import { STORAGE_KEYS, getData, saveData, generateId } from "./storage.logic.js";
import { logActivity } from "./activity.logic.js";
import { getProducts, getStockStatus } from "./products.logic.js";

// Products for the inventory table.
// status is "all", "ok" (in stock), "low" or "out" (out of stock).
export function getInventory(status = "all") {
  const products = getProducts();

  if (status === "all") {
    return products;
  }
  return products.filter((product) => getStockStatus(product) === status);
}

// The stock history, newest first.
export function getStockHistory() {
  const history = getData(STORAGE_KEYS.STOCK_HISTORY);

  // New records are added at the end, so reversing puts the newest first.
  return [...history].reverse();
}

// Low-level change: add or remove stock and write a history record.
// change is a signed number (+20 or -5). It does NOT write to the activity log,
// because the order functions use it too and write their own log entry.
export function changeStock(productId, change, reason) {
  const products = getProducts();
  const product = products.find((item) => item.id === productId);
  if (!product) {
    throw new Error("Product not found.");
  }

  const stockBefore = product.stock;
  const stockAfter = stockBefore + change;

  // The rule: stock never becomes negative.
  if (stockAfter < 0) {
    throw new Error(
      `Stock cannot go below 0. ${product.name} has ${stockBefore} in stock.`
    );
  }

  product.stock = stockAfter;
  saveData(STORAGE_KEYS.PRODUCTS, products);

  const history = getData(STORAGE_KEYS.STOCK_HISTORY);
  history.push({
    id: generateId("SH"),
    productId: product.id,
    productName: product.name,
    change: change,
    stockBefore: stockBefore,
    stockAfter: stockAfter,
    reason: reason,
    createdAt: new Date().toISOString(),
  });
  saveData(STORAGE_KEYS.STOCK_HISTORY, history);

  return product;
}

// Manual adjustment from the Inventory page.
// type is "increase" or "decrease", quantity is a positive whole number.
export function adjustStock(productId, type, quantity, reason) {
  if (type !== "increase" && type !== "decrease") {
    throw new Error("Choose increase or decrease.");
  }

  const amount = Number(quantity);
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error("Quantity must be a whole number greater than 0.");
  }

  const cleanReason = (reason || "").trim() || "Manual adjustment";
  const change = type === "increase" ? amount : -amount;

  const product = changeStock(productId, change, cleanReason);

  const word = type === "increase" ? "increased" : "decreased";
  const signedChange = type === "increase" ? `+${amount}` : `-${amount}`;
  logActivity(`Stock ${word}: ${product.name} ${signedChange} (${cleanReason})`);

  return product;
}

// Change the low-stock threshold of one product.
export function setThreshold(productId, value) {
  const threshold = value === "" ? NaN : Number(value);
  if (!Number.isInteger(threshold) || threshold < 0) {
    throw new Error("Low-stock threshold must be a whole number, 0 or more.");
  }

  const products = getProducts();
  const product = products.find((item) => item.id === productId);
  if (!product) {
    throw new Error("Product not found.");
  }

  if (product.lowStockThreshold === threshold) {
    return product; // nothing changed, so nothing to save or log
  }

  const oldThreshold = product.lowStockThreshold;
  product.lowStockThreshold = threshold;
  saveData(STORAGE_KEYS.PRODUCTS, products);

  logActivity(
    `Low-stock threshold changed: ${product.name} from ${oldThreshold} to ${threshold}`
  );
  return product;
}

// ---------- Low-stock alerts ----------

// The products that need attention: out of stock, and low on stock.
export function getStockAlerts() {
  const out = getInventory("out");
  const low = getInventory("low");
  return { out, low, total: out.length + low.length };
}

// A warning sentence for one product, or "" when its stock is fine.
// Pages show it after an action that lowers the stock.
export function getStockWarning(product) {
  const status = getStockStatus(product);

  if (status === "out") {
    return `${product.name} is now out of stock.`;
  }
  if (status === "low") {
    return `${product.name} is low on stock: ${product.stock} left (threshold ${product.lowStockThreshold}).`;
  }
  return "";
}
