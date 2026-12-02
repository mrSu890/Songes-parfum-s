/* ====================================================================
   JOUR / NUIT
   Par défaut le site suit le réglage du téléphone (clair ou sombre).
   Le choix fait dans le menu est gardé dans le navigateur.
   ==================================================================== */

export type ThemeChoice = "auto" | "light" | "dark"
const KEY = "songes-theme"

export function readTheme(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY)
    return v === "light" || v === "dark" ? v : "auto"
  } catch {
    return "auto"
  }
}

export function applyTheme(choice: ThemeChoice) {
  try {
    if (choice === "auto") localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, choice)
  } catch {}
  const dark = choice === "dark" || (choice === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches)
  document.documentElement.classList.toggle("dark", dark)
}
