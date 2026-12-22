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
  for (const { slug } of posts) assert.ok(!["apuntes", "ejercicios"].includes(slug), slug)
})

test("fallos del frontmatter", () => {
  assert.deepEqual(postFieldIssues({ kind: "apuntes" }), [])
  assert.equal(postFieldIssues({}).length, 1)
  assert.equal(postFieldIssues({ kind: "idea" }).length, 1)
  assert.equal(postFieldIssues({ kind: "ejercicios", question: "¿Qué?" }).length, 1)
  assert.equal(postFieldIssues({ kind: "idea", question: "¿".padEnd(71, "a") }).length, 1)
  assert.equal(postFieldIssues({ kind: "apuntes", units: [1] }).length, 1)
  assert.equal(postFieldIssues({ kind: "apuntes", subject: "Análisis III", units: [] }).length, 1)
  assert.equal(postFieldIssues({ kind: "apuntes", subject: "Análisis III", units: ["1"] }).length, 1)
})

test("campos con valores que no valen", () => {
  assert.deepEqual(postFields({ kind: "ejercicios", units: [1, "2", 3.5] }), { kind: "ejercicios", units: [1] })
  assert.deepEqual(postFields({}), { kind: "idea", units: [] })
})

test("animaciones de una entrada", () => {
  const count = (slug: string) => countAnimations(posts.find((post) => post.slug === slug)!.content)
  assert.equal(count("rnedo-tema-1-integracion-numerica"), 3)
  assert.equal(count("rnedo-tema-2-problema-de-valor-inicial"), 5)
  assert.equal(count("analisis-3-tema-1"), 0)
  assert.equal(countAnimations("<DemBox>\n</DemBox>\n<CodeSteps title=\"a\">\n<CodeStep>\n```tsx\n<Otro />\n```\n</CodeStep>\n</CodeSteps>\n<MessageFlow />"), 2)
})
