import { neon } from "@neondatabase/serverless"

import { isBlocklistType, type BlocklistEntry, type BlocklistType } from "../forms/blocklist.ts"
import { safeError } from "../forms/redact.ts"

function databaseUrl(value = process.env.DATABASE_URL) {
  return value?.trim() ?? ""
}

export async function loadBlocklistEntries(url = databaseUrl()): Promise<BlocklistEntry[]> {
  if (!url) return []
  try {
    const sql = neon(url)
    const rows = await sql`
      SELECT value, type
      FROM form_blocklist
      ORDER BY created_at ASC, value ASC
    `
    const entries: BlocklistEntry[] = []
    for (const row of rows) {
      const type = row.type
      const value = row.value
      if (typeof type !== "string" || typeof value !== "string" || !isBlocklistType(type)) continue
      entries.push({ value, type })
    }
    return entries
  } catch (error) {
    console.error(`form blocklist failed ${safeError(error)}`)
    return []
  }
}

export async function addBlocklistEntry(
  entry: { value: string; type: BlocklistType; note: string | null },
  url = databaseUrl(),
): Promise<"added" | "exists"> {
  if (!url) throw new Error("DATABASE_URL is missing")
  const sql = neon(url)
  const rows = await sql`
    INSERT INTO form_blocklist (value, type, note)
    VALUES (${entry.value}, ${entry.type}, ${entry.note})
    ON CONFLICT (value, type) DO NOTHING
    RETURNING value
  `
  return rows.length > 0 ? "added" : "exists"
}
