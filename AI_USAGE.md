# AI Usage

AI assistant used: Claude . I decide the architecture and the rules for each step, the AI writes the code, and I test and correct it before moving to the next step. Every step is committed separately.

## Step 1: Project architecture

**Prompt:** "I'm building StockFlow with vanilla JS and LocalStorage. Plan a folder structure that separates business logic from page code: a `logic/` folder for the rules, one folder per page with its own HTML, JS and CSS, and a `shared/` folder for the sidebar and common styles. Use simple functions, no OOP, so I can explain every file in the interview."

**AI output used:** sidebar renderer in `shared/layout.js`, the page shells.

**My changes:** AI first proposed one HTML page rendered by JS; I changed it to one HTML file per page. I also changed the file naming to `.logic.js` / `.page.js`.

**How I tested:** served locally, opened all 5 pages, checked the sidebar highlight and the console.

## Step 2: Storage helpers and ID generator

**Prompt:** "Create `logic/storage.logic.js`, the only file that touches `localStorage`. Add `getData(key, fallback)`, `saveData(key, data)` and `generateId(prefix)`. Each prefix has its own counter saved in localStorage, so IDs like `P-1` and `ORD-1` never repeat, even after a delete. Use simple functions with plain-English comments."

**AI output used:** `getData`, `saveData`, `generateId` and a `STORAGE_KEYS` object, so key names are never mistyped.

**My decisions:** I chose a saved counter over `crypto.randomUUID()` because IDs like `P-1` are short and easy to read and explain. I also required `getData` to return a fallback when data is missing or broken, so the app never crashes on bad data.

**How I tested:** In the browser console I called `generateId("P")` twice and got `P-1` and `P-2`, and `generateId("ORD")` started at `ORD-1`, so each prefix has its own counter. `saveData` and `getData` returned the same array, and `getData` on a missing key returned `[]`. After a page refresh, `generateId("P")` continued from the old counter (it returned `P-8`, after several runs), so the counter survives a refresh.
