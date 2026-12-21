// Cotas de error de los métodos iterativos (tema 7 de ANM).
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { parseFraction, toNumber } from "../algebra/fraction.ts"
import { parseMatrix } from "../algebra/matrix.ts"
import { actualIterations, boundsTable, iterationsForTolerance, matrixNormOf, powerNorms } from "./iterative-bounds.ts"
import { exactSolution, iterate, iterationMatrix, spectralRadius } from "./iterative.ts"
import { toReal } from "./vector-norms.ts"
import type { NormKind } from "./conditioning.ts"

const system = (text: string) => {
  const parsed = parseMatrix(text)
  if (!parsed.ok) throw new Error(parsed.error)
  return { a: parsed.value.map((row) => row.slice(0, -1)), b: parsed.value.map((row) => row[row.length - 1]) }
}

suite("cotas de error de Jacobi, Gauss-Seidel y SOR", () => {
  const { a, b } = system("4 -1 0 3\n-1 4 -1 2\n0 -1 4 3")
  const exact = exactSolution(a, b)!
  const numbers = toReal(a)
  const rhs = b.map(toNumber)

  for (const method of ["jacobi", "gauss-seidel"] as const) {
    test(`${method}: la a priori y la a posteriori acotan el error real`, () => {
      const iteration = iterationMatrix(a, b, method, parseFraction("1")!)
      const bReal = toReal(iteration.matrix)
      const { rows } = iterate(numbers, rhs, [0, 0, 0], method, 1, 1e-300, 25)
      const xs = rows.map((row) => row.x)
      for (const kind of ["1", "2", "inf"] as NormKind[]) {
        const table = boundsTable(bReal, xs, exact, kind)
        if (!table.applicable) continue
        for (const row of table.rows) {
          assert.ok(row.error! <= row.aPriori! * (1 + 1e-9) + 1e-15, `${method} ${kind} k=${row.k} a priori`)
          assert.ok(row.error! <= row.aPosteriori! * (1 + 1e-9) + 1e-15, `${method} ${kind} k=${row.k} a posteriori`)
        }
      }
    })
  }

  test("el k mínimo garantiza la tolerancia y k − 1 no la garantiza", () => {
    const iteration = iterationMatrix(a, b, "jacobi", parseFraction("1")!)
    const bReal = toReal(iteration.matrix)
    const { rows } = iterate(numbers, rhs, [0, 0, 0], "jacobi", 1, 1e-300, 80)
    const xs = rows.map((row) => row.x)
    const table = boundsTable(bReal, xs, exact, "inf")
    assert.ok(table.applicable)
    for (const epsilon of [1e-2, 1e-4, 1e-8, 1e-12]) {
      const k = iterationsForTolerance(table.normB, table.firstStep, epsilon)!
      assert.ok((table.normB ** k / (1 - table.normB)) * table.firstStep < epsilon)
      if (k > 1) assert.ok((table.normB ** (k - 1) / (1 - table.normB)) * table.firstStep >= epsilon)
      // Las iteraciones que hacen falta de verdad no pueden ser más que las que garantiza la cota.
      const real = actualIterations(xs, exact, "inf", epsilon)!
      assert.ok(real <= k, `ε=${epsilon}: real ${real} > cota ${k}`)
    }
  })

  test("‖B‖ ≥ 1 con ρ(B) < 1: sin cota, pero ‖Bᵐ‖ acaba bajando de 1", () => {
    // B = (0 1; 0 0,5)·... : ρ = 0,5 pero ‖B‖₁ = ‖B‖∞ > 1.
    const bReal = [[0.5, 10], [0, 0.5]]
    const table = boundsTable(bReal, [[0, 0], [1, 1], [2, 2]], null, "inf")
    assert.ok(!table.applicable)
    assert.ok(table.rows.every((row) => row.aPriori === null && row.aPosteriori === null))
    assert.equal(iterationsForTolerance(table.normB, table.firstStep, 1e-3), null)
    const powers = powerNorms(bReal, 12)
    assert.ok(powers[0].infinity > 1)
    assert.ok(powers[powers.length - 1].infinity < 1)
    const triangular = parseMatrix("0,5 10\n0 0,5")
    assert.ok(triangular.ok && Math.abs(spectralRadius(triangular.value) - 0.5) < 1e-7)
  })

  test("normas de B coinciden con las de la librería", () => {
    const m = [[0.1, 0.2], [0.3, 0.1]]
    assert.ok(Math.abs(matrixNormOf(m, "1") - 0.4) < 1e-12)
    assert.ok(Math.abs(matrixNormOf(m, "inf") - 0.4) < 1e-12)
  })
})
