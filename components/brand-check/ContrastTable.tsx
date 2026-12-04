"use client"

import { useSyncExternalStore } from "react"

type Rgb = { r: number; g: number; b: number; a: number }

type TokenSpec = {
  name: string
  variable: string
  className: string
  paint: "background" | "color"
}

type ContrastCell = {
  ratio: number
  normalPass: boolean
  largePass: boolean
  foreground: string
  background: string
}

type TokenRow = {
  name: string
  variable: string
  hex: string | null
  cells: ContrastCell[]
}

const backgrounds: TokenSpec[] = [
  { name: "White", variable: "--color-white", className: "bg-white", paint: "background" },
  { name: "Mist", variable: "--color-mist", className: "bg-mist", paint: "background" },
  { name: "Ink", variable: "--color-ink", className: "bg-ink", paint: "background" },
]

// Brand and application colours. Full class strings so Tailwind emits the utilities.
// Any other solid bg-* or text-* utility in the built CSS is added at runtime.
const themeColors: TokenSpec[] = [
  { name: "background", variable: "--background", className: "bg-background", paint: "background" },
  { name: "foreground", variable: "--foreground", className: "bg-foreground", paint: "background" },
  { name: "ink", variable: "--color-ink", className: "bg-ink", paint: "background" },
  { name: "white", variable: "--color-white", className: "bg-white", paint: "background" },
  { name: "mist", variable: "--color-mist", className: "bg-mist", paint: "background" },
  { name: "green-600", variable: "--color-green-600", className: "bg-green-600", paint: "background" },
  { name: "green-500", variable: "--color-green-500", className: "bg-green-500", paint: "background" },
  { name: "green-400", variable: "--color-green-400", className: "bg-green-400", paint: "background" },
  { name: "green-300", variable: "--color-green-300", className: "bg-green-300", paint: "background" },
  { name: "green-200", variable: "--color-green-200", className: "bg-green-200", paint: "background" },
  { name: "link-on-light", variable: "--color-link-on-light", className: "bg-link-on-light", paint: "background" },
  { name: "focus", variable: "--color-focus", className: "bg-focus", paint: "background" },
  { name: "focus-on-dark", variable: "--color-focus-on-dark", className: "bg-focus-on-dark", paint: "background" },
  { name: "border", variable: "--color-border", className: "bg-border", paint: "background" },
  { name: "text-muted", variable: "--color-text-muted", className: "bg-text-muted", paint: "background" },
  { name: "button-hover", variable: "--color-button-hover", className: "bg-button-hover", paint: "background" },
  { name: "button-pressed", variable: "--color-button-pressed", className: "bg-button-pressed", paint: "background" },
  { name: "error", variable: "--color-error", className: "bg-error", paint: "background" },
  { name: "error-on-dark", variable: "--color-error-on-dark", className: "bg-error-on-dark", paint: "background" },
]

const skippedTokens = new Set(["transparent", "current", "inherit", "white", "black"])

function parseColor(value: string): Rgb | null {
  const rgb = value.match(
    /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?/,
  )
  if (rgb) {
    const alpha = rgb[4]
    const a =
      alpha == null ? 1 : alpha.endsWith("%") ? Number.parseFloat(alpha) / 100 : Number.parseFloat(alpha)
    return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]), a }
  }

  const srgb = value.match(
    /color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/,
  )
  if (srgb) {
    return {
      r: Number(srgb[1]) * 255,
      g: Number(srgb[2]) * 255,
      b: Number(srgb[3]) * 255,
      a: srgb[4] == null ? 1 : Number(srgb[4]),
    }
  }

  return null
}

function channel(value: number) {
  const srgb = value / 255
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
}

function luminance(color: Rgb) {
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b)
}

function composite(foreground: Rgb, background: Rgb): Rgb {
  if (foreground.a >= 1) return foreground
  const a = foreground.a
  return {
    r: foreground.r * a + background.r * (1 - a),
    g: foreground.g * a + background.g * (1 - a),
    b: foreground.b * a + background.b * (1 - a),
    a: 1,
  }
}

function contrastRatio(foreground: Rgb, background: Rgb) {
  const fg = luminance(composite(foreground, background))
  const bg = luminance(background)
  const lighter = Math.max(fg, bg)
  const darker = Math.min(fg, bg)
  return (lighter + 0.05) / (darker + 0.05)
}

function toHex(color: Rgb) {
  const part = (value: number) => Math.round(value).toString(16).padStart(2, "0")
  return `#${part(color.r)}${part(color.g)}${part(color.b)}`
}

function declared(rule: CSSStyleRule, property: string) {
  const value = rule.style.getPropertyValue(property).trim()
  if (!value || value === "inherit" || value === "transparent" || value === "currentcolor") {
    return false
  }
  return true
}

function tokenFromSelector(selector: string, kind: "bg" | "text") {
  if (!selector || /[\s:,>+~]/.test(selector) || selector.includes("\\")) return null
  const match = selector.match(kind === "bg" ? /^\.bg-([A-Za-z0-9_-]+)$/ : /^\.text-([A-Za-z0-9_-]+)$/)
  if (!match) return null
  const name = match[1]
  if (!name || skippedTokens.has(name)) return null
  return name
}

function readPaint(probe: HTMLElement, className: string, property: "backgroundColor" | "color") {
  probe.className = className
  probe.style.backgroundColor = ""
  probe.style.color = ""
  const style = getComputedStyle(probe)
  if (property === "backgroundColor" && style.backgroundImage && style.backgroundImage !== "none") {
    return null
  }
  const parsed = parseColor(style[property])
  if (!parsed || parsed.a === 0) return null
  return parsed
}

function readVariable(probe: HTMLElement, variable: string) {
  probe.className = ""
  probe.style.color = ""
  probe.style.backgroundColor = "transparent"
  probe.style.backgroundColor = `var(${variable})`
  const parsed = parseColor(getComputedStyle(probe).backgroundColor)
  probe.style.backgroundColor = ""
  if (!parsed || parsed.a === 0) return null
  return parsed
}

function measureToken(probe: HTMLElement, token: TokenSpec) {
  const fromClass = readPaint(
    probe,
    token.className,
    token.paint === "background" ? "backgroundColor" : "color",
  )
  return readVariable(probe, token.variable) ?? fromClass
}

function discoverTokens(probe: HTMLElement, known: Set<string>) {
  const found = new Map<string, TokenSpec>()

  const visit = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSStyleRule) {
        const background = declared(rule, "background-color")
          ? tokenFromSelector(rule.selectorText, "bg")
          : null
        const text = declared(rule, "color") ? tokenFromSelector(rule.selectorText, "text") : null
        const name = background ?? text
        if (!name || known.has(name)) continue
        const className = background ? `bg-${name}` : `text-${name}`
        const paint = background
          ? readPaint(probe, className, "backgroundColor")
          : readPaint(probe, className, "color")
        if (!paint) continue
        const existing = found.get(name)
        if (existing?.paint === "background") continue
        found.set(name, {
          name,
          variable: `--color-${name}`,
          className,
          paint: background ? "background" : "color",
        })
      } else if (rule instanceof CSSGroupingRule) {
        visit(rule.cssRules)
      }
    }
  }

  for (const sheet of document.styleSheets) {
    try {
      visit(sheet.cssRules)
    } catch {
      // Cross-origin sheets are not readable.
    }
  }

  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name))
}

let cachedRows: string | null = null
let readAttempts = 0

function measureRows() {
  const host = document.createElement("div")
  host.setAttribute("aria-hidden", "true")
  host.style.position = "absolute"
  host.style.left = "-9999px"
  const probe = document.createElement("div")
  probe.style.width = "8px"
  probe.style.height = "8px"
  host.appendChild(probe)
  document.body.appendChild(host)

  try {
    const known = new Set(themeColors.map((token) => token.name))
    const tokens = [...themeColors, ...discoverTokens(probe, known)]
    const measuredBackgrounds = backgrounds.map((background) => ({
      ...background,
      color: measureToken(probe, background),
    }))

    return tokens.map((token) => {
      const paint = measureToken(probe, token)
      return {
        name: token.name,
        variable: token.variable,
        hex: paint ? toHex(paint) : null,
        cells: measuredBackgrounds.map((background) => {
          if (!paint || !background.color) {
            return {
              ratio: 0,
              normalPass: false,
              largePass: false,
              foreground: "",
              background: "",
            }
          }
          const ratio = contrastRatio(paint, background.color)
          return {
            ratio,
            normalPass: ratio >= 4.5,
            largePass: ratio >= 3,
            foreground: toHex(composite(paint, background.color)),
            background: toHex(background.color),
          }
        }),
      }
    })
  } finally {
    host.remove()
  }
}

function subscribe(onStoreChange: () => void) {
  if (cachedRows || readAttempts > 20) return () => {}
  const id = requestAnimationFrame(() => {
    readAttempts += 1
    onStoreChange()
  })
  return () => cancelAnimationFrame(id)
}

function getSnapshot() {
  if (cachedRows) return cachedRows
  const rows = measureRows()
  const ink = rows.find((row) => row.name === "ink")
  if (!ink?.hex && readAttempts < 20) return "pending"
  cachedRows = JSON.stringify(rows)
  return cachedRows
}

function getServerSnapshot() {
  return "pending"
}

export function ContrastTable() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const rows = snapshot === "pending" ? null : (JSON.parse(snapshot) as TokenRow[])

  return (
    <div data-contrast-root data-contrast-ready={rows ? "true" : "false"}>
      <h2 className="trim-text text-[clamp(2rem,1.857143rem+0.714286vw,2.5rem)] leading-none font-bold tracking-[-0.03em]">
        Colour tokens
      </h2>
      <p className="mt-3 max-w-[66ch] text-base leading-6">
        Ratios are measured from the live theme. Normal text passes at 4.5:1. Large text passes at 3:1.
        Border is for lines and dividers, not for text. Text-muted is for captions on white and mist.
      </p>
      {rows ? (
        <div
          className="mt-8 overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          tabIndex={0}
          aria-label="Colour contrast table"
        >
          <table className="w-full min-w-[44rem] border-collapse text-left text-sm leading-5">
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Token
                </th>
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Hex
                </th>
                {backgrounds.map((background) => (
                  <th key={background.name} scope="col" className="py-3 pr-4 font-semibold">
                    On {background.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.variable} className="border-b border-mist align-top">
                  <th scope="row" className="py-3 pr-4 font-semibold">
                    <span className="block">{row.name}</span>
                    <span className="mt-1 block font-normal text-text-muted">{row.variable}</span>
                  </th>
                  <td className="py-3 pr-4">
                    <span className="flex items-center gap-2">
                      <span
                        className="inline-block size-8 border border-border"
                        style={{ backgroundColor: row.hex ?? "transparent" }}
                      />
                      <span>{row.hex ?? "Unread"}</span>
                    </span>
                  </td>
                  {row.cells.map((cell, index) => (
                    <td key={backgrounds[index]?.name} className="py-3 pr-4">
                      {cell.foreground ? (
                        <>
                          <span
                            aria-hidden="true"
                            className="mb-2 inline-flex h-10 min-w-16 items-center justify-center px-2 text-base"
                            style={{ backgroundColor: cell.background, color: cell.foreground }}
                          >
                            {cell.normalPass ? "Aa" : null}
                          </span>
                          <span className="block">{cell.ratio.toFixed(2)}:1</span>
                          <span className="block">Normal {cell.normalPass ? "pass" : "fail"}</span>
                          <span className="block">Large {cell.largePass ? "pass" : "fail"}</span>
                        </>
                      ) : (
                        "Unread"
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-8 text-base leading-6">Reading contrast from the theme.</p>
      )}
    </div>
  )
}
