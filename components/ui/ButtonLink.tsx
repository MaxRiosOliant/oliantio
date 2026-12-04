import Link from "next/link"

type ButtonLinkProps = {
  href: string
  children: string
  variant?: "primary" | "secondary"
  tone?: "onDark" | "onLight"
  className?: string
}

type ButtonState = "default" | "hover" | "focus" | "disabled"

const shape =
  "inline-flex items-center justify-center rounded-2xl py-0 text-xl leading-none font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"

export function buttonClassName({
  variant = "primary",
  tone = "onDark",
  state = "default",
  className = "",
}: Omit<ButtonLinkProps, "href" | "children"> & { state?: ButtonState }) {
  // The secondary border sits outside the 55px button body, as on live.
  const padding =
    variant === "secondary" ? "h-[57px] px-[var(--size-2rem)]" : "h-[55px] px-[var(--size-2-5rem)]"
  const rest =
    variant === "primary"
      ? "bg-[linear-gradient(90deg,#9fc418,#87bd1f_25%,#71b726_50%,#5ab12d_75%,#45ab34)] text-ink hover:bg-[linear-gradient(-90deg,#9fc418,#87bd1f_25%,#71b726_50%,#5ab12d_75%,#45ab34)]"
      : tone === "onLight"
        ? "border border-ink text-ink hover:bg-ink hover:text-paper"
        : "border border-paper text-paper hover:bg-paper hover:text-ink"
  const forced =
    state === "hover"
      ? variant === "primary"
        ? "bg-[linear-gradient(-90deg,#9fc418,#87bd1f_25%,#71b726_50%,#5ab12d_75%,#45ab34)] text-ink"
        : tone === "onLight"
          ? "border border-ink bg-ink text-paper"
          : "border border-paper bg-paper text-ink"
      : state === "focus"
        ? `${rest} outline-2 outline-offset-2 outline-brand`
        : state === "disabled"
          ? `${rest} opacity-70`
          : rest

  return [shape, padding, forced, className].filter(Boolean).join(" ")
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
