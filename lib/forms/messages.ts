export const FORM_SUCCESS = "Thank you! Your submission has been received!"
export const FORM_ERROR = "Oops! Something went wrong while submitting the form."

/** Shown for every accepted Oliant.AI early-access submission, whatever the triage category. */
export const OLIANT_AI_ACCESS_SUCCESS =
  "Thanks, you're on the list. We'll be in touch when a spot opens."

/** Checkbox label. Same words are sent to HubSpot as the communication consent. */
export const OLIANT_AI_ACCESS_CONSENT =
  "I'd like to receive Oliant.AI updates and an invitation when access opens, and I accept the Privacy Policy. You can unsubscribe at any time."

export const formNames = {
  schedule: "Schedule a Call",
  newsletter: "Newsletter",
  contact: "Contact Us",
  oliant_ai_access: "Oliant.AI early access",
} as const

export type FormName = (typeof formNames)[keyof typeof formNames]
