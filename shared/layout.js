// Shared layout code. Every page calls renderSidebar() first.
// "root" is the path from the current page back to the project root:
//   home page (index.html)          -> ""
//   pages/products/index.html etc.  -> "../../"

import { getSavedTheme, toggleTheme } from "./theme.js";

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
      return `<a href="${root}${link.path}" class="${activeClass}">${link.label}</a>`;
    })
    .join("");

  document.getElementById("sidebar").innerHTML = `
    <div class="sidebar-top">
      <h2>StockFlow</h2>
      <button type="button" id="theme-button" class="theme-button"></button>
    </div>
    ${items}`;

  const themeButton = document.getElementById("theme-button");
  showThemeLabel(themeButton);

  themeButton.addEventListener("click", () => {
    toggleTheme();
    showThemeLabel(themeButton);
  });
}

// The button shows the theme you will get when you click it.
function showThemeLabel(button) {
  const isDark = getSavedTheme() === "dark";
  button.textContent = isDark ? "Light" : "Dark";
  button.title = isDark ? "Switch to light mode" : "Switch to dark mode";
}
