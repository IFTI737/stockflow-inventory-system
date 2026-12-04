// Small UI helpers shared by all pages: toast messages and a confirm dialog.

// Show a small message in the top-right corner. It disappears after 3 seconds.
// type is "success" or "error".
export function showToast(message, type = "success") {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    document.body.append(container);
  }

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.append(toast);

  setTimeout(() => toast.remove(), 3000);
}

// Ask "are you sure?" before a destructive action.
// Returns a Promise: true if the user clicks the confirm button, false otherwise.
// Use it like:  const ok = await confirmAction("Delete this?");
export function confirmAction(message, confirmLabel = "Delete") {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "confirm-dialog";

    const text = document.createElement("p");
    text.textContent = message;

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.className = "btn btn-secondary";
    cancelButton.textContent = "Cancel";

    const confirmButton = document.createElement("button");
    confirmButton.type = "button";
    confirmButton.className = "btn btn-danger";
    confirmButton.textContent = confirmLabel;

    const buttons = document.createElement("div");
    buttons.className = "dialog-buttons";
    buttons.append(cancelButton, confirmButton);

    dialog.append(text, buttons);
    document.body.append(dialog);

    // Close the dialog, remove it from the page, and give the answer.
    function finish(answer) {
      dialog.close();
      dialog.remove();
      resolve(answer);
    }

    cancelButton.addEventListener("click", () => finish(false));
    confirmButton.addEventListener("click", () => finish(true));
    // The Esc key counts as "cancel".
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      finish(false);
    });

    dialog.showModal();
  });
}
