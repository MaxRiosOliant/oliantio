import * as z from "zod"

import { leadNeedValues } from "./lead-need.ts"

const requiredText = z
  .string({ error: "This field is required." })
  .trim()
  .min(1, "This field is required.")
  .max(256, "Must be 256 characters or fewer.")

const optionalText = z.string().trim().max(256, "Must be 256 characters or fewer.").default("")

export const emailSchema = z
  .string({ error: "Enter a valid email address." })
  .trim()
  .min(1, "Enter a valid email address.")
  .max(254, "Enter a valid email address.")
  .pipe(z.email("Enter a valid email address."))

const pageUrlSchema = z.string().trim().max(2000).default("")

/** Hidden fields. Invalid or oversized values are dropped instead of failing the form. */
function trackedString(max: number) {
  return z.string().catch("").transform((value) =>
    value
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max),
  )
}

const attributionSchema = {
  pageUrl: pageUrlSchema,
  pageName: trackedString(300),
  utm_source: trackedString(200),
  utm_medium: trackedString(200),
  utm_campaign: trackedString(200),
}

export const scheduleTopics = [
  "Web Development",
  "QA & Testing",
  "Digital Marketing",
  "Other",
] as const

export const scheduleSchema = z.object({
  name: optionalText,
  email: emailSchema,
  message: z
    .string({ error: "This field is required." })
    .trim()
    .min(1, "This field is required.")
    .max(5000, "Must be 5000 characters or fewer."),
  topic: z.union([z.literal(""), z.enum(scheduleTopics)]).default(""),
  ...attributionSchema,
})

export const newsletterSchema = z.object({
  email: emailSchema,
  terms: z.literal(true, { error: "Please confirm you want to receive the newsletter." }),
  ...attributionSchema,
})

export const contactSchema = z.object({
  name: requiredText,
  email: emailSchema,
  company: optionalText,
  leadNeed: z.enum(leadNeedValues, { error: "Select what you would like help with." }),
  message: z
    .string({ error: "This field is required." })
    .trim()
    .min(20, "Enter at least 20 characters.")
    .max(2000, "Must be 2000 characters or fewer."),
  consent: z.literal(true, { error: "Please accept the Privacy Policy." }),
  ...attributionSchema,
})

function isHttpUrl(value: string) {
  try {
    const url = new URL(value)
    return (url.protocol === "http:" || url.protocol === "https:") && url.hostname.length > 0
  } catch {
    return false
  }
}

const HTTP_SCHEME = /^https?:\/\//i
const ANY_SCHEME = /^[a-z][a-z0-9+.-]*:/i

/** HubSpot leaves contact property `website` empty when the value has no http(s) scheme. */
function withHttpScheme(value: string) {
  if (HTTP_SCHEME.test(value)) return value.replace(HTTP_SCHEME, (scheme) => scheme.toLowerCase())
  const scheme = ANY_SCHEME.exec(value)
  if (scheme && !scheme[0].includes(".")) return value
  return `https://${value.replace(/^\/\//, "")}`
}

const websiteSchema = z
  .string({ error: "Enter a valid website URL." })
  .trim()
  .min(1, "Enter a valid website URL.")
  .max(2000, "Enter a valid website URL.")
  .transform(withHttpScheme)
  .refine(isHttpUrl, { message: "Enter a valid website URL." })

export const oliantAiAccessSchema = z.object({
  name: requiredText,
  email: emailSchema,
  company: requiredText,
  website: websiteSchema,
  message: z.string().trim().max(500, "Must be 500 characters or fewer.").default(""),
  consent: z.literal(true, { error: "Please confirm you want to receive Oliant.AI updates." }),
  ...attributionSchema,
})

export type ScheduleInput = z.infer<typeof scheduleSchema>
export type NewsletterInput = z.infer<typeof newsletterSchema>
export type ContactInput = z.infer<typeof contactSchema>
export type OliantAiAccessInput = z.infer<typeof oliantAiAccessSchema>

export function fieldErrorsFrom(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path[0]
    if (typeof key !== "string" || fieldErrors[key]) continue
    fieldErrors[key] = issue.message
  }
  return fieldErrors
}
