import { eyebrowClass } from "@/components/ui/Eyebrow"

type CenteredIntroProps = {
  eyebrow?: string
  title: string
  paragraphs: string[]
}

export function CenteredIntro({ eyebrow, title, paragraphs }: CenteredIntroProps) {
  return (
    <section className="bg-white py-section text-ink">
      <div className="site-container">
        <div className="mx-auto flex max-w-[53rem] flex-col items-center text-center">
          {eyebrow ? (
            <p className={`${eyebrowClass} trim-text mb-6 text-text-muted`}>
              {eyebrow}
            </p>
          ) : null}
          <h2 className="trim-text mb-6 max-w-[14ch] text-[length:var(--size-2-5rem)] leading-none font-bold tracking-[-0.03em] text-balance">
            {title}
          </h2>
          {paragraphs.map((paragraph) => (
            <p key={paragraph} className="mb-6 text-base leading-[1.6] last:mb-0">
              {paragraph}
            </p>
          ))}
        </div>
      </div>
    </section>
  )
}
