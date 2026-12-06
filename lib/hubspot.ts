import { BUSINESS_UNIT, hubspotAccount } from "../config/hubspot.ts"
import { oneLine, safePageUrl } from "./forms/email.ts"

/**
 * Server-only HubSpot Forms client. This account rejects private app tokens,
 * so submits use the unauthenticated Forms API. Do not import this module from
 * a client component.
 *
 * HubSpot's Forms reference lists https://api.hsforms.com, which is hublet na1.
 * This portal's tracking code sets hublet na2, and GET
 * https://api.hsforms.com/embed/v3/form/246357902/{formGuid} answers 307 to
 * forms-na2.hsforms.com. Submits for a hublet other than na1 go to
 * https://api-{hublet}.hsforms.com.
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

export type HubSpotCommunicationConsent = {
  value: true
  subscriptionTypeId: number
  text: string
}

export type HubSpotLegalConsent = {
  consent: {
    consentToProcess: true
    text: string
    communications: HubSpotCommunicationConsent[]
  }
}

export type HubSpotSubmission = {
  formGuid: string
  /** Env var the form id was read from. Used only in the failure log. */
  formIdEnv?: string
  fields: HubSpotField[]
  context: HubSpotContext
  legalConsentOptions?: HubSpotLegalConsent
}

export type HubSpotConfig = {
  portalId: string
  region: string
}

export type HubSpotFieldError = {
  errorType?: string
  message?: string
  name?: string
}

export type HubSpotResult =
  | { ok: true; status: number; host: string; formId: string }
  | { ok: false; status: number; message: string; errors?: HubSpotFieldError[]; body?: string }

export function hubSpotFormsHost(region: string = hubspotAccount.region) {
  const hublet = region.trim().toLowerCase() || hubspotAccount.region
  if (hublet === "na1" || !HUBLET.test(hublet)) return NA1_HOST
  return `https://api-${hublet}.hsforms.com`
}

export function readHubSpotConfig(env: NodeJS.ProcessEnv = process.env): HubSpotConfig | null {
  const configured = env.HUBSPOT_PORTAL_ID?.trim() ?? ""
  const portalId = configured || hubspotAccount.portalId
  if (!PORTAL_ID.test(portalId)) return null
  return {
    portalId,
    region: env.HUBSPOT_REGION?.trim() || hubspotAccount.region,
  }
}

export function formGuid(envName: string, env: NodeJS.ProcessEnv = process.env) {
  return env[envName]?.trim() ?? ""
}

/** Turn HTML entities back into characters. Field values are plain text. */
function plainText(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(?:39|x27|38);/g, (entity) => (entity === "&#38;" ? "&" : "'"))
}

export function hubspotFields(
  inputs: Array<{ name: string; value: string; multiline?: boolean }>,
): HubSpotField[] {
  const fields: HubSpotField[] = []
  for (const input of inputs) {
    const cleaned = input.multiline
      ? input.value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim()
      : input.value.replace(/[\u0000-\u001F\u007F]+/g, " ").replace(/[ \t]+/g, " ").trim()
    const value = input.name === "business_unit" ? BUSINESS_UNIT : plainText(cleaned)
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

function missingFormIdMessage(submission: HubSpotSubmission) {
  const name = submission.formIdEnv
  if (!name) return "Missing HubSpot form id"
  const problem = submission.formGuid
    ? `is not a form id (length ${submission.formGuid.length})`
    : "is missing"
  return `Missing HubSpot form id: ${name} ${problem}`
}

function scrub(message: string) {
  return message.replace(/\s+/g, " ").trim().slice(0, 500)
}

/** One log line. Collapses whitespace, then keeps the first 200 characters. */
function bodySnippet(text: string) {
  return text.replace(/\s+/g, " ").trim().slice(0, 200)
}

function isJsonObject(text: string) {
  try {
    const parsed = JSON.parse(text) as unknown
    return typeof parsed === "object" && parsed !== null
  } catch {
    return false
  }
}

function fieldErrors(text: string): HubSpotFieldError[] {
  try {
    const parsed = JSON.parse(text) as { errors?: unknown }
    if (!Array.isArray(parsed.errors)) return []
    return parsed.errors.flatMap((item) => {
      if (!item || typeof item !== "object") return []
      const record = item as Record<string, unknown>
      const error: HubSpotFieldError = {}
      if (typeof record.errorType === "string") error.errorType = scrub(record.errorType)
      if (typeof record.message === "string") error.message = scrub(record.message)
      if (typeof record.name === "string") error.name = scrub(record.name)
      return [error]
    })
  } catch {
    return []
  }
}

function errorDetail(status: number, text: string, errors: HubSpotFieldError[]) {
  let detail = text
  try {
    const parsed = JSON.parse(text) as { message?: unknown }
    const parts = [parsed.message, errors[0]?.errorType, errors[0]?.message].filter(
      (part): part is string => typeof part === "string" && part.trim() !== "",
    )
    if (parts.length > 0) detail = parts.join(": ")
  } catch {
    detail = text
  }
  return scrub(detail) || `HTTP ${status}`
}

async function postOnce(
  submission: HubSpotSubmission,
  config: HubSpotConfig,
  fetchImpl: typeof fetch,
): Promise<HubSpotResult> {
  const host = hubSpotFormsHost(config.region)
  const url = `${host}/submissions/v3/integration/submit/${config.portalId}/${submission.formGuid}`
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
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    })

    const text = await response.text().catch(() => "")
    const body = bodySnippet(text)
    if (response.status === 200 && isJsonObject(text)) {
      return { ok: true, status: 200, host, formId: submission.formGuid }
    }

    const json = isJsonObject(text)
    const errors = json ? fieldErrors(text) : []
    const message =
      response.status >= 300 && response.status < 400
        ? "HubSpot returned a redirect"
        : json
          ? errorDetail(response.status, text, errors)
          : "HubSpot response was not JSON"
    return { ok: false, status: response.status, message, errors, body }
  } catch (error) {
    const message = error instanceof Error ? error.message : "HubSpot submit failed"
    return { ok: false, status: 0, message: scrub(message) }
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
    return { ok: false, status: 0, message: missingFormIdMessage(submission) }
  }

  const first = await postOnce(submission, config, fetchImpl)
  if (first.ok || first.status < 500) return first
  return postOnce(submission, config, fetchImpl)
}
