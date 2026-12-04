import type { ReactNode } from "react"

const tones = {
  white: "bg-white text-ink",
  mist: "bg-mist text-ink",
  ink: "bg-ink text-white",
} as const

export function Section({
  tone = "white",
  children,
  className = "",
  contained = true,
}: {
  tone?: keyof typeof tones
  children: ReactNode
  className?: string
  contained?: boolean
}) {
  return (
    <section className={`${tones[tone]} py-section ${className}`}>
      {contained ? <div className="site-container">{children}</div> : children}
    </section>
  )
}
