"use client"

import NextImage, { type ImageProps } from "next/image"
import { useState } from "react"
import { repairImageUrl } from "@/lib/supabaseUrl"

/* ====================================================================
   IMAGE QUI S'AFFICHE TOUJOURS
   Comme <Image> de Next, mais si la version redimensionnée échoue
   (ex. option de redimensionnement Supabase non disponible sur le plan gratuit),
   on affiche aussitôt la photo d'origine.
   ==================================================================== */
export default function SafeImage(props: ImageProps) {
  const [raw, setRaw] = useState(false)
  const { onError, src, ...rest } = props
  const fixed = typeof src === "string" ? repairImageUrl(src) : src
  return (
    <NextImage
      {...rest}
      src={fixed}
      unoptimized={raw || rest.unoptimized}
      onError={(e) => {
        if (!raw) setRaw(true)
        onError?.(e)
      }}
    />
  )
}
