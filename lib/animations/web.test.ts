import assert from "node:assert/strict"
import test from "node:test"
import { BREAKPOINT, boxSizes, decidingColumn, halvesFit, inherit, knockout, LOAD, loopFrames, pageAt, pageLayout, points, PROGRAMS, RULES, specificityOf, type PageMode } from "./web.ts"

const range = (count: number) => Array.from({ length: count }, (_, i) => i)

test("cascada: gana la que quedaría primera al ordenar por importancia, origen, especificidad y orden", () => {
  for (let mask = 1; mask < 1 << RULES.length; mask++) {
    const rules = RULES.filter((_, i) => mask & (1 << i))
    const weight = (i: number) => {
      const rule = rules[i]
      const [a, b, c] = specificityOf(rule.selector)
      return ((((rule.important ? 2 : rule.origin === "autor" ? 1 : 0) * 50 + a) * 50 + b) * 50 + c) * 50 + i
    }
    const best = range(rules.length).sort((x, y) => weight(y) - weight(x))[0]
    const { out, winner } = knockout(rules)
    assert.equal(winner, rules[best])
    assert.equal(Object.keys(out).length, rules.length - 1)
  }
  assert.deepEqual(knockout(RULES.slice(0, 5)).out, { ua: "origen", tag: "especificidad", nested: "especificidad", class: "orden" })
})

test("especificidad: once clases no ganan a un id aunque sumen más puntos", () => {
  const classes = specificityOf(".a".repeat(11))
  assert.deepEqual(classes, [0, 11, 0])
  assert.equal(decidingColumn(specificityOf("#inicio"), classes), 0)
  assert.ok(points(classes) > points(specificityOf("#inicio")))
  assert.equal(decidingColumn([0, 1, 2], [0, 1, 2]), null)
  // El ejemplo de los apuntes: div, #content, .highlight y p.
  assert.equal(points(specificityOf("div#content .highlight p")), 112)
})

test("herencia: color y tamaño de letra bajan; margen y borde, no", () => {
  assert.deepEqual(inherit("color", false).map((item) => item.value), ["blue", "blue", "blue", "blue"])
  assert.deepEqual(inherit("color", true).map((item) => item.value), ["blue", "blue", "crimson", "crimson"])
  assert.deepEqual(inherit("margin", true).map((item) => item.source), ["propia", "inicial", "propia", "inicial"])
})

test("cajas: lo que se ve y lo que ocupa", () => {
  const box = { width: 200, padding: 20, border: 5, margin: 10 }
  assert.deepEqual(boxSizes({ ...box, sizing: "content-box" }), { content: 200, visible: 250, total: 270 })
  assert.deepEqual(boxSizes({ ...box, sizing: "border-box" }), { content: 150, visible: 200, total: 220 })
  assert.equal(boxSizes({ ...box, width: 20, sizing: "border-box" }).visible, 50)
  assert.equal(halvesFit(400, 0, 0, "content-box"), true)
  assert.equal(halvesFit(400, 1, 0, "content-box"), false)
  assert.equal(halvesFit(400, 40, 4, "border-box"), true)
})

test("página: los bloques no se pisan y caben en su ancho", () => {
  for (const mode of ["fijo", "media", "rejilla"] as PageMode[])
    for (let width = 280; width <= 1000; width += 5) {
      const { blocks, columns, width: page } = pageLayout(mode, width)
      for (const a of blocks) {
        assert.ok(a.w > 100 && a.x >= 0 && a.x + a.w <= page + 1e-9)
        for (const b of blocks) if (a !== b) assert.ok(a.x + a.w <= b.x + 1e-9 || b.x + b.w <= a.x + 1e-9 || a.y + a.h <= b.y || b.y + b.h <= a.y)
      }
      if (mode === "media") assert.equal(columns, width <= BREAKPOINT ? 1 : 3)
      if (mode === "rejilla") for (const block of blocks.slice(1)) assert.ok(block.w >= 200)
    }
  assert.equal(pageLayout("fijo", 300).width, 960)
})

test("recargar pierde lo escrito y pasa por blanco; fetch, no", () => {
  for (const t of range(61).map((i) => (i / 60) * LOAD.end)) {
    assert.equal(pageAt("fetch", t).draft && !pageAt("fetch", t).blank, true)
    if (pageAt("recarga", t).blank) assert.equal(pageAt("recarga", t).draft, false)
  }
  assert.equal(pageAt("recarga", LOAD.end).comments, pageAt("fetch", LOAD.end).comments)
})

test("pila y cola: el mismo orden que al ejecutar el programa de verdad", async () => {
  for (const program of PROGRAMS) {
    const out: string[] = []
    const code = program.lines.join("\n").replace("1000", "5")
    const run = new Function("console", "fetch", "url", "calcularTresSegundos", code)
    run({ log: (text: string) => out.push(text) }, () => new Promise((resolve) => setTimeout(resolve, 5)), "", () => { const end = Date.now() + 15; while (Date.now() < end); })
    await new Promise((resolve) => setTimeout(resolve, 40))
    const frames = loopFrames(program)
    assert.deepEqual(frames.at(-1)!.output, out, program.id)
    assert.ok(frames.filter((frame) => frame.moment === "recoge").length === 1 + Number(program.id === "both"))
    assert.deepEqual([frames.at(-1)!.queue, frames.at(-1)!.outside], [[], []])
  }
})
