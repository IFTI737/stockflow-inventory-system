import { initApp } from "../../shared/app.js";
import { updateStockAlerts } from "../../shared/alerts.js";
import { createCell, createStatusCell, createOrderStatusCell } from "../../shared/ui.js";
import { formatDateTime, formatPrice } from "../../shared/format.js";
import { getStockStatus } from "../../logic/products.logic.js";
import { getDashboardStats } from "../../logic/dashboard.logic.js";

initApp("dashboard", "");
showDashboard();

function showDashboard() {
  const stats = getDashboardStats();

  document.getElementById("stat-products").textContent = stats.totalProducts;
  document.getElementById("stat-orders").textContent = stats.totalOrders;
  document.getElementById("stat-revenue").textContent = formatPrice(stats.totalRevenue);
  document.getElementById("stat-low").textContent = stats.lowStockProducts.length;

  showRows("recent", stats.recentOrders.map(createRecentOrderRow));
  showRows("top", stats.topSelling.map(createTopSellingRow));
  showRows("low", stats.lowStockProducts.map(createLowStockRow));
  updateStockAlerts();
}

// Show the rows in a table, or the empty message when there are no rows.
// name is "recent", "top" or "low": the start of the element IDs in the HTML.
function showRows(name, rows) {
  const body = document.getElementById(`${name}-body`);
  const empty = document.getElementById(`${name}-empty`);
  const wrapper = document.getElementById(`${name}-wrapper`);

  body.innerHTML = "";
  rows.forEach((row) => body.append(row));

  empty.hidden = rows.length > 0;
  wrapper.hidden = rows.length === 0;
}

function createRecentOrderRow(order) {
  const row = document.createElement("tr");
  row.append(
    createCell(order.id),
    createCell(order.customerName),
    createCell(formatDateTime(order.createdAt)),
    createCell(formatPrice(order.total), "number-column"),
    createOrderStatusCell(order.status)
  );
  return row;
}

function createTopSellingRow(item) {
  const row = document.createElement("tr");
  row.append(
    createCell(item.name),
    createCell(String(item.quantity), "number-column")
  );
  return row;
}

function createLowStockRow(product) {
  const row = document.createElement("tr");
  row.append(
    createCell(product.sku),
    createCell(product.name),
    createCell(String(product.stock), "number-column"),
    createCell(String(product.lowStockThreshold), "number-column"),
    createStatusCell(getStockStatus(product))
  );
  return row;
}
