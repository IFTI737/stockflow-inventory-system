// Activity log.
// Every logic file that changes data calls logActivity() after the action succeeds.
// The Activity Log page only reads the entries with getActivities().

import { STORAGE_KEYS, getData, saveData, generateId } from "./storage.logic.js";

// Add one entry to the log. The ID and the time are added automatically.
export function logActivity(description) {
  const activities = getData(STORAGE_KEYS.ACTIVITY_LOG);

  const activity = {
    id: generateId("LOG"),
    description: description,
    createdAt: new Date().toISOString(),
  };

  activities.push(activity);
  saveData(STORAGE_KEYS.ACTIVITY_LOG, activities);

  return activity;
}

// Return all entries, newest first.
export function getActivities() {
  const activities = getData(STORAGE_KEYS.ACTIVITY_LOG);

  // Copy the list first, so sorting does not change the saved order.
  // New entries are added at the end, so reverse first. If two entries have
  // the same time, the one added later then stays first.
  return [...activities]
    .reverse()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}
