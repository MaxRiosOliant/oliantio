import Link from "next/link"

import { focusRingInk, focusRingLight } from "@/components/ui/focus"

type ButtonVariant = "primary" | "secondary"
type ButtonTone = "onDark" | "onLight"

type ButtonLinkProps = {
  href: string
  children: string
  variant?: ButtonVariant
  tone?: ButtonTone
  className?: string
}

export type ButtonState = "default" | "hover" | "focus" | "pressed" | "disabled"

const shape =
  "inline-flex items-center justify-center rounded-main text-xl leading-none font-semibold transition-colors disabled:cursor-not-allowed disabled:border-border disabled:bg-mist disabled:text-text-muted disabled:hover:border-border disabled:hover:bg-mist disabled:hover:text-text-muted"

const height = "h-[55px] px-[var(--size-2-5rem)]"

function paint(variant: ButtonVariant, tone: ButtonTone) {
  if (variant === "primary") {
    return "border border-green-600 bg-green-600 text-ink hover:border-button-hover hover:bg-button-hover active:border-button-pressed active:bg-button-pressed"
  }

  if (tone === "onLight") {
    return "border border-ink bg-transparent text-ink hover:bg-ink hover:text-white active:bg-ink active:text-white"
  }

  return "border border-white bg-transparent text-white hover:bg-white hover:text-ink active:bg-mist active:text-ink"
}

function forced(variant: ButtonVariant, tone: ButtonTone, state: ButtonState) {
  const ring =
    tone === "onLight"
      ? "outline-2 outline-offset-2 outline-focus"
      : "outline-2 outline-offset-2 outline-focus-on-dark"

  if (state === "hover") {
    if (variant === "primary") return "border border-button-hover bg-button-hover text-ink"
    if (tone === "onLight") return "border border-ink bg-ink text-white"
    return "border border-white bg-white text-ink"
  }

  if (state === "pressed") {
    if (variant === "primary") return "border border-button-pressed bg-button-pressed text-ink"
    if (tone === "onLight") return "border border-ink bg-ink text-white"
    return "border border-mist bg-mist text-ink"
  }

  if (state === "focus") return `${paint(variant, tone)} ${ring}`
  if (state === "disabled") return "border border-border bg-mist text-text-muted"
  return paint(variant, tone)
}

export function buttonClassName({
  variant = "primary",
  tone = "onDark",
  state = "default",
  className = "",
}: Omit<ButtonLinkProps, "href" | "children"> & { state?: ButtonState }) {
  const ring = tone === "onLight" ? focusRingLight : focusRingInk
  return [shape, height, ring, forced(variant, tone, state), className].filter(Boolean).join(" ")
}

export function ButtonLink({
  href,
  children,
  variant = "primary",
  tone = "onDark",
  className,
}: ButtonLinkProps) {
  const classes = buttonClassName({ variant, tone, className })

  if (href.startsWith("http")) {
    return (
      <a href={href} className={classes} target="_blank" rel="noopener noreferrer">
        {children}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    )
  }

  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  )
}
