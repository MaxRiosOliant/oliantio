import { focusRingInk, focusRingLight } from "@/components/ui/focus"

export function fieldClassName(tone: "onLight" | "onInk" = "onLight") {
  const paint =
    tone === "onInk"
      ? `border-green-300 text-white placeholder:text-green-200 ${focusRingInk}`
      : `border-ink text-ink placeholder:text-text-muted ${focusRingLight}`

  return `block w-full border-0 border-b bg-transparent pt-2 text-lg leading-[1.6] ${paint}`
}

export function fieldLabelClass(tone: "onLight" | "onInk" = "onLight") {
  return tone === "onInk" ? "font-medium text-white" : "font-medium text-ink"
}

export const checkboxClass = `peer size-6 appearance-none rounded-lg border border-ink bg-transparent checked:border-green-600 checked:bg-green-600 ${focusRingLight}`

export const checkboxMarkClass =
  "pointer-events-none absolute inset-[20%] hidden text-ink peer-checked:block"
