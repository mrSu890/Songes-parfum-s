import { repairImageUrl as repair } from "./supabaseUrl"
/* ====================================================================
   CHARGEUR D'IMAGES
   Les photos des produits sont des fichiers lourds. Au lieu de les envoyer en taille d'origine,
   on demande à Supabase (option « Image Transformations », incluse dans le plan Pro) une version
   à la bonne taille : le site s'affiche beaucoup plus vite et consomme moins de données.
   Les autres images (autres sites) sont laissées telles quelles.
   Cette option n'existe qu'avec le plan Pro de Supabase : elle s'active seulement si la variable
   Vercel NEXT_PUBLIC_SUPABASE_IMAGE_RESIZE vaut 1. Sinon, les photos sont envoyées telles quelles.
   ==================================================================== */

const MARK = "/storage/v1/object/public/"
const RENDER = "/storage/v1/render/image/public/"

const ENABLED = process.env.NEXT_PUBLIC_SUPABASE_IMAGE_RESIZE === "1"

export default function supabaseImageLoader({ src: raw, width, quality }: { src: string; width: number; quality?: number }) {
  const src = repair(raw)
  if (!ENABLED) return src.includes("?") ? src : `${src}?w=${width}`
  // seulement les images publiques de notre Supabase, et pas les formats qui ne se redimensionnent pas
  if (!src.includes("supabase.co") || !src.includes(MARK) || /\.(svg|gif|mp4|mov|webm)(\?|$)/i.test(src)) return src
  const base = src.split("?")[0].replace(MARK, RENDER)
  // resize=contain : on garde les proportions d'origine (sinon Supabase recadre la photo). La hauteur est volontairement très grande :
  // c'est la largeur qui décide de la taille.
  return `${base}?width=${width}&height=${width * 4}&resize=contain&quality=${quality || 75}`
}
