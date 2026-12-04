import { Logo } from "@/components/layout/Logo"
import { Nav } from "@/components/layout/Nav"
import { ButtonLink } from "@/components/ui/ButtonLink"
import { primaryNav } from "@/config/navigation"
import { home } from "@/content/home"

export type HeaderMode = "ink" | "light"

export function Header({ mode }: { mode: HeaderMode }) {
  const onInk = mode === "ink"

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 ${onInk ? "bg-ink text-white" : "bg-white text-ink"}`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 z-30 h-[5.125rem] ${
          onInk ? "bg-ink" : "border-b border-border bg-white"
        }`}
      />
      <div className="site-container flex h-[5.125rem] items-center gap-3">
        <div className="relative z-40">
          <Logo tone={onInk ? "ink" : "light"} />
        </div>
        <div className="flex h-full min-w-0 flex-1 items-stretch gap-3">
          <Nav
            items={primaryNav}
            tone={onInk ? "ink" : "light"}
            cta={{ href: home.header.ctaHref, label: home.header.cta }}
          />
          <div className="relative z-40 hidden items-center desk:flex">
            <ButtonLink
              href={home.header.ctaHref}
              variant="secondary"
              tone={onInk ? "onDark" : "onLight"}
            >
              {home.header.cta}
            </ButtonLink>
          </div>
        </div>
      </div>
    </header>
  )
}
