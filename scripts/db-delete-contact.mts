import path from "node:path"
import { fileURLToPath } from "node:url"

import { emailSchema } from "../lib/forms/schema.ts"
import { deleteSubmissionsByEmail } from "../lib/db/submissions.ts"
import { loadLocalEnv } from "./load-env.mts"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

function databaseHost(url: string) {
  try {
    return new URL(url).host
  } catch {
    return ""
  }
}

async function main() {
  loadLocalEnv(root)
  const email = emailSchema.safeParse(process.argv[2] ?? "")
  if (!email.success) {
    console.error("Usage: npm run db:delete-contact -- person@example.com")
    process.exit(1)
  }
  const url = process.env.DATABASE_URL?.trim() ?? ""
  const host = databaseHost(url)
  if (!host) {
    console.error("DATABASE_URL is missing")
    process.exit(1)
  }
  const deleted = await deleteSubmissionsByEmail(email.data, url)
  console.log(`deleted ${deleted} row(s) for ${email.data} on ${host}`)
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "delete failed"
  console.error(message.replace(/postgres(?:ql)?:\/\/\S+/gi, "[database]"))
  process.exit(1)
})
