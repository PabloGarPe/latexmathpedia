import assert from "node:assert/strict"
import test from "node:test"
import { outlineOf, rehypeHeadingIds } from "./headings.ts"

test("títulos de segundo nivel, sin código ni fórmulas y con ids únicos", () => {
  const mdx = "## Dónde están los nodos\n\n```md\n## no\n```\n\n$$\n## tampoco\n$$\n\n### Menor\n\n## Por qué no pasa de $2n-1$\n\n## Dónde están los nodos\n\n## ¿?"
  assert.deepEqual(outlineOf(mdx), { level: 2, headings: [
    { id: "donde-estan-los-nodos", text: "Dónde están los nodos" },
    { id: "por-que-no-pasa-de-2n-1", text: "Por qué no pasa de $2n-1$" },
    { id: "donde-estan-los-nodos-2", text: "Dónde están los nodos" },
    { id: "apartado", text: "¿?" },
  ] })
})

test("con un solo título de segundo nivel, los de tercero", () => {
  assert.deepEqual(outlineOf("## Series\n### Una\n### Otra"), { level: 3, headings: [{ id: "una", text: "Una" }, { id: "otra", text: "Otra" }] })
})

test("los ids van a los h2 por orden, también dentro de una caja", () => {
  const h2 = () => ({ type: "element", tagName: "h2", properties: {} as Record<string, unknown> })
  const [a, b, c] = [h2(), h2(), h2()]
  rehypeHeadingIds({ level: 2, headings: [{ id: "uno", text: "" }, { id: "dos", text: "" }] })()({ type: "root", children: [a, { type: "mdxJsxFlowElement", children: [b] }, c] })
  assert.deepEqual([a, b, c].map(({ properties }) => properties.id), ["uno", "dos", undefined])
})
