import { hubspotAccount } from "../config/hubspot.ts"
import { oneLine, safePageUrl } from "./forms/email.ts"

/**
 * Server-only HubSpot Forms client. The private app token is read from
 * HUBSPOT_PRIVATE_APP_TOKEN. Do not import this module from a client component.
 *
 * HubSpot's Forms reference lists https://api.hsforms.com, which is hublet na1.
 * This portal's tracking code sets hublet na2, and GET
 * https://api.hsforms.com/embed/v3/form/246357902/{formGuid} answers 307 to
 * forms-na2.hsforms.com. Submits for a hublet other than na1 go to
 * https://api-{hublet}.hsforms.com. A public submit on api.hsforms.com also
 * returned 200 for this portal on 2026-12-05, so the default host does not
 * currently reject it; the regional host is the one the account lives on.
 */

export const HUBSPOT_TIMEOUT_MS = 8_000

const NA1_HOST = "https://api.hsforms.com"
const HUBLET = /^[a-z]{2}\d+$/
const PORTAL_ID = /^\d{1,12}$/
const FORM_GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export type HubSpotField = {
  objectTypeId: "0-1"
  name: string
  value: string
}

export type HubSpotContext = {
  hutk?: string
  pageUri?: string
  pageName?: string
}

export type HubSpotLegalConsent = {
  consent: {
    consentToProcess: true
    text: string
  }
}

export type HubSpotSubmission = {
  formGuid: string
  fields: HubSpotField[]
  context: HubSpotContext
  legalConsentOptions?: HubSpotLegalConsent
}

export type HubSpotConfig = {
  portalId: string
  token: string
  region: string
}

export type HubSpotResult =
  | { ok: true; status: number }
  | { ok: false; status: number; message: string }

export function hubSpotFormsHost(region: string = hubspotAccount.region) {
  const hublet = region.trim().toLowerCase() || hubspotAccount.region
  if (hublet === "na1" || !HUBLET.test(hublet)) return NA1_HOST
  return `https://api-${hublet}.hsforms.com`
}

export function readHubSpotConfig(env: NodeJS.ProcessEnv = process.env): HubSpotConfig | null {
  const portalId = env.HUBSPOT_PORTAL_ID?.trim() ?? ""
  const token = env.HUBSPOT_PRIVATE_APP_TOKEN?.trim() ?? ""
  if (!PORTAL_ID.test(portalId) || !token) return null
  return {
    portalId,
    token,
    region: env.HUBSPOT_REGION?.trim() || hubspotAccount.region,
  }
}

export function formGuid(envName: string, env: NodeJS.ProcessEnv = process.env) {
  return env[envName]?.trim() ?? ""
}

export function hubspotFields(
  inputs: Array<{ name: string; value: string; multiline?: boolean }>,
): HubSpotField[] {
  const fields: HubSpotField[] = []
  for (const input of inputs) {
    const value = input.multiline
      ? input.value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim()
      : input.value.replace(/[\u0000-\u001F\u007F]+/g, " ").replace(/[ \t]+/g, " ").trim()
    if (!value) continue
    fields.push({ objectTypeId: "0-1", name: input.name, value })
  }
  return fields
}

export function hubspotutk(cookieHeader: string | null) {
  if (!cookieHeader) return undefined
  for (const pair of cookieHeader.split(";")) {
    const separator = pair.indexOf("=")
    if (separator === -1) continue
    if (pair.slice(0, separator).trim() !== "hubspotutk") continue
    const value = pair.slice(separator + 1).trim()
    if (/^[A-Za-z0-9-]{16,128}$/.test(value)) return value
  }
  return undefined
}

export function formContext(cookieHeader: string | null, pageUrl: string, pageName: string): HubSpotContext {
  const context: HubSpotContext = {}
  const hutk = hubspotutk(cookieHeader)
  if (hutk) context.hutk = hutk
  const pageUri = safePageUrl(pageUrl)
  if (pageUri) context.pageUri = pageUri
  const name = oneLine(pageName).slice(0, 300)
  if (name) context.pageName = name
  return context
}

function scrub(message: string, token: string) {
  return message.replaceAll(token, "[token]").replace(/\s+/g, " ").trim().slice(0, 500)
}

function errorDetail(status: number, text: string, token: string) {
  let detail = text
  try {
    const parsed = JSON.parse(text) as {
      message?: unknown
      errors?: { message?: unknown; errorType?: unknown }[]
    }
    const first = parsed.errors?.[0]
    const parts = [parsed.message, first?.errorType, first?.message].filter(
      (part): part is string => typeof part === "string" && part.trim() !== "",
    )
    if (parts.length > 0) detail = parts.join(": ")
  } catch {
    detail = text
  }
  return scrub(detail, token) || `HTTP ${status}`
}

async function postOnce(
  submission: HubSpotSubmission,
  config: HubSpotConfig,
  fetchImpl: typeof fetch,
): Promise<HubSpotResult> {
  const url = `${hubSpotFormsHost(config.region)}/submissions/v3/integration/secure/submit/${config.portalId}/${submission.formGuid}`
  const payload: {
    fields: HubSpotField[]
    context: HubSpotContext
    legalConsentOptions?: HubSpotLegalConsent
  } = {
    fields: submission.fields,
    context: submission.context,
  }
  if (submission.legalConsentOptions) {
    payload.legalConsentOptions = submission.legalConsentOptions
  }

  try {
    const response = await fetchImpl(url, {
      method: "POST",
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(HUBSPOT_TIMEOUT_MS),
      headers: {
        authorization: `Bearer ${config.token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    })

    if (response.status >= 300 && response.status < 400) {
      return { ok: false, status: response.status, message: "HubSpot returned a redirect" }
    }

    if (response.status >= 200 && response.status < 300) {
      return { ok: true, status: response.status }
    }

    const text = await response.text().catch(() => "")
    return {
      ok: false,
      status: response.status,
      message: errorDetail(response.status, text, config.token),
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "HubSpot submit failed"
    return { ok: false, status: 0, message: scrub(message, config.token) }
  }
}

export async function submitHubSpotForm(
  submission: HubSpotSubmission,
  config = readHubSpotConfig(),
  fetchImpl: typeof fetch = fetch,
): Promise<HubSpotResult> {
  if (!config) {
    return { ok: false, status: 0, message: "Missing HubSpot configuration" }
  }
  if (!FORM_GUID.test(submission.formGuid)) {
    return { ok: false, status: 0, message: "Missing HubSpot form id" }
  }

  const first = await postOnce(submission, config, fetchImpl)
  if (first.ok || first.status < 500) return first
  return postOnce(submission, config, fetchImpl)
}
