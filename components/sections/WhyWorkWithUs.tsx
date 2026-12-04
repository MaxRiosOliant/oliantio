import Image from "next/image"

import { home } from "@/content/home"

const reasons = home.reasons

const corners = [
  "rounded-tl-[8.125rem] rounded-tr-[8.125rem] rounded-bl-[8.125rem]",
  "rounded-tl-[8.125rem] rounded-tr-[8.125rem] rounded-br-[8.125rem]",
  "rounded-tl-[8.125rem] rounded-br-[8.125rem] rounded-bl-[8.125rem]",
  "rounded-tr-[8.125rem] rounded-br-[8.125rem] rounded-bl-[8.125rem]",
]

export function WhyWorkWithUs() {
  return (
    <section className="relative overflow-hidden rounded-tr-[15rem] bg-mist py-[clamp(5.5rem,4.214286rem+6.428571vw,10rem)] text-ink">
      <Image
        src="/brand/oliant-isotype.svg"
        alt=""
        width={608}
        height={608}
        unoptimized
        aria-hidden
        className="pointer-events-none absolute top-16 right-8 hidden h-48 w-48 desk:block"
      />
      <div className="site-container relative z-10">
        <h2 className="trim-text mb-16 max-w-[16ch] text-[clamp(2rem,1.857143rem+0.714286vw,2.5rem)] leading-none font-bold tracking-[-0.03em]">
          {reasons.title}
        </h2>
        <div className="grid gap-8 desk:grid-cols-2 desk:gap-[5.5rem]">
          {reasons.items.map((item, index) => (
            <article
              key={item.icon}
              className={`relative z-10 flex items-start gap-4 bg-white px-8 py-10 desk:px-[6.5rem] desk:py-12 ${corners[index]}`}
            >
              <Image
                src={item.icon}
                alt=""
                width={36}
                height={37}
                unoptimized
                className="h-9 w-auto shrink-0"
              />
              <p className="text-base leading-[1.6]">{item.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
