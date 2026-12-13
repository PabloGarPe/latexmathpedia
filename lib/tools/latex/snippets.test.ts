import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { applySnippet, SNIPPET_GROUPS } from "./snippets.ts"

suite("Fragmentos de LaTeX", () => {
  test("sin selección, el cursor queda en la marca", () => {
    const result = applySnippet("x = ", 4, 4, "\\frac{¦}{}")
    assert.equal(result.text, "x = \\frac{}{}")
    assert.equal(result.caret, "x = \\frac{".length)
  })
  test("con selección, el texto entra en la marca y el cursor queda tras ella", () => {
    const result = applySnippet("a+b", 0, 3, "\\frac{¦}{}")
    assert.equal(result.text, "\\frac{a+b}{}")
    assert.equal(result.caret, "\\frac{a+b".length)
  })
  test("sin marca, el cursor queda al final de lo insertado y la selección se sustituye", () => {
    const result = applySnippet("x y", 1, 2, "\\le ")
    assert.equal(result.text, "x\\le y")
    assert.equal(result.caret, "x\\le ".length)
  })
  test("tolera posiciones fuera de rango y al revés", () => {
    assert.equal(applySnippet("ab", 9, 9, "^{¦}").text, "ab^{}")
    assert.equal(applySnippet("abc", 2, 0, "[¦]").text, "[ab]c")
  })
  test("todos los fragmentos tienen etiqueta y como mucho una marca de cursor", () => {
    for (const group of SNIPPET_GROUPS)
      for (const snippet of group.snippets) {
        assert.ok(snippet.label.length > 0 && snippet.title.length > 0)
        assert.ok(snippet.insert.split("¦").length <= 2, snippet.title)
      }
  })
})
