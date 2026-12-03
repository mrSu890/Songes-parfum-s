/* Adresse du projet Supabase, nettoyée : on garde seulement « https://xxxx.supabase.co »
   (si on colle par erreur …/rest/v1/ ou une barre finale, ça marche quand même) */
function clean(raw: string | undefined) {
  const v = (raw ?? "").trim().replace(/^["']|["']$/g, "")
  try {
    return new URL(v).origin
  } catch {
    return v.replace(/\/+$/, "")
  }
}

export const SUPABASE_URL = clean(process.env.NEXT_PUBLIC_SUPABASE_URL)
