import type { ReactNode } from "react"

export const eyebrowClass =
  "font-eyebrow text-sm leading-[1.6] font-light tracking-[0.2em] uppercase"

export function Eyebrow({
  children,
  className = "",
  tone = "light",
}: {
  children: ReactNode
  className?: string
  tone?: "light" | "ink"
}) {
  const color = tone === "ink" ? "text-green-200" : "text-text-muted"
  return <p className={`${eyebrowClass} ${color} ${className}`}>{children}</p>
}
