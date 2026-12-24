import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import test from "node:test"
import matter from "gray-matter"
import { blockOf, blogMenu, blogSearch, BLOG_TABS, hasBlock, ideaSections, subjectKey, subjectSections, tabOf, unitsLabel, type CatalogPost } from "./blog-catalog.ts"
import { COVERS } from "./covers.ts"

const post = (slug: string, extra: Partial<CatalogPost> = {}): CatalogPost => ({ slug, heading: slug, title: slug, order: 0, minutes: 5, animations: 0, terms: [], ...extra })
const POSTS = [
  post("gauss", { heading: "¿Cómo se calcula un área mirando solo dos puntos?", subject: "Topología I", subjectId: 23, order: 2, terms: ["cuadratura"] }),
  post("replicas", { heading: "¿Por qué R + W > N?", subject: "Bases de Datos", subjectId: 16, animations: 2 }),
  post("campana", { subject: "Análisis III", subjectId: 1, order: 1 }),
  post("metrica", { subject: "Topología I", subjectId: 23, order: 1 }),
  post("pitagoras"),
]
const slugs = (posts: CatalogPost[]) => posts.map(({ slug }) => slug)

test("todas las asignaturas del blog tienen bloque", () => {
  const dir = path.join(process.cwd(), "content/posts")
  for (const file of fs.readdirSync(dir)) {
    const { subject } = matter(fs.readFileSync(path.join(dir, file), "utf-8")).data
    if (subject) assert.ok(hasBlock(subject), `${file}: ${subject}`)
  }
  assert.equal(blockOf(undefined), "general")
  assert.equal(blockOf("Otra"), "general")
})

test("cada portada es de una idea que existe y sus trazos son números", () => {
  for (const [slug, cover] of Object.entries(COVERS)) {
    const { data } = matter(fs.readFileSync(path.join(process.cwd(), "content/posts", `${slug}.mdx`), "utf-8"))
    assert.equal(data.kind, "idea", slug)
    for (const d of Object.values(cover)) assert.match(d, /^[MLZahv\d .-]+$/, slug)
  }
})

test("nombre de los temas", () => {
  assert.equal(unitsLabel([]), undefined)
  assert.equal(unitsLabel(["Tema 1"]), "Tema 1")
  assert.equal(unitsLabel(["Tema 2", "Tema 3"]), "Temas 2 y 3")
  assert.equal(unitsLabel(["Tema 2", "Tema 4", "Tema 5"]), "Temas 2, 4 y 5")
  assert.equal(unitsLabel(["Grafos", "Tema 4"]), "Grafos")
})

test("clave de una asignatura", () => {
  assert.equal(subjectKey(POSTS[0]), "asignatura-23")
  assert.equal(subjectKey({ subject: "Análisis III" }), "asignatura-analisis-iii")
  assert.equal(subjectKey({}), "general")
})

test("menú: por bloques y con los números de lo que se ve", () => {
  const menu = blogMenu(POSTS, [POSTS[0]])
  assert.deepEqual(menu.map(({ block, items }) => [block, items.map(({ label, count }) => [label, count])]), [
    ["matematicas", [["Análisis III", 0], ["Topología I", 1]]],
    ["informatica", [["Bases de Datos", 0]]],
    ["general", [["General", 0]]],
  ])
})

test("ideas: por bloque como llegan; de una asignatura, en orden de tema", () => {
  assert.deepEqual(ideaSections(POSTS, null).map(({ label, posts }) => [label, slugs(posts)]), [
    ["Matemáticas", ["gauss", "campana", "metrica"]],
    ["Informática", ["replicas"]],
    ["General", ["pitagoras"]],
  ])
  assert.deepEqual(ideaSections(POSTS, "asignatura-23").map(({ label, posts }) => [label, slugs(posts)]), [["Topología I", ["metrica", "gauss"]]])
})

test("filas: una sección por asignatura", () => {
  assert.deepEqual(subjectSections(POSTS).map(({ label }) => label), ["Análisis III", "Topología I", "Bases de Datos", "General"])
  assert.deepEqual(subjectSections(POSTS, "asignatura-99"), [])
})

test("curiosidades: por series, en el orden del menú", () => {
  const curious = [post("monty", { theme: "azar" }), post("dni", { theme: "errores", terms: ["módulo 23"] }), post("cumple", { theme: "azar" })]
  assert.deepEqual(subjectSections(curious).map(({ key, label, posts }) => [key, label, slugs(posts)]), [
    ["serie-errores", "Mensajes que se arreglan solos", ["dni"]],
    ["serie-azar", "El azar engaña", ["monty", "cumple"]],
  ])
  assert.deepEqual(subjectSections(curious, "serie-azar").map(({ posts }) => slugs(posts)), [["monty", "cumple"]])
  assert.deepEqual(slugs(blogSearch(curious)("azar").posts), ["monty", "cumple"])
  assert.equal(tabOf({ kind: "idea", theme: "azar" }), "curiosidad")
  assert.equal(tabOf({ kind: "idea" }), "idea")
  assert.equal(new Set(BLOG_TABS.map(({ href }) => href)).size, 4)
})

test("búsqueda por pregunta, palabra clave o asignatura, sin cambiar el orden", () => {
  const search = blogSearch(POSTS)
  assert.deepEqual(slugs(search("area puntos").posts), ["gauss"])
  assert.deepEqual(slugs(search("cuadratura").posts), ["gauss"])
  assert.deepEqual(slugs(search("topología").posts), ["gauss", "metrica"])
  assert.deepEqual(slugs(search("maxwell").posts), [])
})
