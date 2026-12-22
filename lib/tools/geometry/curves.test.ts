import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { arcLength, diagnose, frenetAt, parameterAtLength, parseCurve, type Curve, type Frenet } from "./curves.ts"

const curve = (...texts: string[]): Curve => {
  const result = parseCurve(texts)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}
const frame = (c: Curve, t: number): Frenet => {
  const result = frenetAt(c, t)
  assert.ok(!("singular" in result))
  return result as Frenet
}
const near = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`)

suite("curvas parametrizadas", () => {
  test("círculo de radio 3: curvatura 1/3, longitud 6π y centro en el origen", () => {
    const c = curve("3cos(t)", "3sin(t)")
    for (const t of [0, 1, 2.5]) {
      const f = frame(c, t)
      near(f.curvature, 1 / 3)
      near(f.speed, 3)
      near(f.center![0], 0, 1e-9)
      near(f.center![1], 0, 1e-9)
    }
    near(arcLength(c, 0, 2 * Math.PI).value, 6 * Math.PI, 1e-8)
  })

  test("el sentido del giro da el signo de la curvatura en el plano", () => {
    near(frame(curve("cos(t)", "-sin(t)"), 0.5).curvature, -1)
  })

  test("hélice (a cos t, a sen t, b t): κ = a/(a²+b²), τ = b/(a²+b²)", () => {
    const a = 2
    const b = 3
    const c = curve("2cos(t)", "2sin(t)", "3t")
    for (const t of [0, 0.7, 4]) {
      const f = frame(c, t)
      near(f.curvature, a / (a * a + b * b))
      near(f.torsion!, b / (a * a + b * b))
      near(f.speed, Math.sqrt(a * a + b * b))
    }
    near(arcLength(c, 0, 2).value, 2 * Math.sqrt(13), 1e-8)
  })

  test("el triedo es ortonormal y cumple las fórmulas de Frenet en una curva cualquiera", () => {
    const c = curve("t", "t^2", "t^3")
    const f = frame(c, 0.8)
    const dot = (u: number[], v: number[]) => u.reduce((s, x, i) => s + x * v[i], 0)
    near(dot(f.tangent, f.tangent), 1)
    near(dot(f.normal!, f.normal!), 1)
    near(dot(f.binormal!, f.binormal!), 1)
    near(dot(f.tangent, f.normal!), 0)
    near(dot(f.tangent, f.binormal!), 0)
    near(dot(f.normal!, f.binormal!), 0)
    // T' = κ s N (derivada numérica del vector tangente)
    const h = 1e-6
    const before = frame(c, 0.8 - h).tangent
    const after = frame(c, 0.8 + h).tangent
    const dT = after.map((x, i) => (x - before[i]) / (2 * h))
    dT.forEach((x, i) => near(x, f.curvature * f.speed * f.normal![i], 1e-6))
    // N' = −κ s T + τ s B
    const nb = frame(c, 0.8 - h).normal!
    const na = frame(c, 0.8 + h).normal!
    const dN = na.map((x, i) => (x - nb[i]) / (2 * h))
    dN.forEach((x, i) => near(x, f.speed * (-f.curvature * f.tangent[i] + f.torsion! * f.binormal![i]), 1e-5))
  })

  test("parábola y = x²: κ(0) = 2; recta: curvatura 0 y sin normal en ℝ³", () => {
    near(frame(curve("t", "t^2"), 0).curvature, 2)
    const line = frame(curve("1+t", "2t", "3-t"), 1)
    assert.equal(line.curvature, 0)
    assert.equal(line.normal, null)
  })

  test("puntos singulares y diagnóstico", () => {
    const cusp = curve("t^2", "t^3")
    assert.ok("singular" in frenetAt(cusp, 0))
    const d = diagnose(cusp, -1, 1)
    assert.ok(d.singular.length >= 1)
    assert.equal(diagnose(curve("cos(t)", "sin(t)"), 0, 6).constantCurvature, true)
    const helix = diagnose(curve("cos(t)", "sin(t)", "t"), 0, 6)
    assert.equal(helix.constantCurvature, true)
    assert.equal(helix.constantTorsion, true)
    assert.equal(helix.planar, false)
    assert.equal(diagnose(curve("cos(t)", "sin(t)", "2"), 0, 6).planar, true)
  })

  test("parámetro natural: t para una longitud dada", () => {
    const c = curve("2cos(t)", "2sin(t)")
    near(parameterAtLength(c, 0, Math.PI, 10)!, Math.PI / 2, 1e-7)
    assert.equal(parameterAtLength(c, 0, 100, 10), null)
  })

  test("errores de lectura", () => {
    assert.ok(!parseCurve(["t", ""]).ok)
    assert.ok(!parseCurve(["t", "t +"]).ok)
  })
})
