// Start-up code shared by every page.
// Every page script calls initApp() first.

import { renderSidebar } from "./layout.js";
import { loadSeedDataIfEmpty } from "../logic/seed.logic.js";

export function initApp(activeKey, root) {
  loadSeedDataIfEmpty();
  renderSidebar(activeKey, root);
}
