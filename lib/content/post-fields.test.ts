import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import test from "node:test"
import matter from "gray-matter"
import { countAnimations, postFieldIssues, postFields } from "./post-fields.ts"

const DIR = path.join(process.cwd(), "content/posts")
const posts = fs.readdirSync(DIR).map((file) => ({ slug: file.replace(/\.mdx?$/, ""), ...matter(fs.readFileSync(path.join(DIR, file), "utf-8")) }))

test("todas las entradas dicen qué son", () => {
  assert.ok(posts.length >= 47)
  for (const { slug, data } of posts) assert.deepEqual(postFieldIssues(data), [], slug)
})

test("ninguna entrada ocupa la ruta de una pestaña", () => {
  for (const { slug } of posts) assert.ok(!["apuntes", "curiosidades", "ejercicios"].includes(slug), slug)
})

test("fallos del frontmatter", () => {
  const count = (data: Record<string, unknown>) => postFieldIssues(data).length
  const notes = { kind: "apuntes", topic: "Grafos", subject: "Análisis III" }
  assert.equal(count(notes), 0)
  assert.equal(count({ kind: "idea", question: "¿Qué?" }), 0)
  assert.equal(count({ kind: "otro", topic: "Grafos" }), 1)
  assert.equal(count({ kind: "idea" }), 1)
  assert.equal(count({ kind: "idea", question: "¿Qué?", topic: "Grafos" }), 1)
  assert.equal(count({ kind: "idea", question: "¿".padEnd(71, "a") }), 1)
  assert.equal(count({ kind: "ejercicios" }), 1)
  assert.equal(count({ kind: "idea", question: "¿Qué?", theme: "azar" }), 0)
  assert.equal(count({ kind: "idea", question: "¿Qué?", theme: "otra" }), 1)
  assert.equal(count({ kind: "idea", question: "¿Qué?", theme: "azar", subject: "Análisis III" }), 1)
  assert.equal(count({ ...notes, subject: undefined, theme: "azar" }), 1)
  assert.equal(count({ ...notes, question: "¿Qué?" }), 1)
  assert.equal(count({ ...notes, subject: undefined, units: [1] }), 1)
  assert.equal(count({ ...notes, units: [] }), 1)
  assert.equal(count({ ...notes, units: ["1"] }), 1)
})

test("campos con valores que no valen", () => {
  assert.deepEqual(postFields({ kind: "ejercicios", units: [1, "2", 3.5] }), { kind: "ejercicios", units: [1] })
  assert.deepEqual(postFields({ kind: "idea", theme: "azar" }), { kind: "idea", theme: "azar", units: [] })
  assert.deepEqual(postFields({ kind: "idea", theme: "toString" }), { kind: "idea", units: [] })
  assert.deepEqual(postFields({}), { kind: "idea", units: [] })
})

test("animaciones de una entrada", () => {
  const count = (slug: string) => countAnimations(posts.find((post) => post.slug === slug)!.content)
  assert.equal(count("rnedo-tema-1-integracion-numerica"), 3)
  assert.equal(count("rnedo-tema-2-problema-de-valor-inicial"), 5)
  assert.equal(count("analisis-3-tema-1"), 0)
  assert.equal(countAnimations("<DemBox>\n</DemBox>\n<CodeSteps title=\"a\">\n<CodeStep>\n```tsx\n<Otro />\n```\n</CodeStep>\n</CodeSteps>\n<MessageFlow />"), 2)
})
