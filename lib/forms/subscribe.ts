import { BUSINESS_UNIT } from "../../config/hubspot.ts"
import { formContext, formGuid, hubspotFields, type HubSpotSubmission } from "../hubspot.ts"

import { hiddenEmailFields } from "./attribution.ts"
import { deliverLead, resolveDelivery, type FormDelivery } from "./deliver.ts"
import { formBody, formSubject, type FormEmail } from "./email.ts"
import { admit, jsonError } from "./http.ts"
import { formNames } from "./messages.ts"
import { fieldErrorsFrom, newsletterSchema, type NewsletterInput } from "./schema.ts"

/** Same words as content/home.ts footer.terms. */
export const NEWSLETTER_CONSENT_TEXT = "Terms and Conditions"

export function newsletterFields(data: NewsletterInput) {
  return [
    { label: "Email", value: data.email },
    { label: "Terms", value: "Yes" },
    ...hiddenEmailFields(data),
  ]
}

export function buildNewsletterEmail(data: NewsletterInput, submittedAt: Date): FormEmail {
  return {
    replyTo: data.email,
    subject: formSubject(formNames.newsletter, data.email),
    text: formBody(newsletterFields(data), data.pageUrl, submittedAt),
  }
}

export function newsletterSubmission(
  data: NewsletterInput,
  cookieHeader: string | null,
): HubSpotSubmission {
  return {
    formGuid: formGuid("HUBSPOT_FORM_NEWSLETTER"),
    fields: hubspotFields([
      { name: "email", value: data.email },
      { name: "business_unit", value: BUSINESS_UNIT },
      { name: "utm_source", value: data.utm_source },
      { name: "utm_medium", value: data.utm_medium },
      { name: "utm_campaign", value: data.utm_campaign },
    ]),
    context: formContext(cookieHeader, data.pageUrl, data.pageName),
    legalConsentOptions: {
      consent: {
        consentToProcess: true,
        text: NEWSLETTER_CONSENT_TEXT,
      },
    },
  }
}

export function handleNewsletter(request: Request, now = Date.now(), delivery?: FormDelivery) {
  return submitNewsletter(request, now, resolveDelivery(delivery))
}

async function submitNewsletter(request: Request, now: number, delivery: FormDelivery) {
  const admission = await admit(request, now)
  if (admission.type === "done") return admission.response

  const parsed = newsletterSchema.safeParse(admission.body)
  if (!parsed.success) return jsonError(400, fieldErrorsFrom(parsed.error))

  const data = parsed.data
  return deliverLead(
    newsletterSubmission(data, request.headers.get("cookie")),
    buildNewsletterEmail(data, new Date(now)),
    delivery,
  )
}

export function POST(request: Request) {
  return handleNewsletter(request)
}
