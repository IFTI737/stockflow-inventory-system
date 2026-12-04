// Dashboard numbers. Everything is calculated from the saved data each time,
// nothing is stored. Only Completed orders count as sales.

import { getProducts } from "./products.logic.js";
import { getOrders } from "./orders.logic.js";

export function getDashboardStats() {
  const products = getProducts();
  const orders = getOrders(); // newest first

  return {
    totalProducts: products.length,
    totalOrders: orders.length,
    totalRevenue: calculateRevenue(orders),
    lowStockProducts: getLowStockProducts(products),
    recentOrders: orders.slice(0, 5),
    topSelling: getTopSelling(orders),
  };
}

// Revenue = the total of the Completed orders.
// Pending and Processing orders are not paid yet, and Cancelled orders never count.
function calculateRevenue(orders) {
  let revenue = 0;

  orders.forEach((order) => {
    if (order.status === "Completed") {
      revenue += order.total;
    }
  });

  return Math.round(revenue * 100) / 100;
}

// Products at or below their threshold. A product with 0 stock is below it too.
function getLowStockProducts(products) {
  return products.filter((product) => product.stock <= product.lowStockThreshold);
}

// The 5 products with the most units sold in Completed orders.
function getTopSelling(orders) {
  const sold = {}; // productId -> { name, quantity }

  orders.forEach((order) => {
    if (order.status !== "Completed") {
      return; // skip this order
    }

    order.items.forEach((item) => {
      if (!sold[item.productId]) {
        sold[item.productId] = { name: item.name, quantity: 0 };
      }
      sold[item.productId].quantity += item.quantity;
    });
  });

  // Turn the object into a list, biggest quantity first.
  const list = Object.values(sold);
  list.sort((a, b) => b.quantity - a.quantity);
  return list.slice(0, 5);
}
