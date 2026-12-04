/* ====================================================================
   TITRE DE SECTION avec un trait fin (statique : plus d'animation)
   ==================================================================== */

type Tag = "h1" | "h2" | "h3"

export default function SectionTitle({
  as = "h2",
  children,
  className = "",
  line = true,
  lineAbove = false,
  lineClassName = "",
}: {
  as?: Tag
  children: React.ReactNode
  className?: string
  line?: boolean
  lineAbove?: boolean
  lineClassName?: string
  delay?: number
}) {
  const Tag = as
  const lineEl = <div aria-hidden="true" className={`h-px w-full bg-current opacity-80 ${lineAbove ? "mb-5 sm:mb-7" : "mt-4 sm:mt-6"} ${lineClassName}`} />
  return (
    <div data-no-reveal>
      {line && lineAbove && lineEl}
      <Tag className={className}>{children}</Tag>
      {line && !lineAbove && lineEl}
    </div>
  )
}
