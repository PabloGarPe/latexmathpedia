import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { folding, middleSquare, modular, stringHash } from "./hash-functions.ts"

suite("funciones hash de los apuntes", () => {
  test("enteros: módulo, plegamiento y mitad del cuadrado", () => {
    assert.equal(modular(BigInt(44564), 500).value, 64)
    assert.equal(folding(BigInt(445642), 100, 3).value, 87)
    assert.equal(middleSquare(BigInt(4456), 100).value, 55)
    assert.match(middleSquare(BigInt(4456), 100).steps[0], /19855936/)
  })

  test("cadenas: GATO con n = 100", () => {
    assert.equal(stringHash("GATO", 100, "ascii", 3).value, 99)
    assert.equal(stringHash("GATO", 100, "weights27", 3).value, 98)
    assert.equal(stringHash("GATO", 100, "weights32", 3).value, 55)
    assert.equal(stringHash("GATO", 100, "horner", 3).value, 55)
  })

  test("Horner y pesos de 32 dan lo mismo con cualquier cadena y tamaño", () => {
    for (const text of ["a", "casa", "Estructura de Datos", "ñandú"]) {
      for (const size of [7, 100, 10007]) assert.equal(stringHash(text, size, "horner", 3).value, stringHash(text, size, "weights32", 3).value)
    }
  })

  test("la suma ASCII colisiona con los anagramas (cosa, saco, caso) y los pesos de 27 no", () => {
    const words = ["cosa", "saco", "caso"]
    assert.equal(new Set(words.map((word) => stringHash(word, 10007, "ascii", 3).value)).size, 1)
    assert.equal(new Set(words.map((word) => stringHash(word, 10007, "weights27", 3).value)).size, 3)
  })
})
