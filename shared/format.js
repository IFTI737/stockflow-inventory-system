// Small helpers to show data in a readable way.

// "2026-12-04T13:20:00.000Z" -> "Dec 4, 2026, 7:20 PM" (in the viewer's time zone)
export function formatDateTime(isoString) {
  return new Date(isoString).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// 15 -> "$15.00"
export function formatPrice(price) {
  return "$" + Number(price).toFixed(2);
}
