import { SiteShell } from "@/components/layout/SiteShell"

export default function InkHeroLayout({ children }: LayoutProps<"/">) {
  return (
    <SiteShell headerMode="ink" footerTheme="light">
      {children}
    </SiteShell>
  )
}
