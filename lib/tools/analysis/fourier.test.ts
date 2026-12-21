import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { atPoint, dirichletKernel, evaluateExact, exactSeries, exactTex, fejerKernel, fourierSeries, GIBBS, gibbs, parseval, partialSum, type Fourier } from "./fourier.ts"
import { parsePieces, piecewise } from "./piecewise.ts"
import { piToNumber, piTex } from "./pi-number.ts"

const near = (actual: number, expected: number, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`)
const read = (text: string) => {
  const pieces = parsePieces(text)
  assert.ok(pieces.ok, pieces.ok ? "" : pieces.error)
  return pieces.value
}
const series = (text: string): Fourier => {
  const result = fourierSeries(read(text))
  assert.ok(!("error" in result))
  return result as Fourier
}

const STEP = "de 0 a pi: 0\nde pi a 2*pi: 1"

suite("funciones a trozos", () => {
  test("lee tramos, con huecos que valen 0", () => {
    const f = piecewise(read("de 0 a 1: x\n2 a 3: 5"))
    assert.deepEqual([f(-1), f(0.5), f(1), f(1.5), f(2), f(3), f(4)], [0, 0.5, 0, 0, 5, 5, 0])
  })
  test("extremos que dependen de n", () => {
    const pieces = parsePieces("de 1/n a 2/n: n", "n", [1, 10])
    assert.ok(pieces.ok)
    assert.equal(piecewise(pieces.value, 10)(0.15), 10)
    assert.equal(piecewise(pieces.value, 10)(0.25), 0)
  })
  test("errores con sentido", () => {
    for (const [text, part] of [["", "al menos"], ["x", "No entiendo"], ["de 1 a 0: x", "menor"], ["de 0 a 2: x\nde 1 a 3: x", "antes"], ["de 0 a 1: y", ""]]) {
      const result = parsePieces(text)
      assert.ok(!result.ok && result.error.includes(part), text)
    }
  })
})

suite("series de Fourier", () => {
  // Coeficientes de los ejemplos y ejercicios del tema 7.
  const known: [string, string, number, (n: number) => number, (n: number) => number][] = [
    ["escalón", STEP, 1, () => 0, (n) => (n % 2 ? -2 / (n * Math.PI) : 0)],
    ["x en [0, 2π)", "de 0 a 2*pi: x", 2 * Math.PI, () => 0, (n) => -2 / n],
    ["x²/2 − πx", "de 0 a 2*pi: x^2/2 - pi*x", (-2 * Math.PI ** 2) / 3, (n) => 2 / n ** 2, () => 0],
    ["x en (−π, π)", "de -pi a pi: x", 0, () => 0, (n) => (2 / n) * (-1) ** (n + 1)],
    ["|x|", "de -pi a 0: -x\nde 0 a pi: x", Math.PI, (n) => (n % 2 ? -4 / (Math.PI * n * n) : 0), () => 0],
    ["±π/4", "de -pi a 0: -pi/4\nde 0 a pi: pi/4", 0, () => 0, (n) => (n % 2 ? 1 / n : 0)],
  ]
  for (const [name, text, a0, a, b] of known) {
    test(`${name}: coeficientes numéricos y exactos`, () => {
      const numeric = series(text)
      const exact = exactSeries(read(text))!
      near(numeric.a[0], a0)
      near(piToNumber(exact.a0), a0, 1e-12)
      for (const n of [1, 2, 3, 4, 7, 50, 100]) {
        near(numeric.a[n], a(n))
        near(numeric.b[n], b(n))
        near(evaluateExact(exact.a, n), a(n), 1e-12)
        near(evaluateExact(exact.b, n), b(n), 1e-12)
      }
      near(piToNumber(exact.norm2), numeric.norm2, 1e-8)
    })
  }

  test("la exacta coincide con la numérica en periodos y cortes cualesquiera", () => {
    for (const text of ["de 0 a 1: x^3 - x\nde 1 a 2: 2", "de 0 a pi/2: x\nde pi a 2*pi: x^2", "de -1 a 1/3: x^4\nde 1/3 a 2: 1 - x/pi", "de 0 a 0,5: 1\nde 1 a 1,5: -1"]) {
      const numeric = series(text)
      const exact = exactSeries(read(text))!
      assert.ok(exact, text)
      near(piToNumber(exact.a0), numeric.a[0], 1e-9)
      for (const n of [1, 2, 3, 5, 8, 33]) {
        near(evaluateExact(exact.a, n), numeric.a[n], 1e-8)
        near(evaluateExact(exact.b, n), numeric.b[n], 1e-8)
      }
    }
  })

  test("sin fórmula exacta si no es polinómica o el corte no es racional", () => {
    assert.equal(exactSeries(read("de 0 a 2*pi: sin(x)")), null)
    assert.equal(exactSeries(read("de 0 a 1: 1\nde 1 a pi: 0")), null)
  })

  test("LaTeX como en los apuntes", () => {
    const step = exactSeries(read(STEP))!
    assert.equal(exactTex(step.a), "0")
    assert.equal(exactTex(step.b), "\\begin{cases}-\\frac{2}{\\pi\\,n} & n\\text{ impar}\\\\[1ex] 0 & n\\text{ par}\\end{cases}")
    assert.equal(exactTex(exactSeries(read("de 0 a 2*pi: x"))!.b), "-\\frac{2}{n}")
    assert.equal(piTex(exactSeries(read("de 0 a 2*pi: x^2/2 - pi*x"))!.a0), "-\\frac{2\\pi^{2}}{3}")
  })

  test("S_N y σ_N son la convolución con los núcleos", () => {
    const s = series(STEP)
    const x = 2.5
    const convolution = (kernel: (n: number, t: number) => number, n: number) => {
      let sum = 0
      const count = 40000
      for (let i = 0; i < count; i++) {
        const t = -Math.PI + (2 * Math.PI * (i + 0.5)) / count
        sum += s.f(x + t) * kernel(n, t)
      }
      return (sum * 2) / count
    }
    near(partialSum(s, 7, x), convolution(dirichletKernel, 7), 1e-3)
    near(partialSum(s, 7, x, true), convolution(fejerKernel, 7), 1e-3)
    const mean = Array.from({ length: 8 }, (_, k) => partialSum(s, k, x)).reduce((a, b) => a + b, 0) / 8
    near(partialSum(s, 7, x, true), mean, 1e-12)
    for (const t of [0, 0.3, 2, 2 * Math.PI]) {
      near(dirichletKernel(5, t), 0.5 + [1, 2, 3, 4, 5].reduce((sum, k) => sum + Math.cos(k * t), 0), 1e-6)
      assert.ok(fejerKernel(5, t) >= 0)
    }
  })

  test("Parseval: el resto es ‖f − S_N‖²", () => {
    const s = series("de 0 a 2*pi: x")
    const { captured, rest } = parseval(s, 6)
    let direct = 0
    for (let i = 0; i < 20000; i++) {
      const x = (2 * Math.PI * (i + 0.5)) / 20000
      direct += (s.f(x) - partialSum(s, 6, x)) ** 2 * ((2 * Math.PI) / 20000)
    }
    near(rest, direct, 1e-5)
    near(captured + rest, s.norm2, 1e-9)
  })

  test("en un salto, el valor medio, y Gibbs se pasa un 8,95 % del salto", () => {
    const s = series(STEP)
    const point = atPoint(s, Math.PI)
    assert.deepEqual([point.left, point.right, point.mean], [0, 1, 0.5])
    near(partialSum(s, 99, Math.PI), 0.5, 1e-10)
    const report = gibbs(s, 100)!
    near(report.overshoot, GIBBS, 2e-3)
    assert.ok(report.fejer <= 1e-9)
    assert.equal(gibbs(series("de 0 a 2*pi: x^2/2 - pi*x"), 20), null)
  })

  test("singularidad integrable y función fuera de L₁", () => {
    // ∫₀^{2π} x^(−1/2) dx = 2√(2π)
    near(series("de 0 a 2*pi: 1/sqrt(x)").a[0], (2 * Math.sqrt(2 * Math.PI)) / Math.PI, 1e-3)
    assert.ok("error" in fourierSeries(read("de 0 a 2*pi: 1/x")))
  })
})
