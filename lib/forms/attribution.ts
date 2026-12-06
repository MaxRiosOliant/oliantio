import { BUSINESS_UNIT } from "../../config/hubspot.ts"

import type { LabeledField } from "./email.ts"

export function hiddenEmailFields(data: {
  pageName: string
  utm_source: string
  utm_medium: string
  utm_campaign: string
}): LabeledField[] {
  return [
    { label: "Page name", value: data.pageName },
    { label: "business_unit", value: BUSINESS_UNIT },
    { label: "utm_source", value: data.utm_source },
    { label: "utm_medium", value: data.utm_medium },
    { label: "utm_campaign", value: data.utm_campaign },
  ]
}
