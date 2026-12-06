export const leadNeedValues = [
  "automate_workflow",
  "ai_reliability",
  "human_operations",
  "growth_funnel",
  "qa_team",
  "engineering_project",
  "other",
] as const

export type LeadNeed = (typeof leadNeedValues)[number]

export const leadNeedLabels: Record<LeadNeed, string> = {
  automate_workflow: "Automate a workflow",
  ai_reliability: "Make an AI feature reliable",
  human_operations: "Human review and operations",
  growth_funnel: "Rebuild our growth funnel",
  qa_team: "A dedicated QA team",
  engineering_project: "Engineering project (web, MVP, custom)",
  other: "Something else",
}

export const leadNeedOptions = leadNeedValues.map((value) => ({
  value,
  label: leadNeedLabels[value],
}))

export function isLeadNeed(value: string): value is LeadNeed {
  return (leadNeedValues as readonly string[]).includes(value)
}

export function leadNeedLabel(value: string) {
  if (isLeadNeed(value)) return leadNeedLabels[value]
  return ""
}
