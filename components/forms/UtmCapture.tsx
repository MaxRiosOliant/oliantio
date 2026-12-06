"use client"

import { useEffect } from "react"

import { captureBrowserUtm } from "@/lib/forms/utm"

/** Stores utm_source, utm_medium and utm_campaign from the first page in the session. */
export function UtmCapture() {
  useEffect(() => {
    captureBrowserUtm()
  }, [])
  return null
}
