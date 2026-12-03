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

const MARK = "/storage/v1/object/public/"

/** Répare une adresse de photo enregistrée avec une mauvaise adresse Supabase
 *  (ex. « …supabase.co/rest/v1/storage/… ») */
export function repairImageUrl(src: string) {
  if (!src) return src
  const i = src.indexOf(MARK)
  if (i < 0 || !/^https?:/.test(SUPABASE_URL)) return src
  return SUPABASE_URL + src.slice(i)
}
