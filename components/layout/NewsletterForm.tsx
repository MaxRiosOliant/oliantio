"use client"

import type { FormEvent } from "react"
import Link from "next/link"

import { FieldError, FormBanner, Honeypot, Spinner, useFormSubmit } from "@/components/forms/FormControls"
import { home } from "@/content/home"
import { buttonClassName } from "@/components/ui/ButtonLink"
import { checkboxClass, checkboxMarkClass, fieldClassName, fieldLabelClass } from "@/components/ui/field"
import { linkOnLightClass } from "@/components/ui/link"
import { formNames } from "@/lib/forms/messages"
import { HONEYPOT_FIELD } from "@/lib/forms/spam"

export function NewsletterForm({ idPrefix }: { idPrefix?: string }) {
  const footer = home.footer
  const { fieldErrors, sending, submit, banner } = useFormSubmit(formNames.newsletter)
  const emailId = idPrefix ? `${idPrefix}-email` : "email"
  const emailErrorId = idPrefix ? `${idPrefix}-email-error` : "newsletter-email-error"
  const termsId = idPrefix ? `${idPrefix}-terms` : "newsletter-terms"
  const termsTextId = idPrefix ? `${idPrefix}-terms-text` : "newsletter-terms-text"
  const termsErrorId = idPrefix ? `${idPrefix}-terms-error` : "newsletter-terms-error"
  const linkAt = footer.terms.indexOf(footer.termsLink)
  const termsBefore = linkAt === -1 ? footer.terms : footer.terms.slice(0, linkAt)
  const termsAfter = linkAt === -1 ? "" : footer.terms.slice(linkAt + footer.termsLink.length)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const terms = form.querySelector<HTMLInputElement>("input[name='terms']")
    await submit("/api/forms/newsletter", {
      email: String(data.get("email") ?? ""),
      terms: Boolean(terms?.checked),
      [HONEYPOT_FIELD]: String(data.get(HONEYPOT_FIELD) ?? ""),
    })
  }

  return (
    <form
      className="relative mb-[15px] flex flex-col items-start gap-4 py-[var(--size-2rem)]"
      onSubmit={onSubmit}
      noValidate
      aria-label={idPrefix ? "Subscribe to the newsletter" : "Newsletter"}
    >
      <label htmlFor={emailId} className={`trim-text text-lg leading-[1.6] ${fieldLabelClass("onLight")}`}>
        {footer.emailLabel}
      </label>
      <input
        id={emailId}
        name="email"
        type="email"
        required
        autoComplete="email"
        aria-invalid={fieldErrors.email ? true : undefined}
        aria-describedby={fieldErrors.email ? emailErrorId : undefined}
        className={fieldClassName("onLight")}
      />
      <FieldError id={emailErrorId} message={fieldErrors.email} />
      <div className="flex w-full items-start gap-2 text-base leading-[1.6]">
        <span className="relative mt-0.5 flex size-6 shrink-0">
          <input
            id={termsId}
            type="checkbox"
            name="terms"
            required
            defaultChecked={false}
            aria-labelledby={termsTextId}
            aria-invalid={fieldErrors.terms ? true : undefined}
            aria-describedby={fieldErrors.terms ? termsErrorId : undefined}
            className={checkboxClass}
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className={checkboxMarkClass}
          >
            <path d="m4 12.5 5 5L20 6.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span id={termsTextId} className="min-w-0">
          <label htmlFor={termsId}>{termsBefore}</label>
          {linkAt === -1 ? null : (
            <Link href={footer.termsHref} className={linkOnLightClass}>
              {footer.termsLink}
            </Link>
          )}
          <label htmlFor={termsId}>{termsAfter}</label>
        </span>
      </div>
      <FieldError id={termsErrorId} message={fieldErrors.terms} />
      <button
        type="submit"
        disabled={sending}
        aria-busy={sending}
        className={buttonClassName({
          variant: "secondary",
          tone: "onLight",
          className: "mt-6 gap-2",
        })}
      >
        {sending ? <Spinner /> : null}
        {footer.subscribe}
      </button>
      <FormBanner kind={banner} />
      <Honeypot />
    </form>
  )
}
