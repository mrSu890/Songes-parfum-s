import type { MetadataRoute } from "next"

import { SITE } from "@/lib/seo"

// Ce que les moteurs de recherche (Google…) peuvent visiter : toute la boutique,
// sauf l'admin, le panier, le compte et les routes techniques.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        // /api/favicon reste autorisé : c'est l'icône du site, Google doit pouvoir la lire pour l'afficher dans ses résultats
        allow: ["/", "/api/favicon"],
        disallow: ["/admin", "/api/", "/checkout", "/success", "/profile", "/auth", "/password", "/u/"],
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  }
}
