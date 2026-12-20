import type { FamilyTree } from "../domain/people/person.mts";
// Keep the original keys so existing browser profiles continue to load.
const treeKey = "bloodline";
const themeKey = "bloodline-theme";

export function loadTree(): FamilyTree | null {
  return JSON.parse(localStorage.getItem(treeKey) || "null");
}

export function saveTree(tree: FamilyTree) {
  localStorage.setItem(treeKey, JSON.stringify(tree));
}

export function loadDarkMode() {
  return localStorage.getItem(themeKey) === "dark";
}

export function saveDarkMode(dark: boolean) {
  localStorage.setItem(themeKey, dark ? "dark" : "light");
}

const sidebarKey = "kinora-sidebar-collapsed";

export function loadSidebarCollapsed() {
  return localStorage.getItem(sidebarKey) === "true";
}

export function saveSidebarCollapsed(collapsed: boolean) {
  try {
    localStorage.setItem(sidebarKey, String(collapsed));
  } catch {
    // Keep the sidebar usable even when browser storage is full.
  }
}

const showEthnicitiesKey = "kinora-show-ethnicities";

export function loadShowEthnicities() {
  return localStorage.getItem(showEthnicitiesKey) === "true";
}

export function saveShowEthnicities(enabled: boolean) {
  try {
    localStorage.setItem(showEthnicitiesKey, String(enabled));
  } catch {
    // Keep the switch usable when browser storage is full.
  }
}
