export const UTM_STORAGE_KEY = "oliant.utm"

export type UtmFields = {
  utm_source: string
  utm_medium: string
  utm_campaign: string
}

export const emptyUtm: UtmFields = {
  utm_source: "",
  utm_medium: "",
  utm_campaign: "",
}

type StorageLike = {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function cleanUtm(value: string | null) {
  if (!value) return ""
  return value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, 200)
}

/** First landing in the session wins, including a landing with no parameters. */
export function captureLandingUtm(storage: StorageLike, search: string) {
  if (storage.getItem(UTM_STORAGE_KEY)) return
  const params = new URLSearchParams(search)
  const payload: UtmFields = {
    utm_source: cleanUtm(params.get("utm_source")),
    utm_medium: cleanUtm(params.get("utm_medium")),
    utm_campaign: cleanUtm(params.get("utm_campaign")),
  }
  storage.setItem(UTM_STORAGE_KEY, JSON.stringify(payload))
}

export function readLandingUtm(storage: StorageLike): UtmFields {
  const raw = storage.getItem(UTM_STORAGE_KEY)
  if (!raw) return { ...emptyUtm }
  try {
    const parsed = JSON.parse(raw) as Partial<UtmFields>
    return {
      utm_source: cleanUtm(typeof parsed.utm_source === "string" ? parsed.utm_source : ""),
      utm_medium: cleanUtm(typeof parsed.utm_medium === "string" ? parsed.utm_medium : ""),
      utm_campaign: cleanUtm(typeof parsed.utm_campaign === "string" ? parsed.utm_campaign : ""),
    }
  } catch {
    return { ...emptyUtm }
  }
}

export function captureBrowserUtm() {
  try {
    captureLandingUtm(sessionStorage, window.location.search)
  } catch {
    // sessionStorage is unavailable in some private-mode browsers.
  }
}

export function readBrowserUtm(): UtmFields {
  try {
    return readLandingUtm(sessionStorage)
  } catch {
    return { ...emptyUtm }
  }
}
