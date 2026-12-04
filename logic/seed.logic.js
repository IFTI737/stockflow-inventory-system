// Sample data for first start.
// This file is only a starting copy. The app never changes it.
// After the first load, all data lives in localStorage.

import { STORAGE_KEYS, getData, saveData } from "./storage.logic.js";

// Stock below already includes the quantities of the non-cancelled orders.
const seedProducts = [
  { id: "P-1", name: "Wireless Mouse", sku: "WM-001", category: "Accessories", price: 15, stock: 48, lowStockThreshold: 10 },
  { id: "P-2", name: "Mechanical Keyboard", sku: "KB-002", category: "Accessories", price: 45, stock: 29, lowStockThreshold: 8 },
  { id: "P-3", name: "Laptop Stand", sku: "LS-003", category: "Accessories", price: 25, stock: 20, lowStockThreshold: 5 },
  { id: "P-4", name: "Bluetooth Headphones", sku: "HP-004", category: "Audio", price: 60, stock: 24, lowStockThreshold: 5 },
  { id: "P-5", name: "USB Speaker", sku: "SP-005", category: "Audio", price: 20, stock: 10, lowStockThreshold: 10 }, // low stock
  { id: "P-6", name: "HD Webcam", sku: "WC-006", category: "Accessories", price: 35, stock: 0, lowStockThreshold: 5 }, // out of stock
  { id: "P-7", name: "USB Flash Drive 64GB", sku: "FD-007", category: "Storage", price: 10, stock: 38, lowStockThreshold: 10 },
  { id: "P-8", name: "External SSD 500GB", sku: "SD-008", category: "Storage", price: 70, stock: 14, lowStockThreshold: 5 },
  { id: "P-9", name: "HDMI Cable", sku: "HC-009", category: "Cables", price: 8, stock: 8, lowStockThreshold: 10 }, // low stock
  { id: "P-10", name: "USB-C Cable", sku: "UC-010", category: "Cables", price: 6, stock: 37, lowStockThreshold: 15 },
];

// Each item keeps a copy of the product name and price,
// so an old order stays correct even if the product changes later.
const seedOrders = [
  {
    id: "ORD-1001",
    customerName: "Rahim Uddin",
    status: "Completed",
    items: [
      { productId: "P-1", name: "Wireless Mouse", price: 15, quantity: 2 },
      { productId: "P-2", name: "Mechanical Keyboard", price: 45, quantity: 1 },
    ],
    total: 75,
    createdAt: "2026-12-01T10:30:00.000Z",
  },
  {
    id: "ORD-1002",
    customerName: "Nusrat Jahan",
    status: "Completed",
    items: [
      { productId: "P-4", name: "Bluetooth Headphones", price: 60, quantity: 1 },
      { productId: "P-10", name: "USB-C Cable", price: 6, quantity: 3 },
    ],
    total: 78,
    createdAt: "2026-12-02T14:15:00.000Z",
  },
  {
    id: "ORD-1003",
    customerName: "Karim Hossain",
    status: "Processing",
    items: [
      { productId: "P-8", name: "External SSD 500GB", price: 70, quantity: 1 },
      { productId: "P-7", name: "USB Flash Drive 64GB", price: 10, quantity: 2 },
    ],
    total: 90,
    createdAt: "2026-12-03T09:45:00.000Z",
  },
  {
    id: "ORD-1004",
    customerName: "Sadia Islam",
    status: "Pending",
    items: [
      { productId: "P-5", name: "USB Speaker", price: 20, quantity: 2 },
      { productId: "P-9", name: "HDMI Cable", price: 8, quantity: 2 },
    ],
    total: 56,
    createdAt: "2026-12-04T11:20:00.000Z",
  },
  {
    // Cancelled: its stock was given back, so it is not counted in the stock above.
    id: "ORD-1005",
    customerName: "Tanvir Ahmed",
    status: "Cancelled",
    items: [
      { productId: "P-3", name: "Laptop Stand", price: 25, quantity: 1 },
      { productId: "P-1", name: "Wireless Mouse", price: 15, quantity: 1 },
    ],
    total: 40,
    createdAt: "2026-12-04T12:05:00.000Z",
  },
];

const seedStockHistory = [
  { id: "SH-1", productId: "P-1", productName: "Wireless Mouse", change: 20, stockBefore: 30, stockAfter: 50, reason: "New shipment received", createdAt: "2026-12-01T09:10:00.000Z" },
  { id: "SH-2", productId: "P-6", productName: "HD Webcam", change: -5, stockBefore: 5, stockAfter: 0, reason: "Damaged stock removed", createdAt: "2026-12-02T16:40:00.000Z" },
];

const seedActivityLog = [
  { id: "LOG-1", description: "Product created: Wireless Mouse (WM-001)", createdAt: "2026-12-01T09:00:00.000Z" },
  { id: "LOG-2", description: "Product created: Mechanical Keyboard (KB-002)", createdAt: "2026-12-01T09:05:00.000Z" },
  { id: "LOG-3", description: "Stock increased: Wireless Mouse +20 (New shipment received)", createdAt: "2026-12-01T09:10:00.000Z" },
  { id: "LOG-4", description: "Order created: ORD-1001 for Rahim Uddin", createdAt: "2026-12-01T10:30:00.000Z" },
  { id: "LOG-5", description: "Order status changed: ORD-1001 from Pending to Completed", createdAt: "2026-12-01T15:00:00.000Z" },
  { id: "LOG-6", description: "Stock decreased: HD Webcam -5 (Damaged stock removed)", createdAt: "2026-12-02T16:40:00.000Z" },
  { id: "LOG-7", description: "Order created: ORD-1005 for Tanvir Ahmed", createdAt: "2026-12-04T11:55:00.000Z" },
  { id: "LOG-8", description: "Order cancelled: ORD-1005 (stock restored)", createdAt: "2026-12-04T12:05:00.000Z" },
];

// Counters continue after the sample data, so new IDs never repeat a seed ID.
const seedCounters = { P: 10, ORD: 1005, SH: 2, LOG: 8 };

// Copy all sample data into localStorage.
export function loadSeedData() {
  saveData(STORAGE_KEYS.PRODUCTS, seedProducts);
  saveData(STORAGE_KEYS.ORDERS, seedOrders);
  saveData(STORAGE_KEYS.STOCK_HISTORY, seedStockHistory);
  saveData(STORAGE_KEYS.ACTIVITY_LOG, seedActivityLog);
  saveData(STORAGE_KEYS.ID_COUNTERS, seedCounters);
}

// First visit only: if nothing is saved yet, load the sample data.
// If the user later deletes every product, the saved list is [] (not missing),
// so the sample data does not come back by itself.
export function loadSeedDataIfEmpty() {
  const savedProducts = getData(STORAGE_KEYS.PRODUCTS, null);
  if (savedProducts === null) {
    loadSeedData();
  }
}

// For the "Reset sample data" button: wipe our data and load the sample again.
export function resetSampleData() {
  Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
  loadSeedData();
}
