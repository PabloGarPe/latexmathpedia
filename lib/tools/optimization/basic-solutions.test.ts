import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { equals, fraction, mul, sub } from "../algebra/fraction.ts"
import { basicSolutions, optimalBasis, sensitivity, standardForm } from "./basic-solutions.ts"
import { parseProgram, type LinearProgram } from "./lp.ts"
import { solveSimplex } from "./simplex.ts"

const prog = (sense: "max" | "min", fo: string, rs: string): LinearProgram => {
  const r = parseProgram(sense, fo, rs)
  assert.ok(r.ok, r.ok ? "" : r.error)
  return r.value
}
const options = { method: "two-phase", rule: "bland" } as const

suite("soluciones básicas", () => {
  const p = prog("max", "3x1 + 5x2", "x1 <= 4\n2x2 <= 12\n3x1 + 2x2 <= 18")
  test("cuenta de bases y puntos extremos del ejemplo de Hillier", () => {
    const sf = standardForm(p)
    const r = basicSolutions(sf)
    assert.ok("solutions" in r)
    assert.equal(r.solutions.length, 8) // C(5,3) = 10 menos las 2 bases singulares (rectas paralelas)
    assert.equal(r.solutions.filter((s) => s.feasible).length, 5)
    const best = optimalBasis(sf, r.solutions)!
    assert.deepEqual(best.best.point.map((v) => Number(v.n) / Number(v.d)), [2, 6])
    assert.equal(Number(best.best.objective.n), 36)
  })
  test("sensibilidad del ejemplo: precios sombra 0, 3/2, 1", () => {
    const sf = standardForm(p)
    const r = basicSolutions(sf)
    assert.ok("solutions" in r)
    const { basis } = optimalBasis(sf, r.solutions)!
    const s = sensitivity(sf, basis)!
    assert.deepEqual(s.shadow.map((v) => `${v.n}/${v.d}`), ["0/1", "3/2", "1/1"])
    // b2 puede ir de 6 a 18; b3 de 12 a 24; c1 de 0 a 7,5 y c2 de 2 a ∞
    assert.deepEqual(s.rhsRanges[1].lo && [Number(s.rhsRanges[1].lo.n), Number(s.rhsRanges[1].hi!.n)], [6, 18])
    assert.deepEqual([Number(s.rhsRanges[2].lo!.n), Number(s.rhsRanges[2].hi!.n)], [12, 24])
    assert.equal(Number(s.costRanges[0].lo!.n), 0)
    assert.equal(`${s.costRanges[0].hi!.n}/${s.costRanges[0].hi!.d}`, "15/2")
    assert.equal(Number(s.costRanges[1].lo!.n), 2)
    assert.equal(s.costRanges[1].hi, null)
  })
  test("el óptimo enumerado coincide con el símplex en programas aleatorios", () => {
    let seed = 5
    const rnd = (k: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % k
    let checked = 0
    for (let t = 0; t < 60; t++) {
      const n = 2 + rnd(2)
      const m = 2 + rnd(3)
      const fo = Array.from({ length: n }, (_, j) => `${1 + rnd(9)}x${j + 1}`).join(" + ")
      const rs = Array.from({ length: m }, () => `${Array.from({ length: n }, (_, j) => `${rnd(6)}x${j + 1}`).join(" + ")} <= ${5 + rnd(30)}`).join("\n")
      const sense = rnd(2) ? "max" : "min"
      const q = prog(sense, fo, rs)
      const simplex = solveSimplex(q, options)
      const sf = standardForm(q)
      const r = basicSolutions(sf)
      if (!("solutions" in r) || simplex.status !== "optimal") continue
      const best = optimalBasis(sf, r.solutions)
      if (!best) continue
      checked++
      assert.ok(equals(best.best.objective, simplex.objective!))
      const s = sensitivity(sf, best.basis)!
      // Strong duality: y·b = objective.
      const yb = s.shadow.reduce((acc, y, i) => acc + Number(y.n) / Number(y.d) * Number(sf.b[i].n) / Number(sf.b[i].d), 0)
      assert.ok(Math.abs(yb - Number(s.objective.n) / Number(s.objective.d)) < 1e-9)
      // Dentro del rango de b_i el óptimo cambia linealmente con el precio sombra.
      for (let i = 0; i < m; i++) {
        const { lo, hi } = s.rhsRanges[i]
        const target = hi ? sub(hi, fraction(0)) : fraction(Number(sf.b[i].n) + 3)
        const inside = lo ? fraction((Number(lo.n) / Number(lo.d) + Number(target.n) / Number(target.d)) * 1000, 2000) : target
        const changed = { ...q, constraints: q.constraints.map((k, idx) => (idx === i ? { ...k, b: inside } : k)) }
        const again = solveSimplex(changed, options)
        if (again.status !== "optimal") continue
        const expected = Number(s.objective.n) / Number(s.objective.d) + (Number(s.shadow[i].n) / Number(s.shadow[i].d)) * (Number(inside.n) / Number(inside.d) - Number(sf.b[i].n) / Number(sf.b[i].d))
        assert.ok(Math.abs(Number(again.objective!.n) / Number(again.objective!.d) - expected) < 1e-6, `restricción ${i + 1}`)
      }
      void mul
    }
    assert.ok(checked >= 10, `comprobados ${checked}`)
  })
})
