import assert from "node:assert/strict"
import { test } from "node:test"
import { animationId, findCodeSteps } from "./code-steps-source.ts"

const block = (title: string) => `<CodeSteps title="${title}" file="A.java">\n\n<CodeStep title="Uno">\n\n\`\`\`java\nList<A> a;\n\`\`\`\n\n</CodeStep>\n\n</CodeSteps>`

test("el identificador no lleva tildes, espacios ni signos", () => {
  assert.equal(animationId("De un switch a Factory Method"), "de-un-switch-a-factory-method")
  assert.equal(animationId("¿Composición o herencia? (I)"), "composicion-o-herencia-i")
})

test("encuentra cada animación entera y en orden", () => {
  const found = findCodeSteps(`Texto\n\n${block("Una")}\n\nMás \`<CodeSteps title="no">\` texto\n\n${block("Otra más")}\n`)
  assert.deepEqual(found.map(({ id, title }) => [id, title]), [["una", "Una"], ["otra-mas", "Otra más"]])
  assert.equal(found[1].mdx, block("Otra más"))
  assert.deepEqual(findCodeSteps("nada"), [])
})

test("dos con el mismo título son un error", () => {
  assert.throws(() => findCodeSteps(`${block("Una")}\n${block("Una")}`), /«Una»/)
})
