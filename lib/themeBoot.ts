/** Script posé dans <head> : la bonne couleur (jour / nuit) dès le premier affichage, sans flash. Voir lib/theme.ts */
export const THEME_BOOT = `try{var t=localStorage.getItem("songes-theme");var d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d&&location.pathname.indexOf("/admin")!==0)document.documentElement.classList.add("dark")}catch(e){}`
