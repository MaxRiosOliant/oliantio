import { mdxComponents, type MdxContent } from "@/components/mdx"

type ContentBodyProps = {
  loadBody: () => Promise<{ default: MdxContent }>
}

export async function ContentBody({ loadBody }: ContentBodyProps) {
  const { default: Content } = await loadBody()

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10 text-base leading-[1.6] [&_a]:text-link-on-light [&_a]:underline [&_a]:decoration-green-600 [&_a]:underline-offset-4 [&_p]:mb-4">
      <Content components={mdxComponents} />
    </section>
  )
}
