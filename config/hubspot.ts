/**
 * Public HubSpot account facts. Form submits use the unauthenticated Forms API.
 *
 * trackingSrc is the snippet from HubSpot → Settings → Tracking & Analytics →
 * Tracking code for portal 246357902 (hublet na2). It is not assembled from
 * the portal id at runtime.
 */
export const hubspotAccount = {
  portalId: "246357902",
  region: "na2",
  contactFormId: "e2e73fb7-0595-4080-81de-6987ee26827e",
  trackingSrc: "https://js-na2.hs-scripts.com/246357902.js",
} as const

/** Internal value of the business_unit dropdown. HubSpot rejects the label. */
export const BUSINESS_UNIT = "ai_automation"
