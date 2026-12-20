import { test } from "node:test"
import assert from "node:assert/strict"
import { amdahl, arithmeticMean, averageAccess, averageAccessParallel, geometricMean, harmonicMean, idealPipeline, ironLaw, weightedCpi } from "./ac-performance.ts"

const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`)

test("ley de hierro: 2 GHz, CPI 2 y 10⁹ instrucciones", () => {
  const r = ironLaw(1e9, 2, 2e9)
  close(r.time, 1)
  close(r.mips, 1000)
})

test("CPI medio ponderado", () => {
  close(weightedCpi([{ name: "a", fraction: 0.5, cpi: 1 }, { name: "b", fraction: 0.3, cpi: 2 }, { name: "c", fraction: 0.2, cpi: 5 }]), 2.1)
})

test("Amdahl: una y varias mejoras", () => {
  const one = amdahl([{ name: "x", fraction: 0.5, speedup: 2 }])
  assert.ok(!("error" in one))
  close(one.speedup, 4 / 3)
  close(one.limit, 2)
  const two = amdahl([{ name: "x", fraction: 0.4, speedup: 4 }, { name: "y", fraction: 0.3, speedup: 3 }])
  assert.ok(!("error" in two))
  close(two.speedup, 1 / (0.3 + 0.1 + 0.1))
  assert.ok("error" in amdahl([{ name: "x", fraction: 0.7, speedup: 2 }, { name: "y", fraction: 0.5, speedup: 2 }]))
})

test("medias: aritmética, geométrica y armónica (ej. 8 de los apuntes: 1,355 y 1,240 → 1,296)", () => {
  close(arithmeticMean([1, 2, 4]), 7 / 3)
  close(geometricMean([1, 2, 4]), 2)
  close(harmonicMean([1, 2, 4]), 12 / 7)
  close(geometricMean([1.355, 1.24]), 1.2962, 1e-3)
})

test("segmentación ideal y tiempo medio de acceso", () => {
  const p = idealPipeline(5, 100, 1, 5)
  assert.equal(p.cycles, 104)
  close(p.speedup, 500 / 104)
  close(averageAccessParallel([{ name: "L1", hit: 0.9, time: 1 }, { name: "MP", hit: 1, time: 10 }]), 1.9)
  close(averageAccess([{ name: "L1", hit: 0.9, time: 1 }, { name: "MP", hit: 1, time: 10 }]), 2)
})
