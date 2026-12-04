// Storage helpers.
// This is the ONLY file that talks to localStorage directly.
// Every other file uses getData(), saveData() and generateId().

// All localStorage key names in one place, so we never mistype them.
export const STORAGE_KEYS = {
  PRODUCTS: "products",
  ORDERS: "orders",
  STOCK_HISTORY: "stockHistory",
  ACTIVITY_LOG: "activityLog",
  ID_COUNTERS: "idCounters",
};

// The chosen theme ("light" or "dark"). It is not in STORAGE_KEYS on purpose,
// so resetting the sample data does not change the theme.
export const THEME_KEY = "theme";

// Read data by key (like "SELECT * FROM table").
// If nothing is saved yet, or the saved text is broken, return the fallback.
export function getData(key, fallback = []) {
  const text = localStorage.getItem(key);
  if (text === null) {
    return fallback;
  }

  try {
    return JSON.parse(text);
  } catch (error) {
    return fallback;
  }
}

// Save data under a key. localStorage only stores text, so we convert first.
export function saveData(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

// Make a unique ID like "P-1", "P-2", "ORD-1".
// Each prefix has its own counter saved in localStorage.
// The counter only goes up, so an ID is never used twice, even after a delete.
export function generateId(prefix) {
  const counters = getData(STORAGE_KEYS.ID_COUNTERS, {});

  counters[prefix] = (counters[prefix] || 0) + 1;
  saveData(STORAGE_KEYS.ID_COUNTERS, counters);

  return `${prefix}-${counters[prefix]}`;
}
