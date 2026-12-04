import type { ReactNode } from "react"

import { Footer, type FooterSpace, type FooterTheme } from "@/components/layout/Footer"
import { Header, type HeaderMode } from "@/components/layout/Header"

export function SiteShell({
  children,
  footerTheme,
  footerSpace,
  headerMode = "light",
}: {
  children: ReactNode
  footerTheme?: FooterTheme
  footerSpace?: FooterSpace
  headerMode?: HeaderMode
}) {
  return (
    <>
      <a
        href="#main"
        className="absolute top-4 left-4 z-50 -translate-y-24 rounded-main bg-white px-3 py-2 text-ink focus-visible:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        Skip to main content
      </a>
      <Header mode={headerMode} />
      <main id="main" tabIndex={-1} className="flex-1 pt-[5.125rem] outline-none">
        {children}
      </main>
      <Footer theme={footerTheme} space={footerSpace} />
    </>
  )
}
