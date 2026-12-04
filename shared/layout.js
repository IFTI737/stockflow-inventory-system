// Shared layout code. Every page calls renderSidebar() first.
// "root" is the path from the current page back to the project root:
//   home page (index.html)          -> ""
//   pages/products/index.html etc.  -> "../../"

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

  document.getElementById("sidebar").innerHTML = `<h2>StockFlow</h2>${items}`;
}
