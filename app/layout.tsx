import type { Metadata } from "next";
import { Montserrat, Montserrat_Alternates } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Tracking } from "@/app/tracking";
import { Analytics } from "@/components/analytics/Analytics";
import { UtmCapture } from "@/components/forms/UtmCapture";
import { site } from "@/config/site";
import { isProductionDeployment } from "@/lib/seo";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "900"],
  display: "swap",
  preload: true,
  adjustFontFallback: true,
  variable: "--font-montserrat",
});

const montserratAlternates = Montserrat_Alternates({
  subsets: ["latin"],
  weight: "900",
  display: "swap",
  preload: true,
  adjustFontFallback: true,
  variable: "--font-montserrat-alternates",
});

const montserratAlternatesLight = Montserrat_Alternates({
  subsets: ["latin"],
  weight: "300",
  display: "swap",
  preload: false,
  adjustFontFallback: true,
  variable: "--font-montserrat-alternates-light",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: site.name,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  ...(isProductionDeployment()
    ? {}
    : { robots: { index: false, follow: false } }),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={site.locale}
      className={`${montserrat.variable} ${montserratAlternates.variable} ${montserratAlternatesLight.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <UtmCapture />
        <Tracking />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
