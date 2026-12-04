# AI Usage

AI assistant used: Claude . I decide the architecture and the rules for each step, the AI writes the code, and I test and correct it before moving to the next step. Every step is committed separately.

## Step 1: Project architecture

**Prompt:** "I'm building StockFlow with vanilla JS and LocalStorage. Plan a folder structure that separates business logic from page code: a `logic/` folder for the rules, one folder per page with its own HTML, JS and CSS, and a `shared/` folder for the sidebar and common styles. Use simple functions, no OOP, so I can explain every file in the interview."

**AI output used:** sidebar renderer in `shared/layout.js`, the page shells.

**My changes:** AI first proposed one HTML page rendered by JS; I changed it to one HTML file per page. I also changed the file naming to `.logic.js` / `.page.js`.

**How I tested:** served locally, opened all 5 pages, checked the sidebar highlight and the console.
