import { initApp } from "../../shared/app.js";
import { formatDateTime } from "../../shared/format.js";
import { showToast, downloadCsv } from "../../shared/ui.js";
import { getActivities } from "../../logic/activity.logic.js";
import { activityToCsv } from "../../logic/csv.logic.js";

initApp("activity", "../../");
showActivities();

document.getElementById("export-button").addEventListener("click", handleExport);

// Read the log and draw it as table rows.
function showActivities() {
  const activities = getActivities();

  const loadingState = document.getElementById("loading-state");
  const emptyState = document.getElementById("empty-state");
  const tableWrapper = document.getElementById("table-wrapper");
  const tableBody = document.getElementById("activity-body");

  loadingState.hidden = true;
  tableBody.innerHTML = "";

  // Nothing saved yet: show the empty state and stop.
  if (activities.length === 0) {
    emptyState.hidden = false;
    tableWrapper.hidden = true;
    return;
  }

  emptyState.hidden = true;
  tableWrapper.hidden = false;

  activities.forEach((activity) => {
    const row = document.createElement("tr");

    const timeCell = document.createElement("td");
    timeCell.textContent = formatDateTime(activity.createdAt);

    // textContent (not innerHTML), so names with symbols can never break the page
    const descriptionCell = document.createElement("td");
    descriptionCell.textContent = activity.description;

    row.append(timeCell, descriptionCell);
    tableBody.append(row);
  });
}

// Export the whole log, newest first.
function handleExport() {
  const activities = getActivities();
  if (activities.length === 0) {
    showToast("There is no activity to export.", "error");
    return;
  }

  downloadCsv("activity-log", activityToCsv(activities));
  showToast(`Exported ${activities.length} log entries.`);
}
