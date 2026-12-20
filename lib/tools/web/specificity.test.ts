import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
// @ts-ignore: los `exports` del paquete no apuntan a sus tipos
import Specificity from "@bramus/specificity"
import { parseCascade, selectorSpecificity, specificityText, splitSelectorList } from "./specificity.ts"

const spec = (selector: string) => {
  const result = selectorSpecificity(selector)
  if (!result.ok) throw new Error(`${selector}: ${result.error}`)
  return result.value.spec
}

suite("especificidad de selectores", () => {
  test("ejemplos de la especificación de Selectors 4", () => {
    const cases: [string, [number, number, number]][] = [
      ["*", [0, 0, 0]],
      ["li", [0, 0, 1]],
      ["ul li", [0, 0, 2]],
      ["ul ol+li", [0, 0, 3]],
      ["h1 + *[rel=up]", [0, 1, 1]],
      ["ul ol li.red", [0, 1, 3]],
      ["li.red.level", [0, 2, 1]],
      ["#x34y", [1, 0, 0]],
      ["#s12:not(FOO)", [1, 0, 1]],
      [".foo :is(.bar, #baz)", [1, 1, 0]],
      [":is(em, #foo)", [1, 0, 0]],
      ["a:where(#x, .y)", [0, 0, 1]],
      ["li:nth-child(2n+1 of .a, #b)", [1, 1, 1]],
      ["p::first-line", [0, 0, 2]],
      ["p:first-line", [0, 0, 2]],
      ["a:hover", [0, 1, 1]],
      ["::slotted(span)", [0, 0, 2]],
      [":not(.a, #b)", [1, 0, 0]],
      ["a:has(> img.x)", [0, 1, 2]],
      [":host(.on)", [0, 2, 0]],
    ]
    for (const [selector, expected] of cases) assert.deepEqual(spec(selector), expected, selector)
  })
  test("coincide con la biblioteca @bramus/specificity en muchos selectores", () => {
    const selectors = [
      "a", "a b", "a > b ~ c + d", ".a.b#c", "#a #b .c", "div#main.content > p:first-child::first-letter",
      "input[type=\"text\"]:focus:not(:disabled)", "a[href^='http://x.y/'][title~=\"a b\"]", "ul > li:nth-of-type(2n+1)",
      "li:nth-child(odd)", "li:nth-last-child(2n of .x.y)", ":is(a, b.c, #d) > :where(e, #f.g)", ":not(:not(#x))",
      ":not(:is(.a, #b), .c)", "html:lang(es) body", "a:not([href]):not([tabindex])", "svg|rect", "*|*", "ns|a.b",
      "::part(label)", ":root", ":root:has(:is(#a, .b))", "div:has(+ p, > #z)", ":is(:is(:is(#a)))", "a:where(:not(#a))",
      ".\\31 0", "#\\#x", ":host-context(body.dark) .a", "::before", ":before", ".a::after", "p:nth-child(3):nth-child(even)",
      "[data-x]:is([data-y], .z)", "main :is(h1, h2, h3):not(.title)", "A:HOVER", ":focus-visible", "a:is()",
    ]
    for (const selector of selectors) {
      const expected = Specificity.calculate(selector)[0].toArray()
      assert.deepEqual(spec(selector), expected, selector)
    }
  })
  test("el desglose suma el total", () => {
    const result = selectorSpecificity("div#a.b:not(.c, #d)::before")
    assert.ok(result.ok)
    if (!result.ok) return
    assert.deepEqual(result.value.parts.map((p) => p.text), ["div", "#a", ".b", ":not(.c, #d)", "::before"])
    assert.deepEqual(result.value.parts.map((p) => p.spec), [[0, 0, 1], [1, 0, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1]])
    assert.equal(specificityText(result.value.spec), "(2, 1, 2)")
    assert.match(result.value.parts[3].note ?? "", /#d/)
  })
  test("selectores mal escritos", () => {
    for (const selector of ["", "a >", "a:is(b", "#", ".", "a[b", "a ,, b", ":"]) {
      const list = splitSelectorList(selector)
      const failed = list.some((item) => !selectorSpecificity(item).ok)
      assert.ok(failed, selector)
    }
  })
  test("comas de primer nivel", () => {
    assert.deepEqual(splitSelectorList("a, b:is(c, d), [x=\"1,2\"]"), ["a", "b:is(c, d)", "[x=\"1,2\"]"])
  })
})

suite("cascada", () => {
  test("gana la más específica y, a igualdad, la última", () => {
    const cascade = parseCascade("p\n.a p\n#x\nul li\nol li")
    assert.equal(cascade.winner?.selector, "#x")
    const tie = parseCascade("ul li\nol li")
    assert.equal(tie.winner?.selector, "ol li")
    assert.equal(tie.tie, true)
    assert.equal(cascade.tie, false)
  })
  test("!important y el estilo en línea", () => {
    assert.equal(parseCascade("#a #b #c\n@estilo").winner?.inline, true)
    assert.equal(parseCascade("a !important\n@estilo\n#a #b").winner?.selector, "a")
    assert.equal(parseCascade("a !important\n@estilo !important").winner?.inline, true)
  })
  test("listas con comas y errores por línea", () => {
    const cascade = parseCascade("h1, #t\na >\n.c")
    assert.deepEqual(cascade.entries.map((e) => e.selector), ["h1", "#t", ".c"])
    assert.equal(cascade.errors.length, 1)
    assert.equal(cascade.errors[0].line, 2)
    assert.equal(cascade.winner?.selector, "#t")
  })
})
