/* Petit nombre en police « info » (statique) : <CountUp value={3} prefix="( " suffix=" )" /> → « ( 03 ) » */
export default function CountUp({
  value,
  pad = 2,
  prefix = "",
  suffix = "",
  opacity = 0.4,
  className = "",
}: {
  value: number
  pad?: number
  duration?: number
  prefix?: string
  suffix?: string
  opacity?: number
  className?: string
}) {
  return (
    <span className={`font-info tabular-nums ${className}`} style={{ opacity }}>
      {prefix}
      {String(value).padStart(pad, "0")}
      {suffix}
    </span>
  )
}
