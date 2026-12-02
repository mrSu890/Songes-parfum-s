/* ====================================================================
   LOGO SONGES PARFUMÉS (recréé d'après le logo de la boutique)
   « SONGES » en grandes capitales espacées, « PARFUMÉS » plus petit,
   et une porte en arc entrouverte, tracée d'un trait fin.
   variant : "full" (nom + porte), "name" (nom seul), "mark" (porte seule)
   ==================================================================== */

export function ArchDoor({ className = "", strokeWidth = 1.2 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 40 56" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {/* encadrement en arc */}
      <path d="M6 54V18A14 14 0 0 1 34 18V54Z" />
      {/* battant entrouvert */}
      <path d="M34 18C30 22 27 27 27 33V54" />
    </svg>
  )
}

export default function Logo({
  variant = "full",
  className = "",
  size = 1,
}: {
  variant?: "full" | "name" | "mark"
  className?: string
  size?: number // 1 = taille normale (≈ 150 px de large)
}) {
  if (variant === "mark") return <ArchDoor className={className} />
  return (
    <span className={`inline-flex flex-col items-center leading-none ${className}`} style={{ fontSize: `${size}rem` }} aria-label="Songes parfumés" role="img">
      <span className="font-serif-title block uppercase" style={{ fontSize: "1.55em", letterSpacing: "0.32em", marginRight: "-0.32em", fontWeight: 400 }}>
        Songes
      </span>
      <span className="font-serif-title mt-[0.45em] block uppercase" style={{ fontSize: "0.78em", letterSpacing: "0.42em", marginRight: "-0.42em", fontWeight: 400 }}>
        Parfumés
      </span>
      {variant === "full" && <ArchDoor className="mt-[0.9em] h-[2.1em] w-auto" strokeWidth={1} />}
    </span>
  )
}
