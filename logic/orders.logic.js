// Order rules: create, view, search, change status and cancel.
//
// Business rules:
//  1. Creating an order reduces the stock of its products.
//  2. An order is not created if any product has not enough stock.
//  3. Cancelling an order gives its stock back.
//  4. Cancelling the same order again does not give the stock back again.
//  5. A completed order cannot be moved back to Pending.

import { STORAGE_KEYS, getData, saveData, generateId } from "./storage.logic.js";
import { logActivity } from "./activity.logic.js";
import { getProductById } from "./products.logic.js";
import { changeStock } from "./inventory.logic.js";

export const ORDER_STATUSES = ["Pending", "Processing", "Completed", "Cancelled"];

// Which statuses an order can move to from each status.
// Completed and Cancelled are final: nothing can follow them.
const allowedMoves = {
  Pending: ["Processing", "Completed", "Cancelled"],
  Processing: ["Completed", "Cancelled"],
  Completed: [],
  Cancelled: [],
};

// ---------- Reading ----------

// All orders, newest first.
export function getOrders() {
  const orders = getData(STORAGE_KEYS.ORDERS);

  // New orders are added at the end, so reversing puts the newest first.
  return [...orders].reverse();
}

export function getOrderById(id) {
  return getData(STORAGE_KEYS.ORDERS).find((order) => order.id === id);
}

// The statuses the order can move to (for the status dropdown).
export function getNextStatuses(order) {
  return allowedMoves[order.status];
}

// options: { text, status }
//   text    searches the order ID and the customer name
//   status  "all" or one of the order statuses
export function getFilteredOrders(options = {}) {
  const { text = "", status = "all" } = options;
  let orders = getOrders();

  const search = text.trim().toLowerCase();
  if (search !== "") {
    orders = orders.filter(
      (order) =>
        order.id.toLowerCase().includes(search) ||
        order.customerName.toLowerCase().includes(search)
    );
  }

  if (status !== "all") {
    orders = orders.filter((order) => order.status === status);
  }

  return orders;
}

// ---------- Create ----------

// items is a list like [{ productId: "P-1", quantity: 2 }, ...]
export function createOrder(customerName, items) {
  const name = (customerName || "").trim();
  if (name === "") {
    throw new Error("Customer name is required.");
  }
  if (!items || items.length === 0) {
    throw new Error("Add at least one product to the order.");
  }

  // Step 1: check every line BEFORE changing anything.
  // If one line is wrong, we throw an error here, so nothing is changed
  // and no order is created.
  const orderItems = [];
  items.forEach((item) => {
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("Each quantity must be a whole number greater than 0.");
    }

    const product = getProductById(item.productId);
    if (!product) {
      throw new Error("One of the products no longer exists.");
    }

    const alreadyAdded = orderItems.some((line) => line.productId === product.id);
    if (alreadyAdded) {
      throw new Error(`${product.name} is added twice. Use one line per product.`);
    }

    if (product.stock < quantity) {
      throw new Error(
        `Not enough stock for ${product.name}. Available: ${product.stock}, requested: ${quantity}.`
      );
    }

    // Keep a copy of the name and price, so the order stays correct later.
    orderItems.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      quantity: quantity,
    });
  });

  // Step 2: everything is fine, so create the order and reduce the stock.
  const order = {
    id: generateId("ORD"),
    customerName: name,
    status: "Pending",
    items: orderItems,
    total: calculateTotal(orderItems),
    createdAt: new Date().toISOString(),
  };

  orderItems.forEach((item) => {
    changeStock(item.productId, -item.quantity, `Order ${order.id} created`);
  });

  const orders = getData(STORAGE_KEYS.ORDERS);
  orders.push(order);
  saveData(STORAGE_KEYS.ORDERS, orders);

  logActivity(`Order created: ${order.id} for ${order.customerName}`);
  return order;
}

// Add up price x quantity. Rounded to cents, to avoid results like 0.30000000000000004.
function calculateTotal(items) {
  let total = 0;
  items.forEach((item) => {
    total += item.price * item.quantity;
  });
  return Math.round(total * 100) / 100;
}

// ---------- Status and cancel ----------

// Return an error text if the order cannot move to newStatus, or "" if it can.
function getMoveError(fromStatus, newStatus) {
  if (allowedMoves[fromStatus].includes(newStatus)) {
    return "";
  }
  if (fromStatus === "Completed") {
    return `A completed order cannot be moved back to ${newStatus}.`;
  }
  if (fromStatus === "Cancelled") {
    return "This order is already cancelled.";
  }
  return `An order cannot move from ${fromStatus} to ${newStatus}.`;
}

export function updateOrderStatus(orderId, newStatus) {
  if (!ORDER_STATUSES.includes(newStatus)) {
    throw new Error("Unknown order status.");
  }

  // Cancelling must also give the stock back, so it has its own function.
  if (newStatus === "Cancelled") {
    return cancelOrder(orderId);
  }

  const orders = getData(STORAGE_KEYS.ORDERS);
  const order = orders.find((item) => item.id === orderId);
  if (!order) {
    throw new Error("Order not found.");
  }

  const error = getMoveError(order.status, newStatus);
  if (error !== "") {
    throw new Error(error);
  }

  const oldStatus = order.status;
  order.status = newStatus;
  saveData(STORAGE_KEYS.ORDERS, orders);

  logActivity(
    `Order status changed: ${order.id} from ${oldStatus} to ${newStatus}`
  );
  return order;
}

export function cancelOrder(orderId) {
  const orders = getData(STORAGE_KEYS.ORDERS);
  const order = orders.find((item) => item.id === orderId);
  if (!order) {
    throw new Error("Order not found.");
  }

  // This check is what stops the stock from being given back twice:
  // a Cancelled order cannot be cancelled again.
  const error = getMoveError(order.status, "Cancelled");
  if (error !== "") {
    throw new Error(error);
  }

  // Give the stock back. If a product was deleted since the order, skip it.
  order.items.forEach((item) => {
    if (getProductById(item.productId)) {
      changeStock(item.productId, item.quantity, `Order ${order.id} cancelled`);
    }
  });

  order.status = "Cancelled";
  saveData(STORAGE_KEYS.ORDERS, orders);

  logActivity(`Order cancelled: ${order.id} (stock restored)`);
  return order;
}
