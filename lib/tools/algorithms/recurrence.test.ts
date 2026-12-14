// Teorema maestro: casos de libro y comprobación independiente, evaluando T(n) por su definición recursiva
// para n = b^m grandes y viendo que T(n)/g(n) se estabiliza con el g que da el teorema.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { exactExponent, masterTheorem, nonRecursiveCost, recursionTree, solveT, type Recurrence } from "./recurrence.ts"

const rec = (a: number, b: number, k: number, p = 0): Recurrence => ({ a, b, k, p })

suite("teorema maestro: casos de libro", () => {
  const cases: [string, Recurrence, 1 | 2 | 3, string][] = [
    ["búsqueda binaria", rec(1, 2, 0), 2, "\\Theta\\left(\\log n\\right)"],
    ["mergesort", rec(2, 2, 1), 2, "\\Theta\\left(n\\,\\log n\\right)"],
    ["recorrido de un árbol binario", rec(2, 2, 0), 1, "\\Theta\\left(n\\right)"],
    ["Karatsuba", rec(3, 2, 1), 1, "\\Theta\\left(n^{\\log_{2} 3}\\right)"],
    ["Strassen", rec(7, 2, 2), 1, "\\Theta\\left(n^{\\log_{2} 7}\\right)"],
    ["caso 3 lineal", rec(1, 2, 1), 3, "\\Theta\\left(n\\right)"],
    ["caso 3 cuadrático", rec(2, 2, 2), 3, "\\Theta\\left(n^{2}\\right)"],
    ["caso 2 con log", rec(4, 2, 2, 1), 2, "\\Theta\\left(n^{2}\\,\\log^{2} n\\right)"],
    ["exponente fraccionario exacto", rec(8, 4, 1.5), 2, "\\Theta\\left(n^{\\frac{3}{2}}\\,\\log n\\right)"],
    ["caso 1 con exponente entero", rec(4, 2, 1), 1, "\\Theta\\left(n^{2}\\right)"],
    ["caso 3 con log", rec(2, 4, 1, 2), 3, "\\Theta\\left(n\\,\\log^{2} n\\right)"],
  ]
  for (const [name, r, kind, tex] of cases) {
    test(name, () => {
      const result = masterTheorem(r)
      assert.equal(result.case, kind)
      assert.equal(result.tex, tex)
    })
  }
  test("exponentes exactos", () => {
    assert.deepEqual(exactExponent(8, 4), { num: 3, den: 2 })
    assert.deepEqual(exactExponent(4, 2), { num: 2, den: 1 })
    assert.equal(exactExponent(3, 2), null)
    assert.deepEqual(exactExponent(1, 2), { num: 0, den: 1 })
  })
})

suite("árbol de recursión", () => {
  test("mergesort con n = 8: niveles 8, 8, 8 y hojas 8, total 32", () => {
    const tree = recursionTree(rec(2, 2, 1), 8)
    assert.equal(tree.depth, 3)
    assert.deepEqual(tree.levels.map((level) => level.nodes), [1, 2, 4])
    assert.deepEqual(tree.levels.map((level) => level.size), [8, 4, 2])
    assert.deepEqual(tree.levels.map((level) => level.levelCost), [8, 8, 8])
    assert.deepEqual(tree.leaves, { nodes: 8, cost: 8 })
    assert.equal(tree.total, 32)
  })
  test("la suma de niveles es T(n) por definición recursiva", () => {
    const direct = (r: Recurrence, n: number): number => (n <= 1 ? 1 : r.a * direct(r, n / r.b) + nonRecursiveCost(r, n))
    for (const r of [rec(2, 2, 1), rec(3, 2, 1), rec(1, 2, 0), rec(4, 2, 2, 1), rec(2, 4, 1, 2), rec(7, 2, 2)]) {
      for (const m of [1, 3, 6, 9]) {
        const n = r.b ** m
        assert.ok(Math.abs(recursionTree(r, n).total - direct(r, n)) <= 1e-9 * direct(r, n), `${JSON.stringify(r)} n=${n}`)
        assert.ok(Math.abs(solveT(r, n) - direct(r, n)) <= 1e-9 * direct(r, n))
      }
    }
  })
  test("T(n) = 2T(n/2) + n con T(1) = 1 vale n·log₂n + n", () => {
    for (const m of [1, 4, 10]) assert.equal(solveT(rec(2, 2, 1), 2 ** m), m * 2 ** m + 2 ** m)
  })
})

suite("teorema maestro frente a la recurrencia evaluada", () => {
  test("T(n)/g(n) se estabiliza para n = b^m, de m = 15 a m = 60", () => {
    const grid: Recurrence[] = []
    for (const a of [1, 2, 3, 4, 7]) for (const b of [2, 3]) for (const k of [0, 1, 2]) for (const p of [0, 1]) grid.push(rec(a, b, k, p))
    for (const r of grid) {
      const result = masterTheorem(r)
      const ratio = (m: number) => {
        const n = r.b ** m
        return solveT(r, n) / (n ** result.exponent * Math.log2(n) ** result.logPower)
      }
      const growth = ratio(60 / Math.log2(r.b) > 40 ? 40 : 60) / ratio(15)
      assert.ok(growth > 0.4 && growth < 2.5, `${JSON.stringify(r)} caso ${result.case}: ${growth}`)
    }
  })
})
