import { readFile } from "fs/promises"
import path from "path"

export const runtime = "nodejs"
export const revalidate = 3600

/* Icône de l'onglet : public/icons/icon-192.png (remplace ce fichier pour changer l'icône) */
export async function GET() {
  try {
    const buf = await readFile(path.join(process.cwd(), "public", "icons", "icon-192.png"))
    return new Response(new Uint8Array(buf), {
      headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600, s-maxage=3600" },
    })
  } catch {
    return new Response(null, { status: 404 })
  }
}
