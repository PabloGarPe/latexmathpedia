// Normas vectoriales, radio espectral, Eckart-Young y condicionamiento de Ax = b (temas 3 y 5 de ANM).
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { parseFraction, toNumber, type Fraction } from "../algebra/fraction.ts"
import { parseMatrix, type Matrix } from "../algebra/matrix.ts"
import { analysePerturbation, conditionNumbers, determinantReal, nearestSingular, NORM_KINDS, solveExact, worstCase } from "./conditioning.ts"
import { norms } from "./decompositions.ts"
import { bestRankApproximation, equivalenceChain, isNormalReal, parallelogram, radiusAgainstNorms, rootSequence, unitBall, vectorNorm } from "./vector-norms.ts"

const matrix = (text: string): Matrix => {
  const parsed = parseMatrix(text)
  if (!parsed.ok) throw new Error(parsed.error)
  return parsed.value
}
const vec = (text: string): Fraction[] => text.split(/\s+/).map((token) => parseFraction(token)!)

function close(actual: number, expected: number, relative = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= Math.max(Math.abs(expected) * relative, 1e-12), `${actual} no es ${expected}`)
}

function randomGenerator(seed: number) {
  let state = seed
  return () => (state = (state * 1103515245 + 12345) % 2147483648) / 2147483648
}

suite("normas vectoriales", () => {
  test("valores conocidos", () => {
    const x = [3, -4, 12]
    close(vectorNorm(x, 1), 19)
    close(vectorNorm(x, 2), 13)
    close(vectorNorm(x, Infinity), 12)
    close(vectorNorm([1, 1, 1, 1], 3), 4 ** (1 / 3))
    close(vectorNorm([1000, 2000], 200), 2000 * (1 + 0.5 ** 200) ** (1 / 200))
    assert.equal(vectorNorm([0, 0], 5), 0)
  })
  test("la bola unidad tiene norma 1 en todos sus puntos", () => {
    for (const p of [1, 1.5, 2, 3, Infinity]) {
      for (const point of unitBall(p, 60)) close(vectorNorm([point.x, point.y], p), 1, 1e-12)
    }
    const ball = unitBall(1, 240)
    // La bola de la norma 1 es un rombo: pasa por (1, 0) y (0, 1) y por (1/2, 1/2).
    assert.ok(ball.some((point) => Math.abs(point.x - 0.5) < 1e-9 && Math.abs(point.y - 0.5) < 1e-9))
  })
  test("regla del paralelogramo: solo la 2 (ejercicio 1)", () => {
    assert.ok(parallelogram([1, 0], [0, 1], 2).holds)
    assert.ok(!parallelogram([1, 0], [0, 1], 1).holds)
    assert.ok(!parallelogram([1, 0], [0, 1], Infinity).holds)
    const random = randomGenerator(3)
    for (let i = 0; i < 20; i++) {
      const [x, y] = [[random() - 0.5, random() - 0.5, random()], [random(), random() - 0.5, random() - 0.2]]
      assert.ok(parallelogram(x, y, 2).holds)
    }
    // 1 y ∞: 2 + 2 = 4 frente a 4 + 4·... con e₁, e₂: (‖e₁+e₂‖₁)² + (‖e₁−e₂‖₁)² = 8 ≠ 4.
    assert.equal(parallelogram([1, 0], [0, 1], 1).left, 8)
    assert.equal(parallelogram([1, 0], [0, 1], 1).right, 4)
  })
  test("cadena de equivalencia", () => {
    const random = randomGenerator(8)
    for (let i = 0; i < 100; i++) {
      const x = Array.from({ length: 1 + Math.floor(random() * 6) }, () => (random() - 0.5) * 10)
      assert.ok(equivalenceChain(x).holds)
    }
    assert.equal(equivalenceChain([1, 1, 1, 1]).values[2].value, 4)
  })
})

suite("radio espectral frente a las normas", () => {
  test("ρ(A) ≤ ‖A‖ y la joroba de las matrices no normales", () => {
    const a = matrix("0,5 10\n0 0,5")
    const info = radiusAgainstNorms(a)
    close(info.radius, 0.5, 1e-7)
    close(info.infinity, 10.5)
    assert.ok(!info.normal)
    for (const value of [info.one, info.infinity, info.two, info.frobenius]) assert.ok(info.radius <= value)
  })
  test("para una matriz normal ‖A‖₂ = ρ(A)", () => {
    const a = matrix("2 1\n1 2")
    const info = radiusAgainstNorms(a)
    assert.ok(info.normal)
    close(info.two, info.radius, 1e-9)
    close(info.radius, 3, 1e-9)
    assert.ok(isNormalReal([[0, -2], [2, 0]]))
  })
  test("ρ no es una norma (ejercicio 6)", () => {
    const [a, b] = [matrix("0 1\n0 0"), matrix("0 0\n1 0")]
    const sum = matrix("0 1\n1 0")
    close(radiusAgainstNorms(a).radius, 0, 1e-9)
    close(radiusAgainstNorms(b).radius, 0, 1e-9)
    close(radiusAgainstNorms(sum).radius, 1, 1e-9)
  })
  test("‖A^k‖^{1/k} → ρ(A)", () => {
    const rows = rootSequence([[0.5, 10], [0, 0.5]], [1, 10, 100, 200])
    close(rows[0].infinity, 10.5)
    // Converge despacio (como k^{1/k}): a k = 200 aún falta un 3 %.
    for (const value of [rows[3].one, rows[3].infinity, rows[3].two, rows[3].frobenius]) close(value, 0.5, 0.05)
    assert.ok(rows[3].infinity < rows[1].infinity)
  })
})

suite("aproximación de rango menor (Eckart-Young)", () => {
  test("el error real es σ_{k+1} (y el de Frobenius, la raíz de la suma)", () => {
    const random = randomGenerator(21)
    for (let trial = 0; trial < 10; trial++) {
      const [m, n] = [3 + Math.floor(random() * 3), 2 + Math.floor(random() * 3)]
      const a = Array.from({ length: m }, () => Array.from({ length: n }, () => random() * 6 - 3))
      for (let k = 0; k <= Math.min(m, n); k++) {
        const result = bestRankApproximation(a, k)
        close(result.spectralError, result.predictedSpectral, 1e-8)
        close(result.frobeniusError, result.predictedFrobenius, 1e-8)
      }
    }
  })
})

suite("condicionamiento de Ax = b", () => {
  const a = matrix("1 1\n1 1,01")
  test("κ de la matriz (1 1; 1 1,01)", () => {
    const result = conditionNumbers(a)!
    close(result.kappa["1"], 404.01, 1e-9)
    close(result.kappa.inf, 404.01, 1e-9)
    // Simétrica: autovalores por la fórmula de la ecuación de segundo grado.
    const root = Math.sqrt(2.01 ** 2 - 4 * 0.01)
    close(result.kappa["2"], (2.01 + root) / (2.01 - root), 1e-9)
    assert.equal(conditionNumbers(matrix("1 2\n2 4")), null)
  })
  test("κ₂ muy grande sigue siendo precisa (no pasa por AᵀA)", () => {
    const hilbert = matrix("1 1/2 1/3 1/4\n1/2 1/3 1/4 1/5\n1/3 1/4 1/5 1/6\n1/4 1/5 1/6 1/7")
    // κ₂ de la matriz de Hilbert 4×4 = 15513.738738929...
    close(conditionNumbers(hilbert)!.kappa["2"], 15513.738738929, 1e-8)
  })
  test("relaciones κ₂/n ≤ κ₁ ≤ n·κ₂ y lo mismo con ∞ (ejercicio 2)", () => {
    const random = randomGenerator(5)
    for (let trial = 0; trial < 30; trial++) {
      const n = 2 + Math.floor(random() * 3)
      const text = Array.from({ length: n }, () => Array.from({ length: n }, () => String(Math.floor(random() * 11) - 5)).join(" ")).join("\n")
      const k = conditionNumbers(matrix(text))
      if (!k) continue
      for (const other of [k.kappa["1"], k.kappa.inf]) {
        assert.ok(k.kappa["2"] / n <= other * (1 + 1e-9))
        assert.ok(other <= n * k.kappa["2"] * (1 + 1e-9))
      }
    }
  })
  test("las cotas con Δb encierran el error real", () => {
    const random = randomGenerator(9)
    for (let trial = 0; trial < 60; trial++) {
      const n = 2 + Math.floor(random() * 3)
      const text = Array.from({ length: n }, () => Array.from({ length: n }, () => String(Math.floor(random() * 9) - 4)).join(" ")).join("\n")
      const system = matrix(text)
      if (!conditionNumbers(system)) continue
      const b = Array.from({ length: n }, () => parseFraction(String(1 + Math.floor(random() * 5)))!)
      const db = Array.from({ length: n }, () => parseFraction(String(Math.floor(random() * 7) - 3) + "/100")!)
      for (const { value } of NORM_KINDS) {
        const result = analysePerturbation(system, b, db, null, value)
        assert.ok(result.ok)
        if (!result.ok) continue
        const { errorRel, lower, upper } = result.report
        assert.ok(lower! <= errorRel * (1 + 1e-9) + 1e-15, `${lower} > ${errorRel}`)
        assert.ok(errorRel <= upper! * (1 + 1e-9) + 1e-15, `${errorRel} > ${upper}`)
      }
    }
  })
  test("la cota con ΔA y Δb y su hipótesis", () => {
    const random = randomGenerator(14)
    let checked = 0
    for (let trial = 0; trial < 80; trial++) {
      const n = 2 + Math.floor(random() * 2)
      const text = Array.from({ length: n }, () => Array.from({ length: n }, () => String(Math.floor(random() * 9) - 4)).join(" ")).join("\n")
      const system = matrix(text)
      if (!conditionNumbers(system)) continue
      const b = Array.from({ length: n }, () => parseFraction("1")!)
      const db = Array.from({ length: n }, () => parseFraction("1/100")!)
      const da = system.map((row) => row.map(() => parseFraction(String(Math.floor(random() * 5) - 2) + "/100")!))
      const result = analysePerturbation(system, b, db, da, "inf")
      if (!result.ok) continue
      const { hypothesis, upper, errorRel } = result.report
      if (hypothesis!.holds) {
        assert.ok(errorRel <= upper! * (1 + 1e-9), `${errorRel} > ${upper}`)
        checked++
      } else assert.equal(upper, null)
    }
    assert.ok(checked > 10)
  })
  test("residuo: b − A·x̂ = −(A·Δx) + Δb para ΔA = 0", () => {
    const result = analysePerturbation(a, vec("2 2,01"), vec("0,001 0"), null, "inf")
    assert.ok(result.ok)
    if (!result.ok) return
    // A·x̂ = b + Δb ⇒ residuo = −Δb.
    close(result.report.residual[0], -0.001, 1e-9)
    close(result.report.residual[1], 0, 1e-9)
    close(result.report.residualAbs, 0.001, 1e-9)
    // x = (1, 1); x̂ = A⁻¹(b+Δb): Δx = A⁻¹Δb = (101·0.001, −100·0.001) = (0.101, −0.1).
    close(result.report.dx[0], 0.101, 1e-9)
    close(result.report.dx[1], -0.1, 1e-9)
    close(result.report.errorAbs, 0.101, 1e-9)
  })
  test("singular: error claro", () => {
    assert.ok(!analysePerturbation(matrix("1 2\n2 4"), vec("1 2"), vec("0 0"), null, "2").ok)
    assert.ok(solveExact(matrix("1 2\n2 4"), vec("1 2")) === null)
    const singularAfter = analysePerturbation(matrix("1 0\n0 1"), vec("1 1"), vec("0 0"), matrix("-1 0\n0 0"), "2")
    assert.ok(!singularAfter.ok)
  })
  test("el peor caso alcanza κ₂ con igualdad", () => {
    const real = [[1, 1], [1, 1.01]]
    const { b, db, kappa2 } = worstCase(real, 1e-6)
    const x = solveExact(matrix("1 1\n1 1,01"), b.map((v) => parseFraction(String(v))!))!.map(toNumber)
    const dx = solveExact(matrix("1 1\n1 1,01"), db.map((v) => parseFraction(String(v))!))!.map(toNumber)
    const amplification = (vectorNorm(dx, 2) / vectorNorm(x, 2)) / (vectorNorm(db, 2) / vectorNorm(b, 2))
    close(amplification, kappa2, 1e-4)
  })
  test("distancia a las singulares: δ = 1/κ₂ y la matriz más cercana es singular", () => {
    const real = [[1, 1], [1, 1.01]]
    const { nearest, distance, delta, sigmaMin, sigmaMax } = nearestSingular(real)
    close(delta, 1 / conditionNumbers(a)!.kappa["2"], 1e-9)
    close(distance, sigmaMin, 1e-9)
    close(distance / sigmaMax, delta, 1e-9)
    assert.ok(Math.abs(determinantReal(nearest)) < 1e-12)
    // Ninguna otra singular está más cerca (por ejemplo, anular la entrada a₂₂ − 0,01 ...): la cota inferior de δ.
    assert.ok(norms([[0, 0], [0, 0.01]]).two >= distance - 1e-12)
  })
})
