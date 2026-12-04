// Shared layout code. Every page calls renderSidebar() first.
// "root" is the path from the current page back to the project root:
//   home page (index.html)          -> ""
//   pages/products/index.html etc.  -> "../../"

import { getSavedTheme, toggleTheme } from "./theme.js";
import { updateStockAlerts } from "./alerts.js";
import { confirmAction } from "./ui.js";
import { resetSampleData } from "../logic/seed.logic.js";

const links = [
  { key: "dashboard", label: "Dashboard", path: "index.html" },
  { key: "products", label: "Products", path: "pages/products/" },
  { key: "inventory", label: "Inventory", path: "pages/inventory/" },
  { key: "orders", label: "Orders", path: "pages/orders/" },
  { key: "activity", label: "Activity Log", path: "pages/activity/" },
];

export function renderSidebar(activeKey, root) {
  const items = links
    .map((link) => {
      const activeClass = link.key === activeKey ? "active" : "";
      // The Inventory link also gets a small red number (filled by updateStockAlerts)
      const badge =
        link.key === "inventory"
          ? ' <span id="stock-badge" class="nav-badge" hidden></span>'
          : "";
      return `<a href="${root}${link.path}" class="${activeClass}">${link.label}${badge}</a>`;
    })
    .join("");

  document.getElementById("sidebar").innerHTML = `
    <div class="sidebar-top">
      <h2>StockFlow</h2>
      <button type="button" id="theme-button" class="theme-button"></button>
    </div>
    ${items}
    <button type="button" id="reset-button" class="reset-button">Reset sample data</button>`;

  const themeButton = document.getElementById("theme-button");
  showThemeLabel(themeButton);

  themeButton.addEventListener("click", () => {
    toggleTheme();
    showThemeLabel(themeButton);
  });

  document.getElementById("reset-button").addEventListener("click", handleReset);

  updateStockAlerts();
}

// Put the sample data back (after a confirmation), then reload the page.
function handleReset() {
  const confirmed = confirmAction(
    "Reset all data? Your products, orders, stock history and activity log will be replaced with the sample data."
  );
  if (!confirmed) {
    return;
  }

  resetSampleData();
  window.location.reload();
}

// The button shows the theme you will get when you click it.
function showThemeLabel(button) {
  const isDark = getSavedTheme() === "dark";
  button.textContent = isDark ? "Light" : "Dark";
  button.title = isDark ? "Switch to light mode" : "Switch to dark mode";
}
