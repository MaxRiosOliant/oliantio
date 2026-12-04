import Image from "next/image"

import { ButtonLink } from "@/components/ui/ButtonLink"
import { eyebrowClass } from "@/components/ui/Eyebrow"

type ServiceHeroProps = {
  eyebrow?: string
  title: string
  text: string
  cta: string
  ctaHref: string
  image: {
    src: string
    alt: string
  }
}

export function ServiceHero({
  eyebrow,
  title,
  text,
  cta,
  ctaHref,
  image,
}: ServiceHeroProps) {
  return (
    <section className="bg-white pt-6 pb-[clamp(3rem,2.428571rem+2.857143vw,5rem)] text-ink desk:pt-0">
      <div className="site-container">
        <div className="grid items-center gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,25rem),1fr))]">
          <div className="flex flex-col items-start">
            {eyebrow ? (
              <p className={`${eyebrowClass} trim-text mb-6 text-text-muted`}>
                {eyebrow}
              </p>
            ) : null}
            <h1 className="trim-display mb-8 font-display text-[clamp(2.375rem,2.053571rem+1.607143vw,3.5rem)] leading-none font-black tracking-[-0.03em] text-balance text-ink">
              {title}
            </h1>
            <p className="trim-text text-lg leading-[1.6]">{text}</p>
            <div className="mt-8">
              <ButtonLink href={ctaHref} tone="onLight">
                {cta}
              </ButtonLink>
            </div>
          </div>
          <div className="relative aspect-[5.69/7] w-full overflow-hidden">
            <link rel="preload" as="image" href={image.src} fetchPriority="high" />
            <Image
              src={image.src}
              alt={image.alt}
              fill
              preload
              fetchPriority="high"
              unoptimized
              sizes="(min-width: 64rem) 36rem, calc(100vw - 2.5rem)"
              className="object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
