import Image from "next/image"
import Link from "next/link"

const lockups = {
  light: {
    src: "/brand/oliant-horizontal.svg",
    width: 909,
    height: 278,
  },
  ink: {
    src: "/brand/oliant-horizontal-on-dark.svg",
    width: 909,
    height: 278,
  },
} as const

export function Logo({ tone = "ink" }: { tone?: keyof typeof lockups }) {
  const lockup = lockups[tone]

  return (
    <Link href="/" aria-label="Home Page" className="inline-flex shrink-0">
      <Image
        src={lockup.src}
        alt=""
        width={lockup.width}
        height={lockup.height}
        unoptimized
        preload
        fetchPriority="high"
        className="h-8 w-auto desk:h-12"
      />
    </Link>
  )
}
