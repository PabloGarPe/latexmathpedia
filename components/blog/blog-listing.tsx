import Link from "next/link"
import { LockOpen } from "lucide-react"
import { BlogCover } from "@/components/blog/blog-cover"
import { BlogExplorer } from "@/components/blog/blog-explorer"
import { PageContainer, PageHeader } from "@/components/page-shell"
import { JsonLd } from "@/components/seo/json-ld"
import { BLOG_TABS, tabOf, type BlogTab } from "@/lib/content/blog-catalog"
import { getPostPlaces, toCatalogPost } from "@/lib/content/post-places"
import { getAllBlogPosts } from "@/lib/content/posts"
import { breadcrumbJsonLd } from "@/lib/seo/json-ld"
import { cn } from "@/lib/utils"

const HEADERS: Record<BlogTab, { title: string; intro: string }> = {
  idea: { title: "Blog", intro: "La idea que hay detrás de cada tema, con dibujos que se mueven. La teoría completa está en los apuntes; aquí se entiende de dónde sale." },
  curiosidad: { title: "Curiosidades", intro: "Cómo funcionan cosas que usas a diario, resultados que parecen mentira y guías para la carrera. No hace falta haber estudiado nada: se tocan y se entienden." },
  apuntes: { title: "Apuntes en web", intro: "Temas enteros para leer en el navegador, con sus fórmulas y demostraciones. Cada texto sigue el mismo tema que los apuntes en PDF." },
  ejercicios: { title: "Ejercicios resueltos", intro: "Problemas hechos paso a paso, por asignatura y en el orden del temario, para comprobar cómo se llega a cada resultado." },
}

// Las páginas del blog (#696): ideas, curiosidades (#753), apuntes en web y ejercicios. Todo se lee sin cuenta.
export async function BlogListing({ tab }: { tab: BlogTab }) {
  const all = getAllBlogPosts()
  const own = all.filter((post) => tabOf(post) === tab)
  const places = await getPostPlaces(own)
  const posts = own.map((post) => toCatalogPost(post, places.get(post.slug)))
  const { label, href } = BLOG_TABS.find((item) => item.tab === tab)!
  const { title, intro } = HEADERS[tab]
  const withCovers = tab === "idea" || tab === "curiosidad"

  return (
    <PageContainer>
      <JsonLd data={breadcrumbJsonLd([{ name: "Blog", path: "/blog" }, ...(tab === "idea" ? [] : [{ name: label, path: href }])])} />
      <PageHeader
        title={title}
        intro={intro}
        className="mb-5"
        actions={
          <p className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 text-[13px] font-medium text-emerald-700 dark:text-emerald-300">
            <LockOpen className="size-3.5" aria-hidden="true" />
            Todo abierto, sin cuenta
          </p>
        }
      />
      {/* Los nombres largos y los números salen según el hueco, que el menú lateral estrecha. */}
      <div className="@container/tabs mb-6">
        <nav aria-label="Secciones del blog" className="flex gap-3 border-b @sm/tabs:gap-5 @2xl/tabs:gap-7">
          {BLOG_TABS.map((item) => {
            const current = item.tab === tab
            return (
              <Link
                key={item.tab}
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "-mb-px inline-flex min-h-11 items-center gap-1.5 border-b-2 text-[15px] whitespace-nowrap transition-colors",
                  current ? "border-foreground font-semibold" : "border-transparent font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="@2xl/tabs:hidden">{item.short}</span>
                <span className="hidden @2xl/tabs:inline">{item.label}</span>
                <span className="hidden font-medium text-muted-foreground tabular-nums @lg/tabs:inline">{all.filter((post) => tabOf(post) === item.tab).length}</span>
              </Link>
            )
          })}
        </nav>
      </div>
      <BlogExplorer
        tab={tab}
        posts={posts}
        covers={withCovers ? Object.fromEntries(posts.map((post) => [post.slug, <BlogCover key={post.slug} slug={post.slug} subject={post.subject} tone={post.tone} />])) : undefined}
      />
    </PageContainer>
  )
}
