import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { describe, it } from "node:test"

import { hubspotAccount } from "../config/hubspot.ts"
import { CONSENT_DENIED_REGIONS, consentModeScript } from "./analytics-consent.ts"

describe("HubSpot consent and tracking", () => {
  it("uses the tracking snippet copied from the na2 portal", () => {
    assert.equal(hubspotAccount.portalId, "246357902")
    assert.equal(hubspotAccount.region, "na2")
    assert.equal(hubspotAccount.trackingSrc, "https://js-na2.hs-scripts.com/246357902.js")
    const tracking = readFileSync(new URL("../app/tracking.tsx", import.meta.url), "utf8")
    assert.match(tracking, /hubspotAccount\.trackingSrc/)
    assert.match(tracking, /strategy="beforeInteractive"/)
    assert.match(tracking, /strategy="afterInteractive"/)
    assert.match(tracking, /NEXT_PUBLIC_VERCEL_ENV === "production"/)
  })

  it("denies Consent Mode storage for EU, EEA and UK visitors until HubSpot reports analytics consent", () => {
    const regions: readonly string[] = CONSENT_DENIED_REGIONS
    assert.equal(regions.includes("DE"), true)
    assert.equal(regions.includes("IS"), true)
    assert.equal(regions.includes("NO"), true)
    assert.equal(regions.includes("GB"), true)
    assert.equal(regions.includes("UK"), true)
    assert.equal(regions.includes("CH"), false)
    assert.equal(regions.includes("US"), false)

    const script = consentModeScript("G-TRJ5D6DPZ8", "")
    assert.match(script, /addPrivacyConsentListener/)
    assert.match(script, /analytics_storage:"denied"/)
    assert.match(script, /if\(hasAnalyticsConsent\)loadAnalytics\(\)/)
    assert.match(script, /G-TRJ5D6DPZ8/)
    assert.equal(script.includes("analytics.ahrefs.com"), false)
    assert.throws(() => consentModeScript("not-a-ga-id", ""), /Invalid GA/)
  })
})
