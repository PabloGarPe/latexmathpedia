"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { ChevronDown, ChevronRight, Play, Search } from "lucide-react"
import {
  BLOCK_LABELS,
  blogMenu,
  blogSearch,
  ideaSections,
  placeLabel,
  subjectKey,
  subjectSections,
  type BlogTab,
  type CatalogPost,
  type MenuItem,
  type PostSection,
} from "@/lib/content/blog-catalog"
import { formatMinutes } from "@/lib/reading-time"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

// Con tantas ideas en un bloque salen SECTION_PREVIEW y «Ver las N»; las demás están en el HTML con `hidden`.
const SECTION_LIMIT = 10
const SECTION_PREVIEW = 6
const LATEST = 3

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`
const NOUNS: Record<BlogTab, [string, string]> = { idea: ["idea", "ideas"], curiosidad: ["artículo", "artículos"], apuntes: ["texto", "textos"], ejercicios: ["entrega", "entregas"] }

const toneText = (tone?: number) => (tone != null ? getSubjectTheme(tone).text : "text-muted-foreground")
const setHash = (key: string | null) => window.history.replaceState(null, "", key ? `#${key}` : window.location.pathname + window.location.search)

// Listado de una pestaña del blog (#696): asignaturas a un lado (en móvil, un desplegable) y al otro solo la elegida.
// El servidor pinta todas las entradas de la pestaña; `covers` son las portadas, ya pintadas, por slug.
export function BlogExplorer({ tab, posts, covers }: { tab: BlogTab; posts: CatalogPost[]; covers?: Record<string, React.ReactNode> }) {
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<string | null>(null)
  const [onlyAnimated, setOnlyAnimated] = useState(false)
  const [expanded, setExpanded] = useState<string[]>([])

  const searching = query.trim() !== ""
  const search = useMemo(() => (searching ? blogSearch(posts) : null), [searching, posts])
  const { posts: matching, approximate } = useMemo(() => search?.(query) ?? { posts, approximate: false }, [search, query, posts])
  const visible = useMemo(() => (onlyAnimated ? matching.filter((post) => post.animations > 0) : matching), [matching, onlyAnimated])
  const menu = useMemo(() => blogMenu(posts, visible), [posts, visible])
  // Las que se enseñan con portada; apuntes y ejercicios van en filas.
  const withCards = tab === "idea" || tab === "curiosidad"
  const places = tab === "curiosidad" ? "Series" : "Asignaturas"
  const sections = tab === "idea" ? ideaSections(visible, selected) : subjectSections(visible, selected)
  const hasAnimated = posts.some((post) => post.animations > 0)

  useEffect(() => {
    const syncHash = () => {
      const key = window.location.hash.slice(1)
      if (!key || posts.some((post) => subjectKey(post) === key)) setSelected(key || null)
    }
    syncHash()
    window.addEventListener("hashchange", syncHash)
    return () => window.removeEventListener("hashchange", syncHash)
  }, [posts])

  const pick = (key: string | null) => {
    setSelected(key)
    setHash(key)
  }

  const [one, many] = NOUNS[tab]
  const cards = (section: PostSection, noSubject: boolean) => {
    const cut = !selected && !searching && !onlyAnimated && !expanded.includes(section.key) && section.posts.length >= SECTION_LIMIT
    return (
      <>
        <ul className="grid list-none grid-cols-1 gap-3 @md/list:grid-cols-2 @md/list:gap-4 @3xl/list:grid-cols-3">
          {section.posts.map((post, index) => (
            <li key={post.slug} hidden={cut && index >= SECTION_PREVIEW} className="min-w-0">
              <IdeaCard post={post} cover={covers?.[post.slug]} noSubject={noSubject} />
            </li>
          ))}
        </ul>
        {cut && (
          <button type="button" onClick={() => setExpanded([...expanded, section.key])} className="min-h-10 w-full cursor-pointer rounded-lg border bg-card text-sm font-medium transition-colors hover:bg-muted/60">
            Ver las {section.posts.length} {many} de {section.label}
          </button>
        )}
      </>
    )
  }

  return (
    <div className="@container/blog">
      <div className="@4xl/blog:grid @4xl/blog:grid-cols-[236px_minmax(0,1fr)] @4xl/blog:items-start @4xl/blog:gap-8">
        <nav
          aria-label={places}
          className="hidden space-y-4 @4xl/blog:sticky @4xl/blog:top-[calc(var(--header-height)+1rem)] @4xl/blog:block @4xl/blog:max-h-[calc(100svh-var(--header-height)-2rem)] @4xl/blog:overflow-y-auto"
        >
          <MenuButton item={{ key: "", label: "Todas", count: visible.length }} current={selected === null} onPick={() => pick(null)} all />
          {menu.map(({ block, items }) => (
            <div key={block}>
              {block !== "general" && <p className="mb-1 px-2.5 text-[13px] font-semibold text-muted-foreground">{BLOCK_LABELS[block]}</p>}
              <ul className="m-0 list-none space-y-0.5 p-0">
                {items.map((item) => (
                  <li key={item.key}>
                    <MenuButton item={item} current={selected === item.key} onPick={() => pick(item.key)} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="@container/list min-w-0 space-y-8">
          <div className="flex flex-col gap-2.5 @2xl/list:flex-row">
            <label className="flex h-11 min-w-0 cursor-text items-center gap-2.5 rounded-xl border bg-card px-3.5 transition-shadow focus-within:ring-2 focus-within:ring-ring/60 @2xl/list:flex-1">
              <Search className="size-[17px] shrink-0 text-muted-foreground" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => event.key === "Escape" && setQuery("")}
                placeholder={tab === "idea" ? "Busca un concepto: Gauss, réplicas, métrica…" : tab === "curiosidad" ? "Busca: QR, contraseñas, Monty Hall…" : "Busca un tema o una asignatura…"}
                aria-label="Buscar en el blog"
                autoComplete="off"
                className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
              />
            </label>
            <div className={cn("flex gap-2.5", !hasAnimated && "@4xl/blog:hidden")}>
              <span className="relative min-w-0 flex-1 @4xl/blog:hidden">
                <select
                  aria-label={tab === "curiosidad" ? "Serie" : "Asignatura"}
                  value={selected ?? ""}
                  onChange={(event) => pick(event.target.value || null)}
                  className="h-11 w-full cursor-pointer appearance-none rounded-xl border bg-card pr-9 pl-3.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">{places}</option>
                  {menu.map(({ block, items }) =>
                    block === "general" ? (
                      items.map((item) => (
                        <option key={item.key} value={item.key}>
                          {item.label} ({item.count})
                        </option>
                      ))
                    ) : (
                      <optgroup key={block} label={BLOCK_LABELS[block]}>
                        {items.map((item) => (
                          <option key={item.key} value={item.key}>
                            {item.label} ({item.count})
                          </option>
                        ))}
                      </optgroup>
                    ),
                  )}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              </span>
              {hasAnimated && (
                <button
                  type="button"
                  aria-pressed={onlyAnimated}
                  onClick={() => setOnlyAnimated(!onlyAnimated)}
                  className={cn(
                    "inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    onlyAnimated ? "border-foreground bg-foreground text-background" : "bg-card hover:bg-muted/60",
                  )}
                >
                  <Play className="size-3 fill-current" aria-hidden="true" />
                  Con animaciones
                </button>
              )}
            </div>
          </div>

          {(searching || onlyAnimated) && (
            <p aria-live="polite" className="text-sm text-muted-foreground">
              {visible.length === 0
                ? "Nada coincide con lo que buscas. Prueba con el nombre del concepto o quita los filtros."
                : approximate
                  ? `Nada tiene todas las palabras de «${query.trim()}». Lo más parecido:`
                  : plural(visible.length, one, many)}
            </p>
          )}
          {selected && visible.length > 0 && sections.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {tab === "curiosidad" ? "En esta serie" : "En esta asignatura"} no hay nada así.{" "}
              <button type="button" onClick={() => pick(null)} className="cursor-pointer font-medium text-foreground underline underline-offset-4">
                Verlo en todas
              </button>
            </p>
          )}

          {withCards && !selected && !searching && !onlyAnimated && <Latest posts={posts.slice(0, LATEST)} covers={covers} />}

          {sections.map((section) => (
            <section key={section.key} aria-labelledby={`seccion-${section.key}`} className="space-y-3.5">
              <h2 id={`seccion-${section.key}`} className="text-lg font-semibold">
                {section.label} <span className="ml-1.5 text-[13.5px] font-normal text-muted-foreground">{plural(section.posts.length, one, many)}</span>
              </h2>
              {withCards ? cards(section, selected !== null || tab === "curiosidad") : <PostRows posts={section.posts} />}
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}

function MenuButton({ item, current, onPick, all }: { item: MenuItem; current: boolean; onPick: () => void; all?: boolean }) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-current={current ? "true" : undefined}
      className={cn(
        "flex min-h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        current && "bg-muted font-semibold",
      )}
    >
      <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-[3px]", all ? "bg-foreground" : item.tone != null ? getSubjectTheme(item.tone).accent : "bg-muted-foreground")} />
      <span className="min-w-0 flex-1 leading-snug">{item.label}</span>
      <span className="text-[13px] font-normal text-muted-foreground tabular-nums">{item.count}</span>
    </button>
  )
}

function Meta({ post }: { post: CatalogPost }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12.5px] text-muted-foreground">
      {post.animations > 0 && (
        <span className="inline-flex items-center gap-1 font-semibold text-foreground">
          <Play className="size-2.5 fill-current" aria-hidden="true" />
          {plural(post.animations, "animación", "animaciones")}
        </span>
      )}
      <span>{formatMinutes(post.minutes)}</span>
    </span>
  )
}

// «Tema 1» no se parte al cambiar de línea.
const whereOf = (post: CatalogPost, noSubject?: boolean) => [!noSubject && placeLabel(post), post.where?.replace(/^(\S+) /, "$1\u00a0")].filter(Boolean).join(" · ")

// Una idea: su portada y la pregunta que responde. En estrecho, la portada va a la izquierda.
function IdeaCard({ post, cover, noSubject }: { post: CatalogPost; cover: React.ReactNode; noSubject: boolean }) {
  const where = whereOf(post, noSubject)
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="flex h-full min-w-0 overflow-hidden rounded-[14px] border bg-card text-card-foreground transition-colors outline-none hover:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring @md/list:flex-col"
    >
      <span className="w-28 shrink-0 @md/list:h-[130px] @md/list:w-auto">{cover}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5 p-3.5 @md/list:p-4">
        {where && <span className={cn("text-[12.5px] leading-snug font-semibold", toneText(post.tone))}>{where}</span>}
        <span className="text-base leading-snug font-semibold text-balance">{post.heading}</span>
        <span className="hidden text-[13px] leading-snug text-muted-foreground @md/list:block">
          <span className="line-clamp-2">{post.title}</span>
        </span>
        <span className="mt-auto pt-1">
          <Meta post={post} />
        </span>
      </span>
    </Link>
  )
}

function Latest({ posts, covers }: { posts: CatalogPost[]; covers?: Record<string, React.ReactNode> }) {
  const [first, ...rest] = posts
  if (!first) return null
  const text = (post: CatalogPost, big?: boolean) => (
    <>
      <span className={cn("text-[12.5px] font-semibold", toneText(post.tone))}>{whereOf(post)}</span>
      <span className={cn("text-balance", big ? "text-[22px] leading-tight font-bold tracking-tight" : "text-[17px] leading-snug font-semibold")}>{post.heading}</span>
      <span className={cn("text-muted-foreground", big ? "text-sm leading-normal" : "text-[13px] leading-snug")}>{post.title}</span>
      <Meta post={post} />
    </>
  )
  const link = "outline-none transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
  return (
    <section aria-labelledby="lo-ultimo" className="hidden space-y-3.5 @md/list:block">
      <h2 id="lo-ultimo" className="text-lg font-semibold">
        Lo último
      </h2>
      <div className="grid overflow-hidden rounded-2xl border bg-card @2xl/list:grid-cols-[1.5fr_1fr]">
        <Link href={`/blog/${first.slug}`} className={cn("flex min-w-0 flex-col rounded-l-2xl", link)}>
          <span className="block h-[190px]">{covers?.[first.slug]}</span>
          <span className="flex flex-1 flex-col justify-center gap-2 p-5">{text(first, true)}</span>
        </Link>
        <div className="flex min-w-0 flex-col divide-y border-t @2xl/list:border-t-0 @2xl/list:border-l">
          {rest.map((post) => (
            <Link key={post.slug} href={`/blog/${post.slug}`} className={cn("flex flex-1 flex-col justify-center gap-1.5 px-5 py-4", link)}>
              {text(post)}
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

// Apuntes y ejercicios: filas en orden, dentro de una caja.
function PostRows({ posts }: { posts: CatalogPost[] }) {
  return (
    <ul className="m-0 list-none divide-y overflow-hidden rounded-xl border bg-card p-0">
      {posts.map((post) => (
        <li key={post.slug}>
          <Link
            href={`/blog/${post.slug}`}
            className="flex min-h-[50px] items-center gap-3 px-3.5 py-2.5 transition-colors outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            {post.where && (
              <span className={cn("w-[62px] shrink-0 rounded-md py-0.5 text-center text-[12.5px] font-semibold", post.tone != null ? getSubjectTheme(post.tone).chip : "bg-muted text-muted-foreground")}>
                {post.where}
              </span>
            )}
            <span className="flex min-w-0 flex-1 flex-col gap-0.5 @md/list:flex-row @md/list:items-center @md/list:gap-3">
              <span className="min-w-0 flex-1 text-[14.5px] leading-snug font-medium">{post.heading}</span>
              <span className="shrink-0 text-[12.5px] text-muted-foreground tabular-nums">{formatMinutes(post.minutes)}</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
