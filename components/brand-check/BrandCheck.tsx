import type { ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"

import { ContrastTable } from "@/components/brand-check/ContrastTable"
import { FieldError } from "@/components/forms/FormControls"
import { Logo } from "@/components/layout/Logo"
import { CtaBand } from "@/components/sections/CtaBand"
import { buttonClassName } from "@/components/ui/ButtonLink"

const fieldClass =
  "block w-full border-0 border-b border-ink bg-transparent pt-2 text-xl leading-[1.5] text-ink placeholder:text-neutral-3 focus:border-brand-5 focus:outline-none"

const columns = [
  { id: "white", label: "White", note: "paper", className: "bg-paper text-ink", onInk: false },
  { id: "mist", label: "Mist", note: "neutral-1", className: "bg-neutral-1 text-ink", onInk: false },
  { id: "ink", label: "Ink", note: "ink", className: "bg-ink text-paper", onInk: true },
] as const

const families = [
  {
    name: "Montserrat",
    font: "font-sans",
    outline: false,
    weights: [
      ["font-normal", "400"],
      ["font-medium", "500"],
      ["font-semibold", "600"],
      ["font-bold", "700"],
      ["font-extrabold", "800"],
      ["font-black", "900"],
    ],
  },
  {
    name: "Raleway",
    font: "font-display",
    outline: true,
    weights: [["font-black", "900"]],
  },
] as const

const buttonSpecs = [
  { label: "Primary", variant: "primary", tone: "onDark" },
  { label: "Secondary", variant: "secondary", tone: "onLight" },
  { label: "On dark", variant: "secondary", tone: "onDark" },
] as const

const buttonStates = ["default", "hover", "focus", "disabled"] as const

const lockups = [
  {
    src: "/brand/oliant-horizontal.svg",
    alt: "OLIANT horizontal lockup",
    width: 909,
    height: 278,
    className: "h-12 w-auto max-w-full",
  },
  {
    src: "/brand/oliant-horizontal-on-dark.svg",
    alt: "OLIANT horizontal lockup with white wordmark",
    width: 909,
    height: 278,
    className: "h-12 w-auto max-w-full",
  },
  {
    src: "/brand/oliant-stacked.svg",
    alt: "OLIANT stacked lockup",
    width: 758,
    height: 783,
    className: "h-36 w-auto max-w-full",
  },
  {
    src: "/brand/oliant-stacked-on-dark.svg",
    alt: "OLIANT stacked lockup with white wordmark",
    width: 758,
    height: 781,
    className: "h-36 w-auto max-w-full",
  },
  {
    src: "/brand/oliant-isotype.svg",
    alt: "OLIANT colour isotype",
    width: 608,
    height: 608,
    className: "size-24",
  },
  {
    src: "/brand/oliant-isotype-white.svg",
    alt: "OLIANT white isotype",
    width: 608,
    height: 608,
    className: "size-24",
  },
  {
    src: "/brand/oliant-isotype-black.svg",
    alt: "OLIANT black isotype",
    width: 608,
    height: 608,
    className: "size-24",
  },
] as const

function Specimen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-10">
      <h3 className="mb-4 text-sm leading-5 font-semibold tracking-[0.2em] uppercase">{title}</h3>
      {children}
    </div>
  )
}

export function BrandCheck() {
  return (
    <main className="bg-paper text-ink">
      <div className="site-container py-12">
        <h1 className="trim-text text-[clamp(2.375rem,2.053571rem+1.607143vw,3.5rem)] leading-none font-black tracking-[-0.03em]">
          Brand check
        </h1>
        <p className="mt-4 max-w-[66ch] text-base leading-6">
          Preview and local only. Swatches, type, and components use the tokens on the site today.
        </p>
        <div className="mt-12">
          <ContrastTable />
        </div>
      </div>

      <div className="site-container pb-16">
        <div className="grid items-start gap-4 min-[820px]:grid-cols-3">
          {columns.map((column) => (
            <section key={column.id} className={`${column.className} p-4 min-[820px]:p-6`}>
              <h2 className="trim-text text-[length:var(--size-2rem)] leading-none font-black tracking-[-0.03em]">
                {column.label}
              </h2>
              <p className="mt-2 text-sm leading-5">{column.note}</p>

              <Specimen title="Type">
                <div className="space-y-8">
                  {families.map((family) =>
                    family.weights.map(([weight, label]) => (
                      <div key={`${family.name}-${label}`} className={`${family.font} ${weight}`}>
                        <p className="mb-2 text-sm leading-5 font-semibold tracking-[0.08em] uppercase">
                          {family.name} {label}
                        </p>
                        <p className="text-[clamp(2.375rem,2.053571rem+1.607143vw,3.5rem)] leading-none tracking-[-0.03em]">
                          Heading
                        </p>
                        <p className="mt-3 text-[clamp(2rem,1.857143rem+0.714286vw,2.5rem)] leading-none tracking-[-0.03em]">
                          Section heading
                        </p>
                        <p className="mt-3 text-xl leading-[1.1]">Card heading</p>
                        <p className="mt-3 text-base leading-6">Body copy at 16px with the site line height.</p>
                        <p className="mt-3 text-sm leading-5 tracking-[0.2em] uppercase">Eyebrow</p>
                        <p className="mt-3 text-sm leading-5">Small text at 14px.</p>
                        {family.outline ? (
                          <p className="text-outline mt-3 font-display text-[length:var(--size-3-5rem)] leading-none font-black">
                            Outline
                          </p>
                        ) : null}
                      </div>
                    )),
                  )}
                </div>
              </Specimen>

              <Specimen title="Buttons">
                <div className="space-y-6">
                  {buttonSpecs.map((spec) => (
                    <div key={spec.label}>
                      <p className="mb-3 text-sm leading-5">{spec.label}</p>
                      <div className="flex flex-col items-start gap-3">
                        {buttonStates.map((state) => (
                          <div key={state}>
                            <p className="mb-1 text-sm leading-5 capitalize">{state}</p>
                            <button
                              type="button"
                              disabled={state === "disabled"}
                              className={buttonClassName({
                                variant: spec.variant,
                                tone: spec.tone,
                                state,
                              })}
                            >
                              {spec.label}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </Specimen>

              <Specimen title="Links">
                <div className="flex flex-col items-start gap-3 text-base leading-6">
                  <Link href="/contact-us" className="text-ink underline underline-offset-2">
                    Ink link
                  </Link>
                  <Link href="/contact-us" className="text-paper underline underline-offset-2">
                    Paper link
                  </Link>
                  <Link href="/contact-us" className="text-brand-5 underline underline-offset-2">
                    Brand-5 link
                  </Link>
                  <Link href="/contact-us" className="text-brand-2 font-semibold">
                    Brand-2 link
                  </Link>
                </div>
              </Specimen>

              <Specimen title="Text card">
                <article className="border border-neutral-2 p-6">
                  <h3 className="trim-text mb-3 text-xl leading-[1.1] font-extrabold">Text card</h3>
                  <p className="mb-3 text-base leading-6">A title, a short explanation, and a link.</p>
                  <Link href="/contact-us" className="text-brand-5 underline underline-offset-2">
                    Talk to us
                  </Link>
                </article>
              </Specimen>

              <Specimen title="Section">
                <div className="py-[clamp(2rem,1.5rem+2vw,4rem)]">
                  <p className="mb-3 text-sm leading-5 font-semibold tracking-[0.2em] uppercase">Section</p>
                  <h3 className="trim-text text-[clamp(2rem,1.857143rem+0.714286vw,2.5rem)] leading-none font-black tracking-[-0.03em]">
                    Section heading
                  </h3>
                  <p className="mt-4 max-w-[40ch] text-base leading-6">
                    White, mist, and ink are the section backgrounds in use today.
                  </p>
                </div>
              </Specimen>

              <Specimen title="Form field">
                <label className="block text-base leading-6">
                  <span className="font-medium">Work email</span>
                  <input
                    type="email"
                    readOnly
                    defaultValue="name@example.com"
                    aria-invalid="true"
                    aria-describedby={`brand-check-email-${column.id}`}
                    className={fieldClass}
                  />
                  <FieldError
                    id={`brand-check-email-${column.id}`}
                    message="Enter a work email."
                    tone={column.onInk ? "dark" : "light"}
                  />
                </label>
              </Specimen>

              <Specimen title="Logos">
                <div className="space-y-6">
                  <div>
                    <p className="mb-2 text-sm leading-5">Current header component</p>
                    <Logo />
                  </div>
                  {lockups.map((lockup) => (
                    <figure key={lockup.src}>
                      <Image
                        src={lockup.src}
                        alt={lockup.alt}
                        width={lockup.width}
                        height={lockup.height}
                        unoptimized
                        loading="eager"
                        className={lockup.className}
                      />
                      <figcaption className="mt-2 text-sm leading-5">{lockup.src.replace("/brand/", "")}</figcaption>
                    </figure>
                  ))}
                </div>
              </Specimen>

              <Specimen title="Graphic element">
                <svg
                  viewBox="0 0 400 48"
                  className="h-12 w-full text-brand"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M0 32C40 32 40 8 80 8s40 24 80 24 40-24 80-24 40 24 80 24 40-24 80-24"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                </svg>
              </Specimen>
            </section>
          ))}
        </div>
      </div>

      <p className="site-container pb-6 text-sm leading-5 font-semibold tracking-[0.2em] uppercase">CTA band</p>
      <CtaBand
        title="Schedule a call"
        text="The current closing band: ink background, a short line, and the primary button."
        cta="Schedule a Call"
        ctaHref="/schedule-a-call"
      />
    </main>
  )
}
