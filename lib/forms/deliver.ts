import type { FormEmail } from "./email.ts"
import { formBody, formSubject, sendFormEmail } from "./email.ts"
import { jsonError, jsonOk } from "./http.ts"
import { emailSchema } from "./schema.ts"
import { submitHubSpotForm, type HubSpotResult, type HubSpotSubmission } from "../hubspot.ts"

export type FormDelivery = {
  submitHubSpot?: (submission: HubSpotSubmission) => Promise<HubSpotResult>
  sendEmail?: (message: FormEmail) => Promise<void>
}

type SendEmail = (message: FormEmail) => Promise<void>

/**
 * Tests pass the Resend function directly. That path skips HubSpot so the
 * fallback email can be asserted without a network call. Production calls
 * the handlers with no third argument.
 */
export function resolveDelivery(delivery?: FormDelivery | SendEmail): FormDelivery {
  if (typeof delivery === "function") {
    return {
      submitHubSpot: async () => ({ ok: false, status: 503, message: "HubSpot unavailable" }),
      sendEmail: delivery,
    }
  }
  return delivery ?? {}
}

export type LeadDelivery = {
  response: Response
  hubspotOk: boolean
  emailed: boolean
}

export async function deliverLead(
  submission: HubSpotSubmission,
  email: FormEmail,
  delivery: FormDelivery = {},
) {
  const outcome = await deliverLeadOutcome(submission, email, delivery)
  return outcome.response
}

export async function deliverLeadOutcome(
  submission: HubSpotSubmission,
  email: FormEmail,
  delivery: FormDelivery = {},
): Promise<LeadDelivery> {
  const submit = delivery.submitHubSpot ?? submitHubSpotForm
  const send = delivery.sendEmail ?? sendFormEmail

  let result: HubSpotResult
  try {
    result = await submit(submission)
  } catch (error) {
    const message = error instanceof Error ? error.message : "HubSpot submit failed"
    result = { ok: false, status: 0, message }
  }

  if (!result.ok) {
    const body = result.body !== undefined ? ` body=${result.body}` : ""
    console.error(
      `hubspot submit failed status=${result.status} message=${result.message}${body} errors=${JSON.stringify(result.errors ?? [])}`,
    )
    try {
      await send(email)
    } catch (error) {
      const message = error instanceof Error ? error.message : "Form email failed"
      console.error(`form error ${message}`)
      return { response: jsonError(500), hubspotOk: false, emailed: false }
    }
    return { response: jsonOk(), hubspotOk: false, emailed: true }
  }

  console.info(
    `hubspot submit ok status=${result.status} form=…${result.formId.slice(-6)} host=${result.host}`,
  )
  return { response: jsonOk(), hubspotOk: true, emailed: false }
}

const RAW_VALUE_MAX = 8_000

type Parsed<T> = { success: true; data: T } | { success: false }

function rawFieldValue(value: unknown) {
  const text = typeof value === "string" ? value : (JSON.stringify(value) ?? "")
  if (text.length <= RAW_VALUE_MAX) return text
  return `${text.slice(0, RAW_VALUE_MAX)}…`
}

function replyToForBlocked(body: unknown) {
  const email = body && typeof body === "object" ? (body as { email?: unknown }).email : undefined
  if (typeof email === "string") {
    const parsed = emailSchema.safeParse(email)
    if (parsed.success) return parsed.data
  }
  const inbox = emailSchema.safeParse(process.env.FORM_TO_EMAIL ?? "")
  if (inbox.success) return inbox.data
  return "no-reply@oliant.io"
}

/** Used when the honeypot tripped and the body does not match the form schema. */
function rawBlockedEmail(body: unknown, submittedAt: Date): FormEmail {
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {}
  const fields = Object.entries(record)
    .filter(([key]) => key !== "pageUrl")
    .map(([key, value]) => ({ label: key, value: rawFieldValue(value) }))
  const pageUrl = typeof record.pageUrl === "string" ? record.pageUrl : ""
  const name = typeof record.name === "string" ? record.name.trim() : ""
  const email = typeof record.email === "string" ? record.email.trim() : ""
  return {
    replyTo: replyToForBlocked(body),
    subject: formSubject("Form submission", name || email || "unknown"),
    text: formBody(fields, pageUrl, submittedAt),
  }
}

/**
 * Honeypot hits stay out of HubSpot. The lead is emailed to FORM_TO_EMAIL so a
 * person caught by autofill is not dropped. The sender still sees success.
 */
export async function deliverBlockedLead<T>(
  body: unknown,
  schema: { safeParse: (data: unknown) => Parsed<T> },
  buildEmail: (data: T, submittedAt: Date) => FormEmail,
  now: number,
  delivery: FormDelivery,
) {
  const submittedAt = new Date(now)
  const parsed = schema.safeParse(body)
  const email = parsed.success ? buildEmail(parsed.data, submittedAt) : rawBlockedEmail(body, submittedAt)
  const send = delivery.sendEmail ?? sendFormEmail
  try {
    await send({ ...email, subject: `[Honeypot blocked] ${email.subject}` })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Form email failed"
    console.error(`form error ${message}`)
    return jsonError(500)
  }
  return jsonOk(false)
}
