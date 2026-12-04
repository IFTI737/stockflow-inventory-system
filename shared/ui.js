// Small UI helpers shared by all pages: toast messages and a confirm dialog.

// Show a small message in the top-right corner. It disappears after 3 seconds.
// type is "success" or "error".
export function showToast(message, type = "success") {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    document.body.append(container);
  }

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.append(toast);

  setTimeout(() => toast.remove(), 3000);
}

// Ask "are you sure?" before a destructive action.
// Returns true if the user clicks OK, false if the user clicks Cancel.
export function confirmAction(message) {
  return window.confirm(message);
}

// ---------- Table helpers ----------

// A table cell with plain text.
// textContent (not innerHTML), so names with symbols can never break the page.
export function createCell(text, className = "") {
  const cell = document.createElement("td");
  cell.textContent = text;
  cell.className = className;
  return cell;
}

const statusLabels = {
  ok: "In stock",
  low: "Low stock",
  out: "Out of stock",
};

// A table cell with a colored badge. status is "ok", "low" or "out".
export function createStatusCell(status) {
  const badge = document.createElement("span");
  badge.className = `badge badge-${status}`;
  badge.textContent = statusLabels[status];

  const cell = document.createElement("td");
  cell.append(badge);
  return cell;
}

// A colored badge for an order status: "Pending", "Processing", "Completed" or "Cancelled".
export function createOrderBadge(status) {
  const badge = document.createElement("span");
  badge.className = `badge badge-${status.toLowerCase()}`;
  badge.textContent = status;
  return badge;
}

// The same badge inside a table cell.
export function createOrderStatusCell(status) {
  const cell = document.createElement("td");
  cell.append(createOrderBadge(status));
  return cell;
}

// ---------- Download ----------

// Download CSV text as a file, for example "products-2026-12-04.csv".
// The browser makes a temporary file from the text and "clicks" a download link.
export function downloadCsv(name, text) {
  const today = new Date().toISOString().slice(0, 10);

  // "﻿" at the start makes Excel read the file as UTF-8
  const file = new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(file);

  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}-${today}.csv`;
  link.click();

  URL.revokeObjectURL(url);
}
