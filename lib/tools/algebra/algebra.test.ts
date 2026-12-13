// Fracciones, Gauss-Jordan y autovalores. Valores de referencia calculados a mano y con NumPy.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { characteristicPolynomial, eigen, polynomialTex } from "./eigen.ts"
import { fraction, fractionTex, fractionText, parseFraction } from "./fraction.ts"
import { determinant, inverse, isSymmetric, multiply, nullspace, parseMatrix, rank, solveSystem, type Matrix } from "./matrix.ts"

const matrix = (text: string): Matrix => {
  const parsed = parseMatrix(text)
  assert.ok(parsed.ok, text)
  return parsed.value
}
const texts = (m: Matrix) => m.map((row) => row.map(fractionText).join(" "))

suite("fracciones", () => {
  test("lectura exacta", () => {
    for (const [input, expected] of [["3", "3"], ["-2,5", "-5/2"], ["0.1", "1/10"], ["1/3", "1/3"], ["2/-4", "-1/2"], ["1,5/3", "1/2"], ["2e-3", "1/500"], ["−7", "-7"]]) {
      assert.equal(fractionText(parseFraction(input)!), expected, input)
    }
  })
  test("lo que no es un número", () => {
    for (const input of ["", "a", "1/0", "1/2/3", "1,2,3", ".", "1e999", "Infinity"]) assert.equal(parseFraction(input), null, input)
  })
  test("tex", () => {
    assert.equal(fractionTex(fraction(-2, 6)), "-\\frac{1}{3}")
    assert.equal(fractionTex(fraction(4, 2)), "2")
  })
})

suite("Gauss-Jordan", () => {
  const a = matrix("2 1 1\n4 -6 0\n-2 7 2")
  test("determinante", () => {
    assert.equal(fractionText(determinant(a).value), "-16")
    assert.equal(fractionText(determinant(matrix("1 2\n2 4")).value), "0")
    assert.equal(fractionText(determinant(matrix("0 1\n1 0")).value), "-1")
    assert.equal(fractionText(determinant(matrix("1/2 1/3\n1/4 1/5")).value), "1/60")
  })
  test("inversa", () => {
    const result = inverse(a).inverse!
    assert.deepEqual(texts(result), ["3/4 -5/16 -3/8", "1/2 -3/8 -1/4", "-1 1 1"])
    assert.deepEqual(texts(multiply(a, result)), ["1 0 0", "0 1 0", "0 0 1"])
    assert.equal(inverse(matrix("1 2\n2 4")).inverse, null)
  })
  test("rango y núcleo", () => {
    const m = matrix("1 2 3\n4 5 6\n7 8 9")
    assert.equal(rank(m), 2)
    assert.deepEqual(texts(nullspace(m)), ["1 -2 1"])
    assert.ok(isSymmetric(matrix("1 2\n2 1")))
  })
  test("Rouché-Frobenius", () => {
    const determined = solveSystem(matrix("2 1 -1 8\n-3 -1 2 -11\n-2 1 2 -3"))
    assert.equal(determined.kind, "SCD")
    assert.equal(determined.particular!.map(fractionText).join(" "), "2 3 -1")
    const free = solveSystem(matrix("1 1 1 2\n2 2 2 4"))
    assert.equal(free.kind, "SCI")
    assert.deepEqual([free.rankA, free.rankAb, free.free], [1, 1, [1, 2]])
    assert.deepEqual(texts(free.basis), ["-1 1 0", "-1 0 1"])
    const none = solveSystem(matrix("1 1 | 1\n1 1 | 2"))
    assert.equal(none.kind, "SI")
    assert.deepEqual([none.rankA, none.rankAb], [1, 2])
  })
  test("matriz mal escrita", () => {
    assert.equal(parseMatrix("1 2\n3").ok, false)
    assert.equal(parseMatrix("").ok, false)
    assert.equal(parseMatrix("1 x").ok, false)
  })
})

suite("autovalores", () => {
  const values = (text: string) => eigen(matrix(text)).eigenvalues
  test("polinomio característico", () => {
    assert.equal(polynomialTex(characteristicPolynomial(matrix("2 1\n1 2"))), "\\lambda^{2}-4\\lambda+3")
  })
  test("racionales y distintos", () => {
    const result = eigen(matrix("1 1 0\n1 0 1\n0 1 1"))
    assert.deepEqual(result.eigenvalues.map((value) => value.tex), ["2", "1", "-1"])
    assert.ok(result.diagonalizableOverReals && result.symmetric && result.allExact)
  })
  test("repetido que diagonaliza y que no", () => {
    const ok = eigen(matrix("4 0 0\n0 4 0\n0 0 1"))
    assert.deepEqual(ok.eigenvalues.map((v) => [v.tex, v.algebraic, v.geometric]), [["4", 2, 2], ["1", 1, 1]])
    assert.ok(ok.diagonalizable)
    const jordan = eigen(matrix("5 1\n0 5"))
    assert.deepEqual([jordan.eigenvalues[0].algebraic, jordan.eigenvalues[0].geometric], [2, 1])
    assert.ok(!jordan.diagonalizable)
  })
  test("irracionales y complejos en forma exacta", () => {
    assert.deepEqual(values("1 1\n1 0").map((v) => v.tex), ["\\frac{1}{2}+\\frac{1}{2}\\sqrt{5}", "\\frac{1}{2}-\\frac{1}{2}\\sqrt{5}"])
    const rotation = eigen(matrix("0 -1\n1 0"))
    assert.deepEqual(rotation.eigenvalues.map((v) => v.tex), ["i", "-i"])
    assert.ok(rotation.diagonalizable && !rotation.diagonalizableOverReals)
    assert.deepEqual(values("0 2\n1 0").map((v) => v.tex), ["\\sqrt{2}", "-\\sqrt{2}"])
  })
  test("cúbica sin raíces racionales", () => {
    const result = values("0 0 1\n1 0 1\n0 1 0")
    assert.ok(Math.abs(result[0].approx.re - 1.324717957244746) < 1e-9)
    assert.ok(Math.abs(Math.abs(result[1].approx.im) - 0.562279512062301) < 1e-9)
  })
  test("irracionales repetidos", () => {
    // Dos bloques iguales: ±√2 con multiplicidad 2; acoplados, deja de diagonalizar.
    const blocks = eigen(matrix("0 2 0 0\n1 0 0 0\n0 0 0 2\n0 0 1 0"))
    assert.deepEqual(blocks.eigenvalues.map((v) => [v.algebraic, v.geometric]), [[2, 2], [2, 2]])
    assert.ok(blocks.diagonalizable)
    const coupled = eigen(matrix("0 2 1 0\n1 0 0 1\n0 0 0 2\n0 0 1 0"))
    assert.deepEqual(coupled.eigenvalues.map((v) => [v.algebraic, v.geometric]), [[2, 1], [2, 1]])
    assert.ok(!coupled.diagonalizable)
  })
  test("los autovectores cumplen A·v = λ·v", () => {
    const text = "2 1 0\n1 3 1\n0 1 4"
    const a = matrix(text).map((row) => row.map((v) => Number(v.n) / Number(v.d)))
    for (const { approx, vectors } of values(text)) {
      for (const vector of vectors) {
        a.forEach((row, i) => {
          const product = row.reduce((sum, value, j) => sum + value * vector[j].re, 0)
          assert.ok(Math.abs(product - approx.re * vector[i].re) < 1e-8)
        })
      }
    }
  })
})
