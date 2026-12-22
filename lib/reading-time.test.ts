import assert from "node:assert/strict"
import { test } from "node:test"
import { formatMinutes, readingMinutes } from "./reading-time.ts"

const words = (count: number) => Array(count).fill("a").join(" ")
const step = (code: string) => `<CodeStep title="x">\n\nnota\n\n\`\`\`java\n${code}\n\`\`\`\n\n\`\`\`uml\n${words(500)}\n\`\`\`\n\n</CodeStep>\n`

test("80 palabras son un minuto y se redondea hacia arriba", () => {
  assert.equal(readingMinutes(words(80)), 1)
  assert.equal(readingMinutes(words(81)), 2)
})

test("el código normal cuenta", () => assert.equal(readingMinutes(`\`\`\`java\n${words(158)}\n\`\`\``), 2))

test("de una animación solo cuenta el texto y el código del último paso", () => {
  const animation = `<CodeSteps title="t">\n\n${step(words(400))}\n${step(words(60))}\n</CodeSteps>`
  assert.equal(readingMinutes(animation), 1)
  assert.equal(readingMinutes(`${animation}\n\n${words(80)}`), 2)
})

test("minutos y horas", () => {
  assert.deepEqual([0, 14, 60, 88, 120].map(formatMinutes), ["0 min", "14 min", "1 h", "1 h 28 min", "2 h"])
})
