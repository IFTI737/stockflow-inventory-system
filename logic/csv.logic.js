// CSV export and import.
// Export: turn products or orders into CSV text (the page downloads it).
// Import: read CSV text and add every valid row as a product.

import { addProduct, getStockStatus } from "./products.logic.js";
import { logActivity } from "./activity.logic.js";

// ---------- Export ----------

// One CSV value. If it has a comma, a quote or a new line, wrap it in quotes
// and write each quote as two quotes.  Example: 15" Stand, Black -> "15"" Stand, Black"
function toCsvValue(value) {
  const text = String(value ?? "");
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

// The saved dates are in UTC. Show them in the user's own time: "2026-12-04 21:30".
function toLocalDateTime(isoDate) {
  const date = new Date(isoDate);
  const pad = (number) => String(number).padStart(2, "0");

  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

// Excel turns a value like 2026-12-04 into a real date and shows ######## when the
// column is narrow. A formula that returns text, ="2026-12-04", stays as plain text,
// so Excel shows it as it is. (The CSV value becomes "=""2026-12-04""" after quoting.)
function toExcelText(text) {
  return `="${text}"`;
}

// headers: a list of names. rows: a list of lists of values.
function buildCsv(headers, rows) {
  return [headers, ...rows]
    .map((row) => row.map(toCsvValue).join(","))
    .join("\r\n");
}

// These column names are the same ones the import expects.
export function productsToCsv(products) {
  const headers = ["SKU", "Name", "Category", "Price", "Stock", "LowStockThreshold"];
  const rows = products.map((product) => [
    product.sku,
    product.name,
    product.category,
    product.price.toFixed(2),
    product.stock,
    product.lowStockThreshold,
  ]);
  return buildCsv(headers, rows);
}

export function ordersToCsv(orders) {
  // The date is the last column, so its text can spread into the empty cell on the right.
  const headers = ["Order ID", "Customer", "Status", "Items", "Total", "Date"];
  const rows = orders.map((order) => {
    // "Wireless Mouse x2; USB-C Cable x3"
    const items = order.items
      .map((item) => `${item.name} x${item.quantity}`)
      .join("; ");

    return [
      order.id,
      order.customerName,
      order.status,
      items,
      order.total.toFixed(2),
      toExcelText(toLocalDateTime(order.createdAt).slice(0, 10)), // only the date: 2026-12-04
    ];
  });
  return buildCsv(headers, rows);
}

// The stock table with its status. Filter the list first for a low-stock report.
export function inventoryToCsv(products) {
  const statusNames = { ok: "In stock", low: "Low stock", out: "Out of stock" };
  const headers = ["SKU", "Name", "Stock", "LowStockThreshold", "Status"];
  const rows = products.map((product) => [
    product.sku,
    product.name,
    product.stock,
    product.lowStockThreshold,
    statusNames[getStockStatus(product)],
  ]);
  return buildCsv(headers, rows);
}

export function stockHistoryToCsv(history) {
  const headers = ["Product", "Change", "StockBefore", "StockAfter", "Reason", "Date"];
  const rows = history.map((record) => [
    record.productName,
    record.change > 0 ? `+${record.change}` : record.change, // +20 or -5
    record.stockBefore,
    record.stockAfter,
    record.reason,
    toExcelText(toLocalDateTime(record.createdAt)),
  ]);
  return buildCsv(headers, rows);
}

export function activityToCsv(activities) {
  const headers = ["Description", "Time"];
  const rows = activities.map((activity) => [
    activity.description,
    toExcelText(toLocalDateTime(activity.createdAt)),
  ]);
  return buildCsv(headers, rows);
}

// ---------- Import ----------

// Split CSV text into a list of rows, and each row into a list of values.
// We go through the text one character at a time and remember if we are
// inside quotes, because a comma inside quotes is part of the value.
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let value = "";
  let insideQuotes = false;

  text = text.replace(/^﻿/, ""); // Excel adds an invisible mark at the start

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (insideQuotes) {
      if (char === '"' && text[i + 1] === '"') {
        value += '"'; // two quotes inside quotes = one quote
        i++;
      } else if (char === '"') {
        insideQuotes = false;
      } else {
        value += char;
      }
    } else if (char === '"') {
      insideQuotes = true;
    } else if (char === ",") {
      row.push(value);
      value = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") {
        i++; // Windows line end is two characters
      }
      row.push(value);
      rows.push(row);
      row = [];
      value = "";
    } else {
      value += char;
    }
  }

  // The last line may have no line end
  if (value !== "" || row.length > 0) {
    row.push(value);
    rows.push(row);
  }

  return rows;
}

// "Low Stock Threshold", "low_stock_threshold" and "LowStockThreshold" all become "lowstockthreshold".
function simplifyHeader(header) {
  return header.toLowerCase().replace(/[^a-z]/g, "");
}

const requiredColumns = {
  sku: "SKU",
  name: "Name",
  category: "Category",
  price: "Price",
  stock: "Stock",
  lowstockthreshold: "LowStockThreshold",
};

// Add every valid row as a product. A bad row is skipped and explained.
// Each row goes through addProduct(), so it gets the same checks as the Add Product form.
// Returns { added: 3, errors: ["Row 4: Price must be ...", ...] }
export function importProductsFromCsv(text) {
  const rows = parseCsv(text);
  if (rows.length === 0) {
    throw new Error("The file is empty.");
  }

  const headers = rows[0].map(simplifyHeader);
  const missing = [];
  for (const key in requiredColumns) {
    if (!headers.includes(key)) {
      missing.push(requiredColumns[key]);
    }
  }
  if (missing.length > 0) {
    throw new Error(`Missing column: ${missing.join(", ")}. The first line must have all of: SKU, Name, Category, Price, Stock, LowStockThreshold.`);
  }

  let added = 0;
  const errors = [];

  // Row 1 is the header, so the first product is row 2 (same as in Excel).
  for (let i = 1; i < rows.length; i++) {
    const cells = rows[i];
    const isBlankLine = cells.every((cell) => cell.trim() === "");
    if (isBlankLine) {
      continue;
    }

    // Match each value with its column name: { sku: "WM-001", name: "...", ... }
    const data = {};
    headers.forEach((header, index) => {
      data[header] = cells[index] ?? "";
    });

    try {
      addProduct({
        name: data.name,
        sku: data.sku,
        category: data.category,
        price: data.price,
        stock: data.stock,
        lowStockThreshold: data.lowstockthreshold,
      });
      added += 1;
    } catch (error) {
      errors.push(`Row ${i + 1}: ${error.message}`);
    }
  }

  if (added > 0 || errors.length > 0) {
    logActivity(`Products imported from CSV: ${added} added, ${errors.length} skipped`);
  }

  return { added, errors };
}
