import { BUSINESS_UNIT } from "../../config/hubspot.ts"
import { formContext, formGuid, hubspotFields, type HubSpotSubmission } from "../hubspot.ts"

import { hiddenEmailFields } from "./attribution.ts"
import { deliverLead, resolveDelivery, type FormDelivery } from "./deliver.ts"
import { formBody, formSubject, type FormEmail } from "./email.ts"
import { admitSubmission, holdSubmission, type FormDeps } from "./hold.ts"
import { jsonError } from "./http.ts"
import { formNames } from "./messages.ts"
import { fieldErrorsFrom, newsletterSchema, type NewsletterInput } from "./schema.ts"

/** consentToProcess text. Same words as content/home.ts footer.processingConsent. */
export const NEWSLETTER_CONSENT_TEXT =
  "I agree to the processing of my information as described in the Privacy Policy."

/** Footer checkbox label. Same words as content/home.ts footer.terms. */
export const NEWSLETTER_COMMUNICATION_TEXT =
  "I agree to receive the OLIANT newsletter and accept the Privacy Policy. You can unsubscribe at any time."

const SUBSCRIPTION_ID_ENV = "HUBSPOT_NEWSLETTER_SUBSCRIPTION_ID"
const SUBSCRIPTION_ID = /^[1-9]\d{0,15}$/

export function newsletterSubscriptionId(env: NodeJS.ProcessEnv = process.env): number | null {
  const raw = env[SUBSCRIPTION_ID_ENV]?.trim() ?? ""
  if (!SUBSCRIPTION_ID.test(raw)) return null
  const id = Number(raw)
  return Number.isSafeInteger(id) ? id : null
}

function missingSubscriptionMessage(env: NodeJS.ProcessEnv) {
  const raw = env[SUBSCRIPTION_ID_ENV]?.trim() ?? ""
  const problem = raw === "" ? "is missing" : "is not a subscription id"
  return `Missing HubSpot subscription id: ${SUBSCRIPTION_ID_ENV} ${problem}`
}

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
  env: NodeJS.ProcessEnv = process.env,
): HubSpotSubmission {
  const subscriptionTypeId = newsletterSubscriptionId(env)
  const submission: HubSpotSubmission = {
    formGuid: formGuid("HUBSPOT_FORM_NEWSLETTER", env),
    fields: hubspotFields([
      { name: "email", value: data.email },
      { name: "business_unit", value: BUSINESS_UNIT },
      { name: "utm_source", value: data.utm_source },
      { name: "utm_medium", value: data.utm_medium },
      { name: "utm_campaign", value: data.utm_campaign },
    ]),
    context: formContext(cookieHeader, data.pageUrl, data.pageName),
  }
  if (subscriptionTypeId === null) return submission
  submission.legalConsentOptions = {
    consent: {
      consentToProcess: true,
      text: NEWSLETTER_CONSENT_TEXT,
      communications: [
        {
          value: true,
          subscriptionTypeId,
          text: NEWSLETTER_COMMUNICATION_TEXT,
        },
      ],
    },
  }
  return submission
}

export function handleNewsletter(
  request: Request,
  now = Date.now(),
  delivery?: FormDelivery,
  env: NodeJS.ProcessEnv = process.env,
  deps: FormDeps = {},
) {
  return submitNewsletter(request, now, resolveDelivery(delivery), env, deps)
}

async function submitNewsletter(
  request: Request,
  now: number,
  delivery: FormDelivery,
  env: NodeJS.ProcessEnv,
  deps: FormDeps,
) {
  const admission = await admitSubmission(request, now, deps)
  if (admission.type === "done") return admission.response
  if (admission.type === "honeypot") {
    return holdSubmission("newsletter", admission.body, "honeypot", "honeypot", deps.save)
  }
  if (admission.type === "blocked") {
    return holdSubmission("newsletter", admission.body, "blocked", admission.reason, deps.save)
  }

  const parsed = newsletterSchema.safeParse(admission.body)
  if (!parsed.success) return jsonError(400, fieldErrorsFrom(parsed.error))

  const data = parsed.data
  const gated =
    newsletterSubscriptionId(env) === null
      ? {
          ...delivery,
          submitHubSpot: async () => ({
            ok: false as const,
            status: 0,
            message: missingSubscriptionMessage(env),
          }),
        }
      : delivery
  return deliverLead(
    newsletterSubmission(data, request.headers.get("cookie"), env),
    buildNewsletterEmail(data, new Date(now)),
    gated,
  )
}

export function POST(request: Request) {
  return handleNewsletter(request)
}
