# StockFlow – Smart Inventory & Order Management System

StockFlow is an internal tool for a fictional electronics-accessories shop. An admin can manage products, watch the stock, take customer orders, follow every stock movement and see basic business numbers on a dashboard.

It is built with **plain HTML5, CSS3 and vanilla JavaScript (ES6+ modules)**. There is no framework and no build step. All data is saved in the browser's **LocalStorage**, so there is no backend and no real customer data.

**Live demo:** https://stockflow-inventory-system-sigma.vercel.app/

**GitHub repository:** https://github.com/IFTI737/stockflow-inventory-system

## Features

| Module | What it does |
| --- | --- |
| **Dashboard** | Total products, total orders, total revenue, low-stock products, 5 most recent orders and top-selling products. Every number is calculated from the saved data each time the page opens. |
| **Products** | Add, edit and delete products. Search by name or SKU, filter by category, sort by price or stock. Validation for every field. |
| **Inventory** | Current stock with status (In stock, Low stock, Out of stock). Increase or decrease stock with a reason, change the low-stock threshold, and see the full stock adjustment history. |
| **Orders** | Create orders with several products, view order details, search and filter, update the status, cancel. |
| **Activity Log** | Every important action with a description and a time: product created, updated or deleted, stock adjusted, threshold changed, order created, status changed, order cancelled. |
| **UI/UX** | Responsive for desktop, tablet and mobile. Loading and empty states, success and error messages, confirmation before delete and cancel. |

**Bonus features**

- **Smart low-stock alerts.** The Dashboard and Inventory pages show an alert box that names the out-of-stock and low-stock products, the Inventory link in the sidebar has a red number, and a warning message appears right after an order or a stock decrease leaves a product low or out of stock.
- **Dark mode.** The button at the top of the sidebar switches the theme. The choice is saved.
- **CSV export.** Products, Orders, the Inventory stock table (use the status filter first for a low-stock report), Stock history and the Activity log. Export follows the current search and filter.
- **CSV product import.** Import products from a CSV file. Every row is checked with the same rules as the Add Product form, bad rows are skipped, and a dialog lists them with the row number and the reason. Two sample files are included: `sample-products.csv` (all rows valid) and `sample-products-with-errors.csv` (shows the error list).

## Business rules

**Products and inventory**

- Every product has a unique ID, name, SKU, category, price, stock quantity and low-stock threshold.
- Name, SKU and category are required. The price must be above 0. Stock and threshold must be whole numbers, 0 or more.
- The SKU must be unique (not case-sensitive). It is saved in uppercase.
- Stock never becomes negative. A change that would do so is rejected.
- Stock status: **Out of stock** when stock is 0, **Low stock** when stock is at or below the threshold, otherwise **In stock**.
- Editing a product does not change its stock. Stock is changed only in Inventory (and by orders), so every change is in the stock history.

**Orders**

1. Creating an order reduces the stock of every product in it.
2. An order is rejected, and nothing changes, if any product has not enough stock.
3. Cancelling an order gives its stock back.
4. Cancelling the same order again does not give the stock back twice (a cancelled order cannot be cancelled again).
5. A completed order cannot be moved back to Pending.

Allowed status moves:

| From | Can move to |
| --- | --- |
| Pending | Processing, Completed, Cancelled |
| Processing | Completed, Cancelled |
| Completed | (final) |
| Cancelled | (final) |

A new order starts as **Pending** and its stock is already reduced. So cancelling a Pending or Processing order restores the stock, once. A **Completed** order is final: it is treated as delivered, so it cannot be cancelled and its stock is not restored.

**Dashboard**

- **Revenue and top-selling products count only Completed orders.** A Pending or Processing order is not paid yet, and a Cancelled order never counts.
- The low-stock list shows products at or below their threshold, including products with 0 stock.

**Other choices**

- An order keeps a copy of each product's name and price, so old orders stay correct if the product is changed or deleted later.
- One product can appear only once in an order. Use the quantity instead.

## Run it locally

The app uses JavaScript modules, so it must be opened through a local server. Opening `index.html` directly from the folder (`file://`) will not work.

**Option 1: VS Code Live Server**

1. Clone the repository and open the folder in VS Code.
2. Install the **Live Server** extension.
3. Right-click `index.html` and choose **Open with Live Server**.

**Option 2: any static server**

```bash
git clone https://github.com/IFTI737/stockflow-inventory-system.git
cd stockflow-inventory-system
python -m http.server 5500
```

Then open `http://localhost:5500`. (`npx serve` works too.)

On the first visit the app fills LocalStorage with sample data: 10 products, 5 orders, stock history and activity log. To start again from the sample data, click **Reset sample data** at the bottom of the sidebar (it asks for confirmation first).

## Deploy (Vercel)

This is a static site. Import the GitHub repository in Vercel, choose the **Other** framework preset, and leave the build command and output directory empty. `index.html` in the project root is the home page.

## Project structure

```
index.html                  Dashboard (home page)
logic/                      Business rules and data. No HTML here.
  storage.logic.js          The only file that uses LocalStorage, plus ID generation
  seed.logic.js             Sample data and first-load setup
  products.logic.js         Add, edit, delete, validate, search, filter, sort
  inventory.logic.js        Stock changes, thresholds, stock history
  orders.logic.js           Create, status changes, cancel
  dashboard.logic.js        Numbers for the dashboard
  activity.logic.js         Activity log
  csv.logic.js              CSV export and import
pages/                      One folder per page: index.html, a .page.js and a .css file
  products/  inventory/  orders/  activity/  dashboard/
shared/                     Code and styles used by every page
  app.js  layout.js  theme.js  alerts.js  ui.js  format.js  style.css
screenshots/                Screenshots of the application
favicon.svg                 Site icon
sample-products.csv         Sample file for CSV import
sample-products-with-errors.csv
AI_USAGE.md                 How AI was used
```

The pages only show data and call the functions in `logic/`. All the rules (validation, stock changes, order rules) live in `logic/`, and they throw clear error messages that the pages show to the user.

## Data

Everything is saved in LocalStorage as JSON, under these keys: `products`, `orders`, `stockHistory`, `activityLog` and `idCounters`. The theme is saved under `theme`.

IDs are made from a counter for each type, like an auto-increment column: products `P-1`, `P-2`, orders `ORD-1001`, stock history `SH-1`, activity log `LOG-1`. The counters are saved too, so an ID is never used twice, even after a delete.

## CSV import format

The first line must contain these columns (the order is free, the names are not case-sensitive, extra columns are ignored):

```
SKU,Name,Category,Price,Stock,LowStockThreshold
WM-011,Mouse Pad,Accessories,6.50,60,10
```

A value with a comma must be in quotes, for example `"USB Charger, 20W"`.

## AI usage

AI assistance is documented step by step in [AI_USAGE.md](AI_USAGE.md): the prompts, the code used, my changes, how it was tested, and examples of incorrect AI suggestions.

## Screenshots

**Dashboard** (light and dark mode)

![Dashboard](screenshots/01-dashboard.png)
![Dashboard in dark mode](screenshots/02-dashboard-dark.png)

**Products** and the Add Product form

![Products](screenshots/03-products.png)
![Add product](screenshots/04-add-product.png)

**Inventory** with the low-stock alert and the stock adjustment history

![Inventory](screenshots/05-inventory.png)
![Low-stock alert](screenshots/06-low-stock-alert.png)

**Orders**: the list, creating an order and the order details

![Orders](screenshots/07-orders.png)
![Create order](screenshots/08-create-order.png)
![Order details](screenshots/09-order-details.png)

**Activity Log**

![Activity log](screenshots/10-activity-log.png)

**CSV import** with skipped rows

![CSV import result](screenshots/11-csv-import-result.png)

**Mobile**

![Mobile dashboard](screenshots/12-mobile-dashboard.png)
![Mobile products](screenshots/13-mobile-products.png)
