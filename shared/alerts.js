// Low-stock alerts on the page:
//   - a red number on the Inventory link in the sidebar (every page)
//   - an alert box with the product names (only on pages that have #stock-alert)
// Call updateStockAlerts() again after anything that can change the stock.

import { getStockAlerts } from "../logic/inventory.logic.js";

export function updateStockAlerts() {
  const alerts = getStockAlerts();
  showBadge(alerts.total);
  showAlertBox(alerts);
}

function showBadge(total) {
  const badge = document.getElementById("stock-badge");
  if (!badge) {
    return;
  }

  badge.textContent = total;
  badge.hidden = total === 0;
}

function showAlertBox(alerts) {
  const box = document.getElementById("stock-alert");
  if (!box) {
    return; // this page has no alert box
  }

  box.innerHTML = "";
  box.hidden = alerts.total === 0;
  if (alerts.total === 0) {
    return;
  }

  const title = document.createElement("p");
  title.className = "alert-title";
  title.textContent = "Stock alert";
  box.append(title);

  if (alerts.out.length > 0) {
    box.append(createAlertLine("Out of stock", alerts.out, "alert-out", false));
  }
  if (alerts.low.length > 0) {
    box.append(createAlertLine("Low stock", alerts.low, "alert-low", true));
  }
}

// One line like "Low stock: USB Speaker (10 left), HDMI Cable (8 left)".
// Only the first 5 names are shown, so a long list does not fill the page.
function createAlertLine(label, products, className, showStock) {
  const names = products.slice(0, 5).map((product) => {
    return showStock ? `${product.name} (${product.stock} left)` : product.name;
  });

  let text = `${label}: ${names.join(", ")}`;
  if (products.length > 5) {
    text += ` and ${products.length - 5} more`;
  }

  const line = document.createElement("p");
  line.className = className;
  line.textContent = text;
  return line;
}
