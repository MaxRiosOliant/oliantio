import { BUSINESS_UNIT } from "../../config/hubspot.ts"
import { formContext, hubspotFields, type HubSpotSubmission } from "../hubspot.ts"

import { hiddenEmailFields } from "./attribution.ts"
import { resolveDelivery, type FormDelivery } from "./deliver.ts"
import { routeSubmission } from "./triage-route.ts"
import { formBody, formSubject, type FormEmail } from "./email.ts"
import { admitSubmission, holdSubmission, type FormDeps } from "./hold.ts"
import { jsonError } from "./http.ts"
import { leadNeedLabel } from "./lead-need.ts"
import { personNameFields } from "./name.ts"
import { contactSchema, fieldErrorsFrom, type ContactInput } from "./schema.ts"

export function contactFields(data: ContactInput) {
  return [
    { label: "Name", value: data.name },
    { label: "Work email", value: data.email },
    { label: "Company", value: data.company },
    { label: "What would you like help with?", value: leadNeedLabel(data.leadNeed) },
    { label: "lead_need", value: data.leadNeed },
    { label: "Message", value: data.message },
    { label: "Consent", value: "Yes" },
    ...hiddenEmailFields(data),
  ]
}

export function buildContactEmail(data: ContactInput, submittedAt: Date): FormEmail {
  return {
    replyTo: data.email,
    subject: formSubject(`Contact: ${leadNeedLabel(data.leadNeed)}`, data.name),
    text: formBody(contactFields(data), data.pageUrl, submittedAt),
  }
}

/** Contact Us form id. Reads HUBSPOT_FORM_CONTACT and nothing else. */
export function contactFormId(env: NodeJS.ProcessEnv = process.env) {
  return (env.HUBSPOT_FORM_CONTACT ?? "").trim().replace(/^['"]|['"]$/g, "").trim()
}

export function contactSubmission(data: ContactInput, cookieHeader: string | null): HubSpotSubmission {
  return {
    formGuid: contactFormId(),
    formIdEnv: "HUBSPOT_FORM_CONTACT",
    fields: hubspotFields([
      { name: "email", value: data.email },
      ...personNameFields(data.name),
      { name: "company", value: data.company },
      { name: "message", value: data.message, multiline: true },
      { name: "business_unit", value: BUSINESS_UNIT },
      { name: "lead_need", value: data.leadNeed },
      { name: "utm_source", value: data.utm_source },
      { name: "utm_medium", value: data.utm_medium },
      { name: "utm_campaign", value: data.utm_campaign },
    ]),
    context: formContext(cookieHeader, data.pageUrl, data.pageName),
  }
}

export function handleContact(
  request: Request,
  now = Date.now(),
  delivery?: FormDelivery | ((message: FormEmail) => Promise<void>),
  deps: FormDeps = {},
) {
  return submitContact(request, now, resolveDelivery(delivery), deps)
}

async function submitContact(request: Request, now: number, delivery: FormDelivery, deps: FormDeps) {
  const admission = await admitSubmission(request, now, deps)
  if (admission.type === "done") return admission.response
  if (admission.type === "honeypot") {
    return holdSubmission("contact", admission.body, "honeypot", "honeypot", deps.save)
  }
  if (admission.type === "blocked") {
    return holdSubmission("contact", admission.body, "blocked", admission.reason, deps.save)
  }

  const parsed = contactSchema.safeParse(admission.body)
  if (!parsed.success) return jsonError(400, fieldErrorsFrom(parsed.error))

  const data = parsed.data
  return routeSubmission(
    {
      form: "contact",
      name: data.name,
      email: data.email,
      company: data.company,
      leadNeed: data.leadNeed,
      message: data.message,
      pageUrl: data.pageUrl,
      utmSource: data.utm_source,
      utmMedium: data.utm_medium,
      utmCampaign: data.utm_campaign,
      consent: true,
      submission: contactSubmission(data, request.headers.get("cookie")),
      emailMessage: buildContactEmail(data, new Date(now)),
      delivery,
    },
  )
}

export function POST(request: Request) {
  return handleContact(request)
}
