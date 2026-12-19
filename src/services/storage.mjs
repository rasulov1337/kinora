// Keep the original keys so existing browser profiles continue to load.
const treeKey = "bloodline";
const themeKey = "bloodline-theme";

export function loadTree() {
  return JSON.parse(localStorage.getItem(treeKey) || "null");
}

export function saveTree(tree) {
  localStorage.setItem(treeKey, JSON.stringify(tree));
}

export function loadDarkMode() {
  return localStorage.getItem(themeKey) === "dark";
}

export function saveDarkMode(dark) {
  localStorage.setItem(themeKey, dark ? "dark" : "light");
}
