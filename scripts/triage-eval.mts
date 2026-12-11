import { readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { classifySubmission, type TriageCategory, type TriageForm } from "../lib/triage.ts"
import { loadLocalEnv } from "./load-env.mts"

type Fixture = {
  id: string
  expected: TriageCategory | TriageCategory[]
  form: TriageForm
  name: string
  email: string
  company: string
  leadNeed: string
  message: string
  page: string
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

function matches(expected: Fixture["expected"], actual: TriageCategory) {
  return Array.isArray(expected) ? expected.includes(actual) : expected === actual
}

function expectedLabel(expected: Fixture["expected"]) {
  return Array.isArray(expected) ? expected.join("|") : expected
}

function pad(value: string, width: number) {
  const text = value.replace(/\|/g, "/").replace(/\s+/g, " ").trim()
  return (text.length > width ? `${text.slice(0, width - 1)}…` : text).padEnd(width)
}

async function main() {
  loadLocalEnv(root)
  if (!process.env.OPENAI_API_KEY?.trim() || !process.env.OPENAI_MODEL?.trim()) {
    console.error("Set OPENAI_API_KEY and OPENAI_MODEL. This script is manual and is not part of CI.")
    process.exit(2)
  }
  process.env.TRIAGE_ENABLED = "true"

  const fixtures = JSON.parse(readFileSync(path.join(root, "tests", "triage.fixtures.json"), "utf8")) as {
    cases: Fixture[]
  }

  const header = ["id", "expected", "actual", "confidence", "match", "reason"]
  const widths = [32, 24, 14, 12, 5, 48]
  console.log(header.map((cell, index) => pad(cell, widths[index] ?? 12)).join("  "))
  let passed = 0
  for (const fixture of fixtures.cases) {
    const decision = await classifySubmission({
      form: fixture.form,
      name: fixture.name,
      email: fixture.email,
      company: fixture.company,
      leadNeed: fixture.leadNeed,
      message: fixture.message,
      page: fixture.page,
    })
    const ok = matches(fixture.expected, decision.category)
    if (ok) passed += 1
    const row = [
      fixture.id,
      expectedLabel(fixture.expected),
      decision.category,
      decision.confidence === null ? "" : String(decision.confidence),
      ok ? "yes" : "NO",
      decision.reason,
    ]
    console.log(row.map((cell, index) => pad(cell, widths[index] ?? 12)).join("  "))
    await new Promise((resolve) => setTimeout(resolve, 300))
  }
  console.log(`${passed}/${fixtures.cases.length} matched`)
  if (passed !== fixtures.cases.length) process.exit(1)
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.name : "eval failed"
  console.error(message)
  process.exit(1)
})
