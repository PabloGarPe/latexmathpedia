import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { subjectAbbreviation } from "./subject-theme.ts"

suite("subjectAbbreviation", () => {
  test("ejemplos de la issue", () => {
    assert.equal(subjectAbbreviation("Ecuaciones Diferenciales I"), "ED I")
    assert.equal(subjectAbbreviation("Análisis III"), "ANÁ III")
    assert.equal(subjectAbbreviation("Álgebra 1"), "ÁLG 1")
    assert.equal(subjectAbbreviation("Resolución Numérica de Ecuaciones Diferenciales Ordinarias"), "RNEDO")
  })
  test("quita palabras vacías", () => {
    assert.equal(subjectAbbreviation("Diseño del Software"), "DS")
    assert.equal(subjectAbbreviation("Probabilidad y Estadística"), "PE")
    assert.equal(subjectAbbreviation("Introducción a la Programación"), "IP")
  })
  test("una palabra: sus 3 primeras letras; con numeral lo conserva", () => {
    assert.equal(subjectAbbreviation("Topología I"), "TOP I")
    assert.equal(subjectAbbreviation("Cálculo"), "CÁL")
    assert.equal(subjectAbbreviation("Cálculo 2"), "CÁL 2")
  })
  test("casos límite", () => {
    assert.equal(subjectAbbreviation(""), "")
    assert.equal(subjectAbbreviation(undefined), "")
    assert.equal(subjectAbbreviation("  de la  "), "")
    assert.equal(subjectAbbreviation("III"), "III")
    assert.equal(subjectAbbreviation("Matemática Discreta (optativa)"), "MDO")
  })
})
