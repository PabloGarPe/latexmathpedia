import { createSearch } from "../search-engine.ts"
import { THEME_LABELS, type PostKind, type Theme } from "./post-fields.ts"

// Lógica pura de los listados del blog (#696): `/blog` (ideas), `/blog/curiosidades`, `/blog/apuntes` y `/blog/ejercicios`. El componente
// cliente recibe solo lo mínimo de cada entrada.

export type CatalogPost = {
  slug: string
  // La pregunta de una idea o de qué va un texto de apuntes o ejercicios.
  heading: string
  title: string
  subject?: string
  subjectId?: number
  // La serie de una curiosidad, que no tiene asignatura.
  theme?: Theme
  // Lo que da el color: el id de la asignatura o el de la serie.
  tone?: number
  // «Tema 3», «Temas 2 y 3»: el nombre sale del backend; sin él, no se pinta.
  where?: string
  // Orden dentro de la asignatura (posición del tema o parte de la serie).
  order: number
  minutes: number
  animations: number
  terms: string[]
}

export type Block = "matematicas" | "informatica" | "general"

export const BLOCK_LABELS: Record<Block, string> = { matematicas: "Matemáticas", informatica: "Informática", general: "General" }
const BLOCKS = Object.keys(BLOCK_LABELS) as Block[]

// Cada asignatura en su bloque del menú. Un test avisa si una entrada tiene una que no está.
const SUBJECT_BLOCKS: Record<Exclude<Block, "general">, string[]> = {
  matematicas: [
    "Álgebra 1",
    "Álgebra Lineal",
    "Análisis I",
    "Análisis II",
    "Análisis III",
    "Análisis Numérico Matricial",
    "Códigos Correctores y Criptografía",
    "Ecuaciones Diferenciales I",
    "Geometría de Curvas y Superficies",
    "Inferencia Estadística",
    "Introducción al Análisis",
    "Métodos Numéricos",
    "Modelos de Optimización de Redes",
    "Probabilidad y Estadística",
    "Programación Matemática",
    "Resolución Numérica de Ecuaciones Diferenciales Ordinarias",
    "Topología I",
  ],
  informatica: [
    "Algoritmia",
    "Arquitectura de Computadores",
    "Autómatas y Matemáticas Discretas",
    "Bases de Datos",
    "Computabilidad",
    "Comunicación Persona Máquina",
    "Diseño del Software",
    "Estructura de Datos",
    "Fundamentos de Computadores y Redes",
    "Ingeniería del Proceso Software",
    "Metodología de la Programación",
    "Repositorios de la Información",
    "Sistemas Operativos",
    "Software y Estándares para la Web",
    "Tecnología Electrónica de Computadores",
    "Tecnología y Paradigmas de la Programación",
  ],
}

export const hasBlock = (subject: string) => Object.values(SUBJECT_BLOCKS).some((names) => names.includes(subject))

export const blockOf = (subject: string | undefined): Block => {
  if (!subject) return "general"
  return SUBJECT_BLOCKS.matematicas.includes(subject) ? "matematicas" : SUBJECT_BLOCKS.informatica.includes(subject) ? "informatica" : "general"
}

const SHORT_NAMES: Record<string, string> = { "Resolución Numérica de Ecuaciones Diferenciales Ordinarias": "Resolución Numérica de EDOs" }
export const shortSubject = (subject: string | undefined) => (subject ? (SHORT_NAMES[subject] ?? subject) : BLOCK_LABELS.general)

// De qué es una entrada: su serie o su asignatura.
export const placeLabel = ({ theme, subject }: { theme?: Theme; subject?: string }) => (theme ? THEME_LABELS[theme] : shortSubject(subject))

// «Tema 1», «Temas 2 y 3», «Temas 2, 4 y 5»; con nombres de otra forma, el primero.
export function unitsLabel(names: string[]): string | undefined {
  if (names.length < 2) return names[0]
  const numbers = names.map((name) => /^Tema (\d+)$/.exec(name)?.[1])
  if (numbers.some((number) => !number)) return names[0]
  return `Temas ${numbers.slice(0, -1).join(", ")} y ${numbers.at(-1)}`
}

const slugOf = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")

// Lo que va en el hash de la página: `serie-azar`, `asignatura-26`, el nombre si el backend no ha dado el id, y `general`.
export const subjectKey = ({ subject, subjectId, theme }: Pick<CatalogPost, "subject" | "subjectId" | "theme">) =>
  theme ? `serie-${theme}` : subject ? `asignatura-${subjectId ?? slugOf(subject)}` : "general"

export type MenuItem = { key: string; label: string; tone?: number; count: number }
export type MenuBlock = { block: Block; items: MenuItem[] }

const THEME_ORDER: string[] = Object.values(THEME_LABELS)
// Las asignaturas, por nombre; las series, en el orden de `THEME_LABELS`.
const inMenuOrder = (a: MenuItem, b: MenuItem) => THEME_ORDER.indexOf(a.label) - THEME_ORDER.indexOf(b.label) || a.label.localeCompare(b.label, "es")

// Las asignaturas con alguna entrada, por bloque; los números, de las que se ven ahora (`visible`).
export function blogMenu(posts: CatalogPost[], visible: CatalogPost[] = posts): MenuBlock[] {
  return BLOCKS.flatMap((block) => {
    const items = new Map<string, MenuItem>()
    for (const post of posts) {
      if (blockOf(post.subject) !== block) continue
      const key = subjectKey(post)
      if (!items.has(key)) items.set(key, { key, label: placeLabel(post), tone: post.tone, count: 0 })
    }
    for (const post of visible) {
      const item = items.get(subjectKey(post))
      if (item && blockOf(post.subject) === block) item.count++
    }
    return items.size > 0 ? [{ block, items: [...items.values()].sort(inMenuOrder) }] : []
  })
}

export type PostSection = { key: string; label: string; posts: CatalogPost[] }

const inOrder = (posts: CatalogPost[]) => [...posts].sort((a, b) => a.order - b.order)

// Ideas: con todas, una sección por bloque y lo más reciente primero (como llegan); con una asignatura, las suyas
// en orden de tema.
export function ideaSections(posts: CatalogPost[], selected: string | null): PostSection[] {
  if (selected) return subjectSections(posts, selected)
  return BLOCKS.flatMap((block) => {
    const own = posts.filter((post) => blockOf(post.subject) === block)
    return own.length > 0 ? [{ key: block, label: BLOCK_LABELS[block], posts: own }] : []
  })
}

// Apuntes, ejercicios y curiosidades: una sección por asignatura o serie, en el orden del menú y con sus partes en orden.
export function subjectSections(posts: CatalogPost[], selected: string | null = null): PostSection[] {
  return blogMenu(posts)
    .flatMap(({ items }) => items)
    .filter(({ key }) => !selected || key === selected)
    .map(({ key, label }) => ({ key, label, posts: inOrder(posts.filter((post) => subjectKey(post) === key)) }))
}

// El mismo motor que el buscador global y el de herramientas; se devuelven en el orden de siempre, no por parecido:
// el listado sigue agrupado.
export function blogSearch(posts: CatalogPost[]): (query: string) => { posts: CatalogPost[]; approximate: boolean } {
  const search = createSearch(
    posts.map((post) => ({
      kind: "blog" as const,
      key: post.slug,
      title: post.heading,
      context: [post.title, post.theme ? placeLabel(post) : post.subject, post.where].filter(Boolean).join(" · "),
      keywords: post.terms,
      href: `/blog/${post.slug}`,
    })),
  )
  return (query) => {
    const { results, approximate } = search(query)
    const found = new Set(results.map((result) => result.key))
    return { posts: posts.filter((post) => found.has(post.slug)), approximate }
  }
}

// Una curiosidad es una idea con serie: comparte reglas, portada y tarjeta, pero tiene su pestaña (#753).
export type BlogTab = PostKind | "curiosidad"

export const tabOf = ({ kind, theme }: { kind: PostKind; theme?: Theme }): BlogTab => (theme ? "curiosidad" : kind)

export const BLOG_TABS: { tab: BlogTab; href: string; label: string; short: string }[] = [
  { tab: "idea", href: "/blog", label: "Ideas", short: "Ideas" },
  { tab: "curiosidad", href: "/blog/curiosidades", label: "Curiosidades", short: "Curiosidades" },
  { tab: "apuntes", href: "/blog/apuntes", label: "Apuntes en web", short: "Apuntes" },
  { tab: "ejercicios", href: "/blog/ejercicios", label: "Ejercicios resueltos", short: "Ejercicios" },
]
