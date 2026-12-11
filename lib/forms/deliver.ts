import type { FormEmail } from "./email.ts"
import { sendFormEmail } from "./email.ts"
import { jsonError, jsonOk } from "./http.ts"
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
