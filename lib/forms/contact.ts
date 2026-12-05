import { BUSINESS_UNIT } from "../../config/hubspot.ts"
import { formContext, formGuid, hubspotFields, type HubSpotSubmission } from "../hubspot.ts"

import { hiddenEmailFields } from "./attribution.ts"
import { deliverLead, resolveDelivery, type FormDelivery } from "./deliver.ts"
import { formBody, formSubject, type FormEmail } from "./email.ts"
import { admit, jsonError } from "./http.ts"
import { leadNeedLabel } from "./lead-need.ts"
import { contactSchema, fieldErrorsFrom, type ContactInput } from "./schema.ts"
import { contactTopicLabel } from "./topics.ts"

export function contactFields(data: ContactInput) {
  return [
    { label: "Name", value: data.name },
    { label: "Work email", value: data.email },
    { label: "Company", value: data.company },
    { label: "What would you like help with?", value: leadNeedLabel(data.leadNeed) },
    { label: "lead_need", value: data.leadNeed },
    { label: "What can we help with?", value: contactTopicLabel(data.topic) },
    { label: "Message", value: data.message },
    { label: "Consent", value: "Yes" },
    ...hiddenEmailFields(data),
  ]
}

export function buildContactEmail(data: ContactInput, submittedAt: Date): FormEmail {
  return {
    replyTo: data.email,
    subject: formSubject(`Contact: ${contactTopicLabel(data.topic)}`, data.name),
    text: formBody(contactFields(data), data.pageUrl, submittedAt),
  }
}

function contactMessage(data: ContactInput) {
  const topic = contactTopicLabel(data.topic)
  if (!topic) return data.message
  return `${data.message}\n\nWhat can we help with: ${topic}`
}

export function contactSubmission(data: ContactInput, cookieHeader: string | null): HubSpotSubmission {
  return {
    formGuid: formGuid("HUBSPOT_FORM_CONTACT"),
    fields: hubspotFields([
      { name: "email", value: data.email },
      { name: "firstname", value: data.name },
      { name: "company", value: data.company },
      { name: "message", value: contactMessage(data), multiline: true },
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
) {
  return submitContact(request, now, resolveDelivery(delivery))
}

async function submitContact(request: Request, now: number, delivery: FormDelivery) {
  const admission = await admit(request, now)
  if (admission.type === "done") return admission.response

  const parsed = contactSchema.safeParse(admission.body)
  if (!parsed.success) return jsonError(400, fieldErrorsFrom(parsed.error))

  const data = parsed.data
  return deliverLead(
    contactSubmission(data, request.headers.get("cookie")),
    buildContactEmail(data, new Date(now)),
    delivery,
  )
}

export function POST(request: Request) {
  return handleContact(request)
}
