import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { addKeywords, addKeywordsProblem, cleanKeywords, MAX_KEYWORD_LENGTH, MAX_KEYWORDS, parseKeywords } from "./keywords.ts"

describe("parseKeywords", () => {
  it("separa por comas, punto y coma y saltos de línea, y recorta", () => {
    assert.deepEqual(parseKeywords(" PyE, Estadística ;Fulanito\n  Pérez  López ,, "), ["PyE", "Estadística", "Fulanito", "Pérez López"])
  })
  it("un texto vacío no da nada", () => {
    assert.deepEqual(parseKeywords("  , ; "), [])
  })
})

describe("cleanKeywords", () => {
  it("quita duplicados ignorando mayúsculas y tildes; gana la primera", () => {
    assert.deepEqual(cleanKeywords(["Estadística", "estadistica", "PyE", "pye"]), ["Estadística", "PyE"])
  })
})

describe("addKeywords", () => {
  it("pegar «PyE, Estadística, Fulanito» crea tres", () => {
    const result = addKeywords([], "PyE, Estadística, Fulanito")
    assert.deepEqual(result.keywords, ["PyE", "Estadística", "Fulanito"])
    assert.equal(addKeywordsProblem(result), null)
  })
  it("ignora las que ya están (sin mayúsculas ni tildes)", () => {
    assert.deepEqual(addKeywords(["PyE"], "pye, Cálculo 1, calculo 1").keywords, ["PyE", "Cálculo 1"])
  })
  it("no añade las demasiado largas y lo avisa", () => {
    const result = addKeywords(["PyE"], `${"a".repeat(MAX_KEYWORD_LENGTH + 1)}, ok`)
    assert.deepEqual(result.keywords, ["PyE", "ok"])
    assert.match(addKeywordsProblem(result) ?? "", /60 caracteres/)
  })
  it("respeta el máximo", () => {
    const full = Array.from({ length: MAX_KEYWORDS }, (_, i) => `k${i}`)
    const result = addKeywords(full, "otra")
    assert.equal(result.keywords.length, MAX_KEYWORDS)
    assert.match(addKeywordsProblem(result) ?? "", /Máximo 20/)
  })
})
