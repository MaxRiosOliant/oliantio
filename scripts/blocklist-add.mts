import path from "node:path"
import { fileURLToPath } from "node:url"

import { addBlocklistEntry } from "../lib/db/blocklist.ts"
import { resolveBlocklistInput } from "../lib/forms/blocklist.ts"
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
  const resolved = resolveBlocklistInput(process.argv[2] ?? "", process.argv[3])
  if (!resolved.ok) {
    console.error(resolved.message)
    process.exit(1)
  }
  loadLocalEnv(root)
  const url = process.env.DATABASE_URL?.trim() ?? ""
  const host = databaseHost(url)
  if (!host) {
    console.error("DATABASE_URL is missing")
    process.exit(1)
  }
  const result = await addBlocklistEntry({ value: resolved.value, type: resolved.type, note: null }, url)
  const verb = result === "added" ? "added" : "already listed"
  console.log(`${verb} ${resolved.type} ${resolved.value} on ${host}`)
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "blocklist add failed"
  console.error(message.replace(/postgres(?:ql)?:\/\/\S+/gi, "[database]"))
  process.exit(1)
})
