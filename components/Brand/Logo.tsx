import { WORDMARK_PATH, WORDMARK_VIEWBOX } from "./wordmark"

/* ====================================================================
   LOGO SONGES PARFUMÉS (d'après les fichiers officiels de la boutique)
   - Wordmark : « SONGES / PARFUMÉS », tracé exact du logo
   - DoorMark : le logo plein (une porte en arc + son battant)
     La porte de gauche est celle qu'on « pousse » pour ouvrir le menu.
   Les couleurs suivent le thème (currentColor).
   ==================================================================== */

// géométrie du logo plein (unités du dessin)
export const DOOR = { w: 348, h: 584, leftW: 230, shoulder: 130 }
export const DOOR_LEFT = "M0 584V130C0 58.2 51.5 0 115 0S230 58.2 230 130V584Z"
export const DOOR_RIGHT = "M234 584V130C234 70 196 18 153 0H348V460C348 528.5 297 584 234 584Z"

export function Wordmark({ className = "", title = "Songes parfumés" }: { className?: string; title?: string }) {
  return (
    <svg viewBox={WORDMARK_VIEWBOX} className={className} role="img" aria-label={title} fill="currentColor">
      <path fillRule="evenodd" d={WORDMARK_PATH} />
    </svg>
  )
}

export function DoorMark({
  className = "",
  onPush,
  leftRef,
  label,
  leftHidden = false,
}: {
  className?: string
  onPush?: () => void
  leftRef?: React.Ref<SVGPathElement>
  label?: string
  leftHidden?: boolean
}) {
  return (
    <svg viewBox={`0 0 ${DOOR.w} ${DOOR.h}`} className={className} fill="currentColor" aria-hidden={onPush ? undefined : true}>
      <path d={DOOR_RIGHT} />
      <path
        ref={leftRef}
        d={DOOR_LEFT}
        style={{ cursor: onPush ? "pointer" : undefined, opacity: leftHidden ? 0 : 1 }}
        onClick={onPush}
        role={onPush ? "button" : undefined}
        aria-label={onPush ? label : undefined}
        tabIndex={onPush ? 0 : undefined}
        onKeyDown={onPush ? (e) => (e.key === "Enter" || e.key === " ") && onPush() : undefined}
      />
    </svg>
  )
}

/** Compatibilité : <Logo /> = le nom ; variant "mark" = le logo plein */
export default function Logo({ variant = "full", className = "", size = 1 }: { variant?: "full" | "name" | "mark"; className?: string; size?: number }) {
  if (variant === "mark") return <DoorMark className={className} />
  return (
    <span className={`inline-block ${className}`} style={{ width: `${170 * size}px` }}>
      <Wordmark className="block h-auto w-full" />
    </span>
  )
}

/** Ancien pictogramme (trait fin), gardé pour les pages qui l'utilisent : maintenant le logo plein */
export function ArchDoor({ className = "" }: { className?: string; strokeWidth?: number }) {
  return <DoorMark className={className} />
}
