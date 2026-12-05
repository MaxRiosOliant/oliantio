/**
 * EU members, EEA members that are not in the EU (IS, LI, NO), and the UK.
 * GB is the ISO code Google Consent Mode matches. UK is the code in HubSpot's
 * consent-mode sample. Switzerland is not in this list.
 */
export const CONSENT_DENIED_REGIONS = [
  "AT",
  "BE",
  "BG",
  "HR",
  "CY",
  "CZ",
  "DK",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "HU",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "NL",
  "PL",
  "PT",
  "RO",
  "SK",
  "SI",
  "ES",
  "SE",
  "IS",
  "LI",
  "NO",
  "GB",
  "UK",
] as const

const GA_ID = /^G-[A-Z0-9]+$/

/**
 * Consent Mode v2 defaults, then HubSpot's privacy listener.
 * GA4 is inserted only after that listener reports analytics consent.
 */
export function consentModeScript(gaId: string, ahrefsKey: string) {
  if (!GA_ID.test(gaId)) {
    throw new Error("Invalid GA measurement id")
  }

  const ahrefs = /^[A-Za-z0-9_-]{1,64}$/.test(ahrefsKey)
    ? `var ahrefs=document.createElement("script");ahrefs.async=true;ahrefs.src="https://analytics.ahrefs.com/analytics.js";ahrefs.dataset.key=${JSON.stringify(ahrefsKey)};document.head.appendChild(ahrefs);`
    : ""

  return `window.dataLayer=window.dataLayer||[];
function gtag(){dataLayer.push(arguments);}
window.gtag=gtag;
gtag("consent","default",{
  ad_storage:"denied",
  ad_user_data:"denied",
  ad_personalization:"denied",
  analytics_storage:"denied",
  region:${JSON.stringify(CONSENT_DENIED_REGIONS)}
});
var gaLoaded=false;
function loadAnalytics(){
  if(gaLoaded)return;
  gaLoaded=true;
  var script=document.createElement("script");
  script.async=true;
  script.src=${JSON.stringify(`https://www.googletagmanager.com/gtag/js?id=${gaId}`)};
  document.head.appendChild(script);
  gtag("js",new Date());
  gtag("config",${JSON.stringify(gaId)});
  ${ahrefs}
}
var _hsp=window._hsp=window._hsp||[];
_hsp.push(["addPrivacyConsentListener",function(consent){
  var hasAnalyticsConsent=consent&&(consent.allowed||(consent.categories&&consent.categories.analytics));
  var hasAdsConsent=consent&&(consent.allowed||(consent.categories&&consent.categories.advertisement));
  gtag("consent","update",{
    ad_storage:hasAdsConsent?"granted":"denied",
    ad_user_data:hasAdsConsent?"granted":"denied",
    ad_personalization:hasAdsConsent?"granted":"denied",
    analytics_storage:hasAnalyticsConsent?"granted":"denied"
  });
  if(hasAnalyticsConsent)loadAnalytics();
}]);`
}
