import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import MDXContent from "@/components/mdx-content"
import { mdxComponents } from "@/components/mdx/components"
import { getCodeAnimations } from "@/lib/content/animations"
import { NO_INDEX_METADATA } from "@/lib/seo"

// Una animación de código sola, a todo el ancho y sin el menú (#638). La abre el botón «Abrir en grande» del
// reproductor, que añade `#paso-N` para seguir donde se estaba. No se indexa: el contenido es el del artículo.
export const dynamicParams = false

type Props = { params: Promise<{ source: string; id: string }> }

export const generateStaticParams = () => getCodeAnimations().map(({ source, id }) => ({ source, id }))

async function load(params: Props["params"]) {
  const { source, id } = await params
  return getCodeAnimations().find((animation) => animation.source === source && animation.id === id) ?? notFound()
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await load(params)).title, ...NO_INDEX_METADATA }
}

export default async function AnimationPage({ params }: Props) {
  const { title, mdx, back } = await load(params)
  return (
    <main className="min-h-svh bg-muted/30 p-3 sm:p-4">
      <h1 className="sr-only">{title}</h1>
      <Link href={back.href} className="inline-flex max-w-full items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
        <span className="truncate">{back.label}</span>
      </Link>
      <MDXContent source={mdx} components={mdxComponents({ large: true })} className="[&_figure]:my-3" />
    </main>
  )
}
