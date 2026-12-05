/**
 * Public HubSpot account facts. The private app token stays in
 * HUBSPOT_PRIVATE_APP_TOKEN and is read only from lib/hubspot.ts.
 *
 * trackingSrc is the snippet from HubSpot → Settings → Tracking & Analytics →
 * Tracking code for portal 246357902 (hublet na2). It is not assembled from
 * the portal id at runtime.
 */
export const hubspotAccount = {
  portalId: "246357902",
  region: "na2",
  trackingSrc: "https://js-na2.hs-scripts.com/246357902.js",
} as const

/** Internal value of the business_unit dropdown. HubSpot rejects the label. */
export const BUSINESS_UNIT = "ai_automation"
