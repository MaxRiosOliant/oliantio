import { readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { neon } from "@neondatabase/serverless"

import { loadLocalEnv } from "./load-env.mts"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

function databaseHost(url: string) {
  try {
    const parsed = new URL(url)
    return parsed.host
  } catch {
    return ""
  }
}

function statements(file: string) {
  return file
    .split(/;\s*(?:\r?\n|$)/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
}

async function main() {
  loadLocalEnv(root)
  const url = process.env.DATABASE_URL?.trim() ?? ""
  if (!url) {
    console.error("DATABASE_URL is missing")
    process.exit(1)
  }
  const host = databaseHost(url)
  if (!host) {
    console.error("DATABASE_URL is not a valid URL")
    process.exit(1)
  }

  const sql = neon(url)
  console.log(`migrating ${host}`)
  await sql.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
      version text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )`,
  )

  const directory = path.join(root, "db", "migrations")
  const files = ["001_form_submissions.sql", "002_form_submissions_error.sql", "003_form_blocklist.sql"]
  for (const file of files) {
    const version = file.replace(/\.sql$/, "")
    const applied = await sql`SELECT version FROM schema_migrations WHERE version = ${version}`
    if (applied.length > 0) {
      console.log(`already applied ${version}`)
      continue
    }
    const source = readFileSync(path.join(directory, file), "utf8")
    for (const statement of statements(source)) {
      await sql.query(statement)
    }
    await sql`INSERT INTO schema_migrations (version) VALUES (${version})`
    console.log(`applied ${version}`)
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "migration failed"
  console.error(message.replace(/postgres(?:ql)?:\/\/\S+/gi, "[database]"))
  process.exit(1)
})
