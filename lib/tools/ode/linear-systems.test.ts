import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { det, direct, fundamental, inv, lagrange, parseMatrixFn, parseVectorFn, traceIntegral } from "./linear-systems.ts"

const mat = (t: string) => {
  const r = parseMatrixFn(t)
  assert.ok(r.ok, r.ok ? "" : r.error)
  return r.value
}
const vec = (t: string, n: number) => {
  const r = parseVectorFn(t, n)
  assert.ok(r.ok)
  return r.value
}

suite("sistemas lineales", () => {
  test("rotación: Φ(t) = [[cos, sin], [−sin, cos]] y det = 1", () => {
    const A = mat("0 ; 1\n-1 ; 0")
    const run = fundamental(A, 0, 2)
    const last = run.phi[run.phi.length - 1]
    assert.ok(Math.abs(last[0][0] - Math.cos(2)) < 1e-9 && Math.abs(last[0][1] - Math.sin(2)) < 1e-9)
    assert.ok(Math.abs(det(last) - 1) < 1e-9)
  })
  test("A(t) = diag(t, 1): Φ = diag(e^(t²/2), e^t) y Liouville", () => {
    const A = mat("t ; 0\n0 ; 1")
    const run = fundamental(A, 0, 1.5)
    const last = run.phi[run.phi.length - 1]
    assert.ok(Math.abs(last[0][0] - Math.exp(1.125)) < 1e-6)
    assert.ok(Math.abs(last[1][1] - Math.exp(1.5)) < 1e-6)
    const li = traceIntegral(A, run)
    assert.ok(Math.abs(det(last) - Math.exp(li[li.length - 1])) < 1e-5)
  })
  test("Liouville con una matriz 3×3 que depende de t", () => {
    const A = mat("0 ; 1 ; 0\n-t ; 0 ; 1\n0.5 ; sin(t) ; -1")
    const run = fundamental(A, 0.5, 2, 1000)
    const li = traceIntegral(A, run)
    for (const k of [100, 500, 1000]) assert.ok(Math.abs(det(run.phi[k]) / Math.exp(li[k]) - 1) < 1e-5)
  })
  test("Lagrange coincide con la integración directa", () => {
    const A = mat("0 ; 1\n-1 ; -0.2")
    const b = vec("cos(2t) ; 0", 2)
    const run = fundamental(A, 0, 4, 1200)
    const a = lagrange(run, b, [1, 0])
    const d = direct(A, b, [1, 0], run)
    for (const k of [300, 900, 1200]) for (let i = 0; i < 2; i++) assert.ok(Math.abs(a[k][i] - d[k][i]) < 1e-5, `k=${k}`)
  })
  test("inversa y errores de lectura", () => {
    const m = [[2, 1], [1, 1]]
    const p = inv(m)
    assert.ok(Math.abs(p[0][0] - 1) < 1e-12 && Math.abs(p[0][1] + 1) < 1e-12)
    assert.ok(!parseMatrixFn("1 ; 2 ; 3\n4 ; 5").ok)
    assert.ok(!parseVectorFn("1", 2).ok)
  })
})
