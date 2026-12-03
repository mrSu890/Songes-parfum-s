/* Rôles de l'équipe. « admin » garde tous les accès.
   Les autres rôles n'ont accès qu'à leurs zones (pages /admin/… et routes /api/admin/…). */

export type Role = "admin" | "manager" | "advisor" | "content"

export const ROLE_LABEL: Record<Role, { label: string; hint: string }> = {
  admin: { label: "Admin", hint: "Tout, y compris l'équipe" },
  manager: { label: "Gérant·e", hint: "Agenda, parfums, clients, mails, analyses" },
  advisor: { label: "Conseiller·e", hint: "Agenda, rendez-vous, clients" },
  content: { label: "Contenu", hint: "Parfums, pages du site, newsletter, mails" },
}

const ZONES: Record<Exclude<Role, "admin">, string[]> = {
  manager: ["assistant", "agenda", "appointments", "catalog", "houses", "products", "categories", "quiz", "users", "customers", "analytics", "stats", "emails", "newsletter", "campaigns", "site-settings", "uploadHero"],
  advisor: ["agenda", "appointments", "users", "customers", "stats"],
  content: ["catalog", "houses", "products", "categories", "quiz", "home-images", "hero-images", "heroes", "uploadHero", "pages", "collectionPages", "sections", "about", "newsletter", "campaigns", "emails", "site-settings", "stats"],
}

export const isRole = (r: unknown): r is Role => r === "admin" || r === "manager" || r === "advisor" || r === "content"

/** pathname = /admin/... ou /api/admin/... */
export function canAccess(role: string | null | undefined, pathname: string): boolean {
  if (role === "admin") return true
  if (!role || !isRole(role)) return false
  const rest = pathname.replace(/^\/api\/admin\/?/, "").replace(/^\/admin\/?/, "")
  const zone = rest.split("/")[0]
  if (zone === "") return true // l'aperçu
  if (zone === "team") return false
  return ZONES[role as Exclude<Role, "admin">].includes(zone)
}
