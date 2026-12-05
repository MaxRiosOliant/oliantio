import Image from "next/image"
import Link from "next/link"

import { NewsletterForm } from "@/components/layout/NewsletterForm"
import { SiteContactButton, SiteContactLink } from "@/components/layout/SiteContactLink"
import { ButtonLink } from "@/components/ui/ButtonLink"
import { focusRingInk, focusRingLight } from "@/components/ui/focus"
import { GradientAccent } from "@/components/ui/GradientAccent"
import { familyLine, footerColumns, partnerLine } from "@/config/navigation"
import { home } from "@/content/home"
import { site } from "@/config/site"

const footer = home.footer
const phoneHref = `tel:${site.phone.replace(/[^\d+]/g, "")}`

export type FooterTheme = "dark" | "light"

function FooterLink({
  href,
  children,
  theme,
}: {
  href: string
  children: string
  theme: FooterTheme
}) {
  const className =
    theme === "light"
      ? `inline-block py-2 text-base leading-[1.6] text-link-on-light underline decoration-green-600 decoration-2 underline-offset-4 ${focusRingLight}`
      : `inline-block py-2 text-base leading-[1.6] text-white underline-offset-4 hover:text-green-200 hover:underline ${focusRingInk}`
  if (href.startsWith("http")) {
    return (
      <a
        href={href}
        className={className}
        target="_blank"
        rel="noopener noreferrer"
        data-track={href === site.careersUrl ? "careers-click" : undefined}
      >
        <span className="trim-text">
          {children}
          <span className="sr-only"> (opens in a new tab)</span>
        </span>
      </a>
    )
  }

  if (href === "/contact-us") {
    return (
      <SiteContactLink href={href} className={className}>
        {children}
      </SiteContactLink>
    )
  }

  return (
    <Link href={href} className={className}>
      <span className="trim-text">{children}</span>
    </Link>
  )
}

// Space between the previous section and the "Get in touch" card.
export type FooterSpace = "none" | "small" | "main"

const spaceClass: Record<FooterSpace, string> = {
  none: "",
  small: "h-[var(--size-5rem)]",
  main: "h-[var(--size-7rem)]",
}

export function Footer({ theme = "dark", space = "main" }: { theme?: FooterTheme; space?: FooterSpace }) {
  return (
    <footer
      className={`overflow-x-clip ${theme === "light" ? "bg-white text-ink" : "bg-ink text-white"}`}
    >
      {theme === "dark" ? <GradientAccent /> : null}
      {space === "none" ? null : <div aria-hidden="true" className={spaceClass[space]} />}
      <div className="site-container relative">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,30rem),1fr))] gap-4">
          <div className="relative z-[1] flex flex-col justify-center gap-[var(--size-2rem)]">
            <Link
              href="/"
              aria-label="Home Page"
              className={`inline-flex w-40 max-w-full shrink-0 ${theme === "light" ? focusRingLight : focusRingInk}`}
            >
              <Image
                src={theme === "light" ? "/brand/oliant-stacked.svg" : "/brand/oliant-stacked-on-dark.svg"}
                alt=""
                width={758}
                height={theme === "light" ? 783 : 781}
                unoptimized
                className="h-auto w-full"
              />
            </Link>
            <p className="max-w-xl text-base leading-[1.6]">
              {familyLine.lead}
              <a
                href={familyLine.href}
                rel="noopener"
                className={
                  theme === "light"
                    ? `text-link-on-light underline decoration-green-600 decoration-2 underline-offset-4 ${focusRingLight}`
                    : `underline-offset-4 hover:text-green-200 hover:underline ${focusRingInk}`
                }
              >
                {familyLine.linkLabel}
              </a>{"."}
            </p>
            <nav
              aria-label="Footer"
              className="grid w-full grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-4"
            >
              {footerColumns.map((column) => (
                <div key={column.title}>
                  <h4 className="trim-text mb-6 text-[1.25rem] leading-[1.1] font-bold tracking-[0em]">
                    {column.title}
                  </h4>
                  <ul className="flex flex-col gap-4">
                    {column.links.map((link) => (
                      <li key={link.href}>
                        <FooterLink href={link.href} theme={theme}>
                          {link.label}
                        </FooterLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
            <p className="max-w-xl text-base leading-[1.6]">{partnerLine}</p>
            <div className="w-[20rem] max-w-full">
              <Image
                src={footer.badge.src}
                alt={footer.badge.alt}
                width={footer.badge.width}
                height={footer.badge.height}
                className="h-auto w-full"
              />
            </div>
          </div>
          <div className="relative z-[1] rounded-tl-[3rem] bg-mist px-12 py-24 text-ink max-[991px]:rounded-tr-[3rem] max-[991px]:p-12 max-[767px]:p-8">
            <h3 className="trim-text mb-6 text-[length:var(--size-2rem)] leading-[1.1] font-bold tracking-[-0.03em]">
              {footer.formTitle}
            </h3>
            <p className="trim-text text-lg leading-[1.6] tracking-[0em]">{footer.formText}</p>
            <div className="mt-[var(--size-2rem)] flex flex-wrap items-center gap-2">
              <SiteContactButton href={footer.contactHref}>{footer.contact}</SiteContactButton>
              <ButtonLink href={footer.scheduleHref} tone="onLight">
                {footer.schedule}
              </ButtonLink>
            </div>
            <p className="mt-4 flex items-center gap-2 text-lg leading-[1.6]">
              <Image
                src="/images/home/icon-phone.svg"
                alt=""
                width={32}
                height={32}
                unoptimized
                className="size-8"
              />
              <a href={phoneHref} className={`text-link-on-light underline decoration-green-600 decoration-2 underline-offset-4 ${focusRingLight}`}>
                {site.phone}
              </a>
            </p>
            <NewsletterForm />
            <div className="flex flex-col gap-2.5">
              <h5 className="text-lg leading-[1.6] font-bold">{footer.socialTitle}</h5>
              <ul className="flex w-[192px] items-center gap-2">
                {footer.social.map((item) => (
                  <li key={item.label} className="flex-none max-[479px]:-mr-[3px]">
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={item.label}
                      className={`flex size-12 items-center justify-center ${focusRingLight}`}
                    >
                      <Image src={item.icon} alt="" width={48} height={48} unoptimized className="size-12" />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-[55%] z-0 w-full bg-mist max-[1050px]:hidden"
        />
      </div>
    </footer>
  )
}
