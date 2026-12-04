import type { ReactNode } from "react"

type ProseSectionProps = {
  title: string
  meta?: string
  children: ReactNode
}

export function ProseSection({ title, meta, children }: ProseSectionProps) {
  return (
    <section className="bg-white py-section text-ink">
      <div className="site-container">
        <h2 className="trim-text mb-6 text-[length:var(--size-2-5rem)] leading-none font-bold tracking-[-0.03em] text-balance">
          {title}
        </h2>
        {meta ? <p className="mb-16 text-base leading-[1.6] text-text-muted italic">{meta}</p> : null}
        <div className="text-base leading-[1.6] [&_a]:text-link-on-light [&_a]:underline [&_a]:decoration-green-600 [&_a]:decoration-2 [&_a]:underline-offset-4 [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-focus [&_h3]:mt-10 [&_h3]:mb-6 [&_h3]:text-2xl [&_h3]:leading-[1.1] [&_h3]:font-bold [&_li]:mb-2 [&_p]:mb-4 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6">
          {children}
        </div>
      </div>
    </section>
  )
}
