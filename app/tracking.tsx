import Script from "next/script"

import { hubspotAccount } from "@/config/hubspot"
import { site } from "@/config/site"
import { consentModeScript } from "@/lib/analytics-consent"

const gaId = site.analytics.gaId
const ahrefsKey = site.analytics.ahrefsKey

/** Production only. Consent defaults run before hydration; the HubSpot snippet loads after. */
export function Tracking() {
  const production = process.env.NEXT_PUBLIC_VERCEL_ENV === "production"
  const configuredPortal = process.env.NEXT_PUBLIC_HUBSPOT_PORTAL_ID?.trim() ?? ""
  const portalOk = configuredPortal === "" || configuredPortal === hubspotAccount.portalId

  if (production && !portalOk) {
    console.error(
      `HubSpot tracking skipped: NEXT_PUBLIC_HUBSPOT_PORTAL_ID does not match portal ${hubspotAccount.portalId}`,
    )
  }

  if (!production || !portalOk) return null

  return (
    <>
      <Script id="google-consent-mode" strategy="beforeInteractive">
        {consentModeScript(gaId, ahrefsKey)}
      </Script>
      <Script id="hs-script-loader" src={hubspotAccount.trackingSrc} strategy="afterInteractive" />
    </>
  )
}
