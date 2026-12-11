import { execSync } from "node:child_process"
import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"

import AxeBuilder from "@axe-core/playwright"
import { chromium, webkit } from "@playwright/test"

// Edit this list. Paths are relative to BASE_URL.
// Solution and technology pages are the current service routes.
const pages = [
  { name: "home", path: "/" },
  { name: "brand-check", path: "/brand-check" },
  { name: "contact-us", path: "/contact-us" },
  { name: "custom-development", path: "/services/custom-development" },
  { name: "google-cloud-platform", path: "/services/development/google-cloud-platform" },
  { name: "vibe-coding", path: "/articles/vibe-coding" },
  { name: "ai-engineering", path: "/solutions/ai-engineering" },
  { name: "human-operations", path: "/solutions/human-operations" },
  { name: "ai-quality", path: "/solutions/ai-quality" },
  { name: "growth-systems", path: "/services/digital-marketing-seo" },
  { name: "how-we-work", path: "/how-we-work" },
  { name: "delivery-regions", path: "/delivery-regions" },
  { name: "case-studies", path: "/case-studies" },
  { name: "gmail-thread-tracking", path: "/case-studies/gmail-thread-tracking" },
  { name: "agentic-contractor-payments", path: "/case-studies/agentic-contractor-payments" },
]

const viewports = [
  { name: "phone-sm", width: 375, height: 667, browsers: ["chromium", "webkit"] },
  { name: "phone", width: 393, height: 852, browsers: ["chromium", "webkit"] },
  { name: "tablet", width: 820, height: 1180, browsers: ["chromium"] },
  { name: "laptop", width: 1366, height: 768, browsers: ["chromium"] },
  { name: "desktop", width: 1920, height: 1080, browsers: ["chromium"] },
]

const browsers = { chromium, webkit }
const impactRank = { critical: 0, serious: 1, moderate: 2, minor: 3 }

const baseUrl = process.env.BASE_URL?.replace(/\/+$/, "")
if (!baseUrl) {
  console.error("Set BASE_URL, for example BASE_URL=http://localhost:3000 npm run visual:check")
  process.exit(1)
}

const headers = process.env.VERCEL_BYPASS
  ? {
      "x-vercel-protection-bypass": process.env.VERCEL_BYPASS,
      "x-vercel-set-bypass-cookie": "true",
    }
  : undefined

function branchName() {
  const fromEnv = process.env.VISUAL_CHECK_BRANCH?.trim()
  if (fromEnv) return fromEnv
  try {
    return execSync("git rev-parse --abbrev-ref HEAD", { encoding: "utf8" }).trim()
  } catch {
    return "unknown"
  }
}

function localDate() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  return `${now.getFullYear()}-${month}-${day}`
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

function escapeMd(value) {
  return value.replaceAll("|", "\\|").replace(/\s+/g, " ").trim()
}

function isVercelLogin(pageUrl, title) {
  let hostname = ""
  try {
    hostname = new URL(pageUrl).hostname
  } catch {
    hostname = ""
  }
  const onVercelCom = hostname === "vercel.com" || hostname.endsWith(".vercel.com")
  return onVercelCom || title.includes("Log in to Vercel")
}

const branch = branchName()
const date = localDate()
const folderName = `${date}-${branch.replace(/[^\w.-]+/g, "-")}`
const outDir = path.join("visual-checks", folderName)
await mkdir(outDir, { recursive: true })

const shots = []
const violations = []
const failures = []
let incomplete = 0
let runs = 0

async function settle(page) {
  await page.evaluate(async () => {
    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    await Promise.race([document.fonts.ready, delay(10000)])
    const pageHeight = () =>
      Math.max(document.body?.scrollHeight ?? 0, document.documentElement?.scrollHeight ?? 0)
    let y = 0
    let steps = 0
    while (y < pageHeight() && steps < 80) {
      window.scrollTo(0, y)
      await delay(40)
      y += window.innerHeight || 800
      steps += 1
    }
    window.scrollTo(0, 0)
    await Promise.race([
      Promise.all(
        [...document.images].map(
          (img) =>
            img.complete
              ? Promise.resolve()
              : new Promise((resolve) => {
                  img.addEventListener("load", resolve, { once: true })
                  img.addEventListener("error", resolve, { once: true })
                }),
        ),
      ),
      delay(8000),
    ])
  })
  await page.waitForFunction(
    () => {
      const root = document.querySelector("[data-contrast-root]")
      if (!root) return true
      return root.getAttribute("data-contrast-ready") === "true"
    },
    { timeout: 15000 },
  )
}

for (const browserName of ["chromium", "webkit"]) {
  const browserType = browsers[browserName]
  const browserViewports = viewports.filter((viewport) => viewport.browsers.includes(browserName))
  if (browserViewports.length === 0) continue

  let browser
  try {
    browser = await browserType.launch({ headless: true })
  } catch (error) {
    console.error(
      `Could not launch ${browserName}. Install browsers with: npx playwright install chromium webkit`,
    )
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  }

  for (const viewport of browserViewports) {
    const mobile = viewport.width <= 393
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
      isMobile: mobile,
      hasTouch: mobile,
      extraHTTPHeaders: headers,
    })
    const page = await context.newPage()
    page.setDefaultTimeout(120000)

    for (const entry of pages) {
      const url = new URL(entry.path, `${baseUrl}/`).toString()
      const fileName = `${browserName}-${viewport.name}-${entry.name}.png`
      const label = `${browserName} ${viewport.name}`
      try {
        console.log(`opening ${label} ${entry.path}`)
        const response = await page.goto(url, { waitUntil: "load", timeout: 120000 })
        const title = await page.title()
        if (isVercelLogin(page.url(), title)) {
          console.error("Preview is behind Vercel login: set VERCEL_BYPASS")
          await browser.close()
          process.exit(1)
        }
        const status = response?.status() ?? 0
        if (status >= 400) {
          failures.push(`${label} ${entry.path} returned ${status}`)
          continue
        }
        await settle(page)
        await page.screenshot({ path: path.join(outDir, fileName), fullPage: true })
        shots.push({ page: entry.name, path: entry.path, label, fileName })
        const results = await new AxeBuilder({ page }).analyze()
        runs += 1
        incomplete += results.incomplete?.length ?? 0
        for (const violation of results.violations) {
          for (const node of violation.nodes) {
            violations.push({
              id: violation.id,
              impact: violation.impact ?? node.impact ?? "minor",
              description: violation.description,
              help: violation.help,
              helpUrl: violation.helpUrl,
              page: entry.name,
              path: entry.path,
              label,
              target: node.target.join(" "),
              html: node.html,
              summary: node.failureSummary ?? "",
            })
          }
        }
        console.log(`${label} ${entry.path} ${status}`)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        failures.push(`${label} ${entry.path} failed: ${message}`)
        console.error(`${label} ${entry.path} failed: ${message}`)
      }
    }

    await context.close()
  }

  await browser.close()
}

const columns = []
for (const browserName of ["chromium", "webkit"]) {
  for (const viewport of viewports) {
    if (viewport.browsers.includes(browserName)) columns.push(`${browserName} ${viewport.name}`)
  }
}

const shotsByPage = new Map()
for (const shot of shots) {
  const row = shotsByPage.get(shot.page) ?? new Map()
  row.set(shot.label, shot.fileName)
  shotsByPage.set(shot.page, row)
}

const headerCells = columns.map((column) => `<th scope="col">${escapeHtml(column)}</th>`).join("")
const bodyRows = pages
  .map((entry) => {
    const row = shotsByPage.get(entry.name) ?? new Map()
    const cells = columns
      .map((column) => {
        const fileName = row.get(column)
        if (!fileName) return "<td>Missing</td>"
        return `<td><a href="${escapeHtml(fileName)}"><img src="${escapeHtml(fileName)}" alt="${escapeHtml(`${entry.name}, ${column}`)}"></a></td>`
      })
      .join("")
    return `<tr><th scope="row">${escapeHtml(entry.path)}</th>${cells}</tr>`
  })
  .join("\n")

const contactSheet = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Visual check ${escapeHtml(date)} ${escapeHtml(branch)}</title>
  <style>
    body { margin: 24px; color: #142314; font: 14px/1.5 sans-serif; }
    table { border-collapse: collapse; }
    th, td { border: 1px solid #e1e3e1; vertical-align: top; padding: 8px; }
    th { position: sticky; top: 0; background: #fff; }
    img { width: 180px; height: auto; display: block; background: #fff; }
  </style>
</head>
<body>
  <h1>Visual check</h1>
  <p>${escapeHtml(date)} · ${escapeHtml(branch)} · ${escapeHtml(baseUrl)}</p>
  <table>
    <thead><tr><th scope="col">Page</th>${headerCells}</tr></thead>
    <tbody>
      ${bodyRows}
    </tbody>
  </table>
</body>
</html>
`

await writeFile(path.join(outDir, "contact-sheet.html"), contactSheet)

const grouped = new Map()
for (const violation of violations) {
  const key = [
    violation.id,
    violation.page,
    violation.target,
    violation.summary,
  ].join("\n")
  const existing = grouped.get(key)
  if (existing) {
    existing.labels.add(violation.label)
  } else {
    grouped.set(key, { ...violation, labels: new Set([violation.label]) })
  }
}

const byRule = new Map()
for (const item of grouped.values()) {
  const list = byRule.get(item.id) ?? []
  list.push(item)
  byRule.set(item.id, list)
}

const ruleIds = [...byRule.keys()].sort((a, b) => {
  if (a === "color-contrast") return -1
  if (b === "color-contrast") return 1
  const aImpact = Math.min(...byRule.get(a).map((item) => impactRank[item.impact] ?? 9))
  const bImpact = Math.min(...byRule.get(b).map((item) => impactRank[item.impact] ?? 9))
  if (aImpact !== bImpact) return aImpact - bImpact
  return a.localeCompare(b)
})

const lines = [
  "# Axe summary",
  "",
  `- Date: ${date}`,
  `- Branch: ${branch}`,
  `- Base: ${baseUrl}`,
  `- Runs: ${runs}`,
  `- Violations: ${grouped.size}`,
  `- Incomplete: ${incomplete}`,
  "",
]

if (failures.length > 0) {
  lines.push("## Page failures", "")
  for (const failure of failures) lines.push(`- ${failure}`)
  lines.push("")
}

if (ruleIds.length === 0) {
  lines.push("No violations.")
} else {
  for (const ruleId of ruleIds) {
    const items = byRule.get(ruleId)
    const heading = ruleId === "color-contrast" ? "colour-contrast" : ruleId
    const impact = items.reduce((worst, item) => {
      const rank = impactRank[item.impact] ?? 9
      return rank < worst.rank ? { rank, name: item.impact } : worst
    }, { rank: 9, name: "minor" })
    lines.push(`## ${heading}`, "")
    lines.push(`Rule id: \`${ruleId}\`. Impact: ${impact.name}. ${items.length} grouped nodes.`, "")
    lines.push(items[0].help, "")
    const byPage = new Map()
    for (const item of items) {
      const list = byPage.get(item.page) ?? []
      list.push(item)
      byPage.set(item.page, list)
    }
    for (const [pageName, pageItems] of byPage) {
      lines.push(`### ${pageName}`, "")
      for (const item of pageItems) {
        const where = [...item.labels].sort().join(", ")
        const detail = escapeMd(item.summary || item.description)
        const html = escapeMd(item.html).slice(0, 180)
        lines.push(`- ${where} — \`${escapeMd(item.target)}\` — ${detail}`)
        if (html) lines.push(`  - \`${html}\``)
      }
      lines.push("")
    }
    lines.push(`<${items[0].helpUrl}>`, "")
  }
}

await writeFile(path.join(outDir, "axe-summary.md"), `${lines.join("\n")}\n`)

console.log(`Wrote ${outDir}`)
if (failures.length > 0) process.exit(1)
