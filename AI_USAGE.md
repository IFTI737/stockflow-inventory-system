# AI Usage

AI assistant used: Claude . I decide the architecture and the rules for each step, the AI writes the code, and I test and correct it before moving to the next step. Every step is committed separately.

## Step 1: Project architecture

**Prompt:** "I'm building StockFlow with vanilla JS and LocalStorage. Here is the structure I want: a `logic/` folder for the rules, a `pages/` folder with one folder per page (its own `index.html`, JS and CSS), and a `shared/` folder for the sidebar and common styles. Use simple functions, no OOP, so I can explain every file in the interview."

**AI output used:** sidebar renderer in `shared/layout.js`, the page shells.

**My changes:** AI first proposed one HTML page rendered by JS; I changed it to one HTML file per page. I also changed the file naming to `.logic.js` / `.page.js`.

**How I tested:** served locally, opened all 5 pages, checked the sidebar highlight and the console.

## Step 2: Storage helpers and ID generator

**Prompt:** "Here is the logic I want for the data layer. One file, `logic/storage.logic.js`, is the only file that touches `localStorage`. `getData(key, fallback)` reads and gives the fallback if nothing is saved or the data is broken. `saveData(key, data)` saves. `generateId(prefix)` works like AUTO_INCREMENT: each prefix (`P`, `ORD`) has its own counter saved in localStorage, so IDs like `P-1` never repeat, even after a delete. Write it as simple functions with plain-English comments."

**AI output used:** `getData`, `saveData`, `generateId` and a `STORAGE_KEYS` object, so key names are never mistyped.

**My decisions:** I chose a saved counter over `crypto.randomUUID()` because IDs like `P-1` are short and easy to read and explain. I also required `getData` to return a fallback when data is missing or broken, so the app never crashes on bad data.

**How I tested:** In the browser console I called `generateId("P")` twice and got `P-1` and `P-2`, and `generateId("ORD")` started at `ORD-1`, so each prefix has its own counter. `saveData` and `getData` returned the same array, and `getData` on a missing key returned `[]`. After a page refresh, `generateId("P")` continued from the old counter (it returned `P-8`, after several runs), so the counter survives a refresh.

## Step 3: Sample data and first-load setup

**Prompt:** "Create the sample data for the first start. The shop sells electronics accessories: 10 products in 4 categories (2 low stock, 1 out of stock) and 5 orders with the statuses Pending, Processing, Completed and Cancelled. The stock must already match the non-cancelled orders. Load it only on the first visit, add a reset function, and set the ID counters after loading, so a new product gets `P-11` and not `P-1`."

**AI output used:** `seed.logic.js` (products, orders, stock history, activity log, counters) and `shared/app.js`, so the sample data loads from one place for every page.

**My decisions:** I approved the shop theme and the four order statuses. I chose to load the sample data only when nothing is saved yet, so deleting every product does not bring the sample data back by itself.

**How I tested:** The AI ran a script outside the browser that checked the order totals, that each order item matches a real product, that there are no duplicate SKUs or IDs, and that the next IDs are `P-11` and `ORD-1006`. In the browser I cleared localStorage, reloaded, and checked that all five keys (`products`, `orders`, `stockHistory`, `activityLog`, `idCounters`) were created. `generateId("ORD")` returned `ORD-1006`, so the counters continue after the sample data. After `resetSampleData()`, `idCounters` was back to `{"P":10,"ORD":1005,"SH":2,"LOG":8}`.

## Step 4: Activity log logic

**Prompt:** "The logic I want for the Activity Log: every logic function that changes data writes one entry after the action succeeds, and the description is built inside that function from the real values. An entry has an automatic ID, a description and a timestamp. Provide `logActivity(description)` and `getActivities()` (newest first). Keep it simple."

**AI output used:** `logActivity` (adds the entry with an ID from `generateId("LOG")` and the current time) and `getActivities` (returns a copy of the list, newest first).

**My decisions:** The log is written inside the logic files, not the pages, and only after an action succeeds, so a rejected action never creates an entry. I also chose to log product deletions and threshold changes, not only the actions listed in the assignment.

**How I tested:** In the browser console I called `logActivity("Test action")`. `getActivities()[0]` returned that entry first, with the ID `LOG-9` and the current time, and `getActivities().length` was `9`. After a page reload the length was still `9`, so the entry was saved. The AI also ran a script outside the browser that checked the newest-first order and that the saved list is not changed.

## Step 5: Activity Log page

**Prompt:** "Build the Activity Log page. It shows the entries from `getActivities()` in a table with the time and the description, with a loading state and an empty state. Add the shared table and message styles, and a helper that shows the date in a readable way. One HTML file with its own JS and CSS."

**AI output used:** the page in `pages/activity/`, the shared table and message styles in `shared/style.css`, and `formatDateTime()` in `shared/format.js`, which the orders and stock history pages will reuse.

**My decisions:** The rows are built with `textContent`, not `innerHTML`, so a product name with symbols can never break the page. The date helper is in a shared file, because several pages need it.

**How I tested:** The AI checked the page script and the helper for syntax errors, and checked that `formatDateTime("2026-12-04T13:20:00.000Z")` gives `Dec 4, 2026, 1:20 PM`. In the browser I opened the Activity Log page and checked that the entries show newest first with a readable date.

## Step 6: Products module (logic and page)

**Prompt:** "From here, write the logic and the page together, so I can test through the screen. The Products logic I want: validation (name, SKU and category required, price above 0, whole-number stock and threshold, unique SKU), add, edit, delete, search by name or SKU, a category filter, sorting by price or stock, and a log entry after every successful change. Editing must not change stock, because stock changes only in Inventory. The page has the table, an add/edit form, and a confirmation before delete."

**AI output used:** `products.logic.js`, the Products page, `shared/ui.js` (toast messages and a confirmation helper), and the shared button, form, badge and dialog styles with CSS color variables.

**My decisions:** Editing a product does not change its stock. Stock changes only happen in Inventory, so every change is kept in the stock history. The SKU is typed by the user, saved in uppercase, and must be unique, and a product is not counted as a duplicate of itself when it is edited.

**Incorrect AI code and how I handled it:** The AI's own automated check found a bug in the first `getActivities()`: when two log entries were saved in the same millisecond, the date sort kept the older entry first. The fix was first a reverse before the sort, and later I simplified it to a plain `reverse()`, because new entries are always added at the end. The checks pass with the simpler version.

**How I tested:** The AI ran an automated check on the product logic: valid and invalid input, duplicate SKUs on add and edit, that nothing is saved or logged when validation fails, that edit never changes stock, delete, and the search, filter and sort results. In the browser I tested the page: adding, editing and deleting products, the validation messages, the confirmation before delete, search, category filter and sorting.


## Step 7: Inventory module (logic and page)

**Prompt:** "The Inventory logic I want: view stock with a status filter (in stock, low stock, out of stock), manual increase and decrease with a reason, a low-stock threshold I can change, and a stock adjustment history. Stock must never become negative: if a decrease is too big, reject it and change nothing. Keep a low-level `changeStock()` that the order functions can reuse. Write the logic and the page together."

**AI output used:** `inventory.logic.js`, the Inventory page, and the shared table helpers `createCell()` and `createStatusCell()` in `shared/ui.js`, which the Products page now uses too.

**My decisions:** Stock is changed only here, and every change writes a history record. I kept `changeStock()` separate from `adjustStock()`: `changeStock()` only changes stock and writes the history, so the order functions can reuse it and write their own activity log entry. A decrease that would go below 0 is rejected, and nothing is saved, added to the history or logged.

**How I tested:** The AI ran an automated check on the inventory logic: the status filters, increase and decrease, the history record, the default reason, that stock never goes below 0 and nothing is written when a change is rejected, that going exactly to 0 is allowed, invalid quantities, thresholds, and that the status changes with the threshold. In the browser I tested the page: the status filter, increasing and decreasing stock, the history rows, the error when decreasing below 0, invalid quantities, changing a threshold, and that the Products page still works after the helper change.

## Step 8: Orders module (logic and page)

**Prompt:** "The Orders logic I want: an order has a customer and one or more product lines. Creating an order must reduce the stock. If any product has not enough stock, reject the whole order and change nothing. Cancelling an order must give the stock back, and cancelling the same order again must not give it back twice. A completed order cannot be moved back to Pending. Every action writes to the activity log. Write the logic and the page together, as simple code I can explain: plain loops and small functions, no clever tricks."

**AI output used:** `orders.logic.js` (create, status changes through a small table of allowed moves, cancel), the Orders page (list with search and filter, create dialog, details dialog) and the order status badges.

**My decisions:** The four statuses are Pending, Processing, Completed and Cancelled, and Completed and Cancelled are final. The stock of every line is checked before anything is changed, so a rejected order leaves no trace. A cancelled order cannot be cancelled again, and that check is what stops the stock from being restored twice. Each order keeps a copy of the product name and price.

**My changes to the AI's code:** The first version merged repeated product lines with an object and a `for...in` loop, added the total with `reduce`, and used a Promise-based confirm dialog with `async/await`. I said this was too hard to explain, so the AI replaced them: a product added twice is now rejected, the total uses a plain `forEach`, the confirmation uses the browser's `confirm()`, and the "newest first" lists use a simple `reverse()`. The automated checks were run again after the change.

**How I tested:** The AI ran 52 automated checks on the logic: creating an order reduces the stock, a rejected order changes nothing (also when only one of several lines is short), cancelling restores the stock exactly once, cancelling again is rejected, a completed order cannot go back to Pending or be cancelled, the status moves, search and filter, the activity log and history entries, and the newest-first order.


## Step 9: Dashboard (logic and page)

**Prompt:** "The Dashboard logic I want: show total products, total orders, total revenue, the low-stock products, the 5 most recent orders and the top-selling products. Money is only real when an order is Completed, so only Completed orders count as sales, in the revenue and in the top-selling list. A Pending order has not paid yet. Write the logic and the page together, as simple code I can explain: plain loops and small functions, no clever tricks."

**AI output used:** `dashboard.logic.js` (`getDashboardStats` with small helper functions for revenue, low stock and top-selling), the Dashboard page in the root `index.html` with its own CSS and script, four stat cards, and three sections: recent orders, top-selling products and low-stock products, each with an empty message.

**My decisions:** I asked the AI to count revenue and top-selling from Completed orders only, because a Pending order has not paid yet. The AI first counted all orders except Cancelled, so I corrected it. Low-stock products include products with 0 stock, because 0 is also below the threshold. Total orders counts every order, also the cancelled ones.

**How I tested:** The AI ran 16 automated checks on the sample data: 10 products, 5 orders, revenue of $153.00, 3 low-stock products, 5 recent orders and the right top-selling products. Creating an order, moving it to Processing, and cancelling an order do not change the revenue, and moving an order to Completed adds its total.

## Step 10: Responsive layout and dark mode

**Prompt:** "The layout must work on desktop, tablet and phone. On small screens the sidebar should move to the top, the toolbars should use the full width, and the dialogs should still fit. Then add dark mode. All the colors are already CSS variables, so dark mode should only change those values. Add a button to switch, save the choice in localStorage, and keep storage.logic.js as the only file that touches localStorage. Plain CSS and small functions only, so I can explain it."

**AI output used:** Tablet and phone rules in `shared/style.css` and `orders.css` (CSS only, no new JavaScript), a dark set of the color variables under `:root[data-theme="dark"]`, and `shared/theme.js` with three small functions: `getSavedTheme`, `applyTheme` and `toggleTheme`. The theme button is built in `layout.js`.

**My decisions:** I checked that some responsive CSS already existed (the Dashboard cards and the form fields), and asked for the missing parts: the fixed sidebar, the toolbars and the order item rows. The theme is saved under its own key, outside `STORAGE_KEYS`, so "Reset sample data" never changes it. I asked for the theme button to be moved from the bottom to the top of the sidebar, next to the title, so it is easy to find.

**How I tested:** I checked the layout in the browser's device mode and the responsive pages were fine. The AI ran 7 automated checks on the theme code: it starts light, follows the computer's setting when nothing is saved, toggles between light and dark, saves the choice, a saved choice wins over the computer's setting, and a wrong saved value is ignored.


## Step 11: CSV export and import

**Prompt:** "The CSV logic I want: export the products, the orders, the stock table, the stock history and the activity log to CSV files, following the current search or filter. Import products from a CSV file, and every row must go through the same checks as the Add Product form. A bad row must be skipped and shown with its row number and the reason, and the good rows must still be added. Write the logic and the buttons together, as simple code I can explain: plain loops and small functions. Add two sample CSV files so I can test the import."

**AI output used:** `logic/csv.logic.js` (`toCsvValue` for commas and quotes, `buildCsv`, a `parseCsv` loop that goes through the text one character at a time, and `importProductsFromCsv`), the `downloadCsv` helper in `shared/ui.js`, the Export and Import buttons, the import result dialog, `sample-products.csv` and `sample-products-with-errors.csv`.

**My decisions:** Import calls the same `addProduct()` as the form, so there is only one set of product rules. Row numbers start from the header as row 1, like in Excel. Export follows the search and filter you see in the table, so a "Low stock" filter gives a low-stock report. I asked for export on every table and not only on Products and Orders.

**An incorrect AI suggestion:** The first export wrote dates like `2026-12-04`. When I opened the Orders export in Excel, the Date column showed `########`. The AI first said this is only Excel's column width and not a bug. I said it must be fixed, so the AI changed the dates to plain text (Excel then shows them as they are) and moved the Date column to the end of the row. While checking this, the AI also found that the dates were exported in UTC and changed them to the local time.

**How I tested:** I exported Products and Orders and opened both files in Excel, which is how I found the date problem. The AI ran automated checks on the CSV logic: escaping of commas and quotes, parsing, a full round trip (export, clear, import gives the same products), both sample files (5 products added; 2 added and 4 rows skipped with the right row numbers), a missing column, an empty file, and the new date format. Later the AI ran the Export and Import buttons in a headless Chrome browser: the downloads, the file contents, the import toast, and the skipped-rows dialog.

## Step 12: Smart low-stock alerts and Reset button

**Prompt:** "Smart low-stock alerts, the logic I want: an alert box on the Dashboard and Inventory pages that names the out-of-stock and low-stock products, a red number on the Inventory link in the sidebar, and a warning message right after an action (creating an order or decreasing stock) leaves a product low or out of stock. Reuse `getStockStatus` and do not copy its rule. Also add a Reset sample data button that asks for confirmation. Write the logic and the page together, as simple code I can explain."

**AI output used:** `getStockAlerts()` and `getStockWarning()` in `logic/inventory.logic.js`, `shared/alerts.js` (`updateStockAlerts` fills the badge and the alert box), the warning toast type, the alert box and badge styles, and the reset button in the sidebar.

**My decisions:** The alerts use the same `getInventory("out")` and `getInventory("low")` as the Inventory filters, so they always agree with the table. The box lists at most 5 names and then says "and N more". The sidebar number refreshes every time a page redraws its table. The Reset button asks for confirmation because it replaces all data, and the chosen theme is not reset.

**How I tested:** The AI ran 94 checks in a real headless Chrome browser against the assignment: the Dashboard numbers, Products (search, filter, sort, validation, add, edit, delete with confirmation), Inventory (filters, increase, decrease, never below 0, history, thresholds), Orders (create, not enough stock, status moves, cancel, all five order rules), the Activity Log, CSV, dark mode and its saved choice, Reset, the alert box, the badge and the warning toasts, and no sideways scrolling at phone (375px) and tablet (820px) sizes. This run also found a real problem: the console showed a 404 for the missing `favicon.ico`, so the AI added `favicon.svg` to all pages.

## Examples of AI-generated code I used

These are real parts of the final code. The AI wrote them from my rules, I tested them, and I can explain each one.

**1. Allowed order status moves (`logic/orders.logic.js`).** I wanted the rule "a completed order cannot go back to Pending" to be easy to see. Instead of many `if` lines, the AI keeps the allowed moves in one small table, and I only have to read the table to explain the rule.

```js
const allowedMoves = {
  Pending: ["Processing", "Completed", "Cancelled"],
  Processing: ["Completed", "Cancelled"],
  Completed: [],
  Cancelled: [],
};
```

**2. Check every order line before changing anything (`logic/orders.logic.js`).** My rule: if one product has not enough stock, the whole order is rejected and nothing changes. The first loop only checks and collects the lines. The stock is reduced afterwards, in a second step, so a rejected order leaves no trace.

```js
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
```

**3. Cancel only once (`logic/orders.logic.js`).** Cancelling must give the stock back, and cancelling again must not give it back twice. This check runs before any stock is restored, so the second cancel is rejected.

```js
  // This check is what stops the stock from being given back twice:
  // a Cancelled order cannot be cancelled again.
  const error = getMoveError(order.status, "Cancelled");
  if (error !== "") {
    throw new Error(error);
  }
```

**4. Stock status (`logic/products.logic.js`).** One small function decides "out", "low" or "ok". The status badges on the Products, Inventory and Dashboard pages, the Inventory filter and the CSV export all use it, so the badge rule is written in one place.

```js
export function getStockStatus(product) {
  if (product.stock <= 0) {
    return "out";
  }
  if (product.stock <= product.lowStockThreshold) {
    return "low";
  }
  return "ok";
}
```

## Summary for the assignment checklist

1. **Five or more meaningful prompts:** Steps 1 to 12 above, each with the prompt I gave.
2. **AI-generated code I used:** the section above, and the "AI output used" line in every step.
3. **Changes I made to the AI's code:** the "My changes" and "My decisions" lines in the steps. The main ones: one HTML file per page (Step 1), simpler code in the Orders module (Step 8), and revenue counted from Completed orders only (Step 9).
4. **How I tested:** the "How I tested" line in each step: automated checks on the logic, and checks in the browser.
5. **An incorrect AI suggestion:** in Step 1 the AI proposed one HTML page drawn by JavaScript, and I changed it to separate pages. In Step 8 the first Orders code was too hard to explain, so I asked for plain loops and the browser `confirm()`. In Step 9 the AI counted all orders except Cancelled as revenue, and I corrected it to Completed only. In Step 11 the AI said the `########` dates in Excel were not a bug, and I asked for a real fix.
