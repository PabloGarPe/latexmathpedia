// Referencias: valores de libro (nodos y pesos cerrados, intervalos de estabilidad) y numpy (leggauss,
// eigvals, svd, pinv, lstsq).
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { fraction, fractionText, parseFraction, toNumber } from "../algebra/fraction.ts"
import { parseMatrix, type Matrix } from "../algebra/matrix.ts"
import { aitken, convergenceTable, estimatedOrder, steffensen } from "./convergence.ts"
import { applyFormula, differenceFormula, DIFFERENCE_FORMULAS } from "./differentiation.ts"
import { compileField } from "./expression.ts"
import { expectedDegree, gaussRule, onInterval, stabilityConstant } from "./gauss.ts"
import { barycentric, hermiteTable, interpolationNodes, neville, newtonCoefficients, nodeQuality } from "./interpolation-extra.ts"
import { iterate, iterationMatrix, optimalOmega, spectralRadius, strictlyDiagonallyDominant, symmetricPositiveDefinite } from "./iterative.ts"
import { conditioning, floatingSolutions, leastSquares } from "./least-squares.ts"
import { multistepMethod, realStabilityLimit, solveMultistep } from "./multistep.ts"
import { applyRule, cotesRule, cotesWeights, degreeOfPrecision, romberg } from "./newton-cotes.ts"
import { gramSchmidt, lowRank, orthogonalityError, pseudoinverse, svd } from "./orthogonal.ts"
import { convergenceRatio, powerIteration } from "./power-method.ts"
import { compensatedSum, machineEpsilon, operationError, quadraticRoots, rootDifference } from "./rounding.ts"
import { compileDifferentiable } from "./taylor.ts"

const close = (actual: number, expected: number, tolerance = 1e-9, message?: string) =>
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), message ?? `${actual} ≠ ${expected}`)

const matrix = (text: string): Matrix => {
  const parsed = parseMatrix(text)
  assert.ok(parsed.ok)
  return parsed.value
}
const numbers = (m: Matrix) => m.map((row) => row.map(toNumber))
const compile = (text: string) => {
  const parsed = compileDifferentiable(text)
  assert.ok(parsed.ok)
  return parsed.value
}

describe("derivadas por series de Taylor", () => {
  test("función de Runge: f⁽²ᵏ⁾(0) = (−25)ᵏ (2k)!", () => {
    const f = compile("1/(1 + 25x^2)")
    close(f.derivative(0, 2), -50)
    close(f.derivative(0, 4), 625 * 24)
    close(f.derivative(0, 6), -15625 * 720)
    close(f.derivative(0, 5), 0)
  })
  test("funciones elementales", () => {
    close(compile("exp(2x)").derivative(0.5, 5), 32 * Math.E)
    close(compile("sin(x)").derivative(1, 3), -Math.cos(1))
    close(compile("ln(x)").derivative(2, 4), -6 / 16)
    close(compile("sqrt(x)").derivative(4, 3), (3 / 8) * 4 ** -2.5)
    close(compile("x^3").derivative(0, 3), 6)
    close(compile("atan(x)").derivative(0, 5), 24)
    close(compile("asin(x)").derivative(0, 3), 1)
    close(compile("tan(x)").derivative(0, 5), 16)
    close(compile("cbrt(x)").derivative(-8, 1), 1 / 12)
  })
})

describe("aceleración y orden de convergencia", () => {
  const options = { tolerance: 1e-12, maxIterations: 40 }
  const root = 0.7390851332151607
  test("Steffensen converge con orden 2 y Aitken llega antes que la iteración", () => {
    const s = steffensen(Math.cos, 1, options)
    assert.ok(s.converged)
    close(s.root!, root)
    assert.ok(s.rows.length <= 6)
    const a = aitken(Math.cos, 1, options)
    close(a.root!, root, 1e-9)
    assert.ok(a.rows.length < 40)
  })
  test("orden estimado de Newton ≈ 2 y constante f″/(2f′)", () => {
    let x = 2
    const iterates = [x]
    for (let i = 0; i < 6; i++) iterates.push((x = x - (x * x - 2) / (2 * x)))
    const last = estimatedOrder(convergenceTable(iterates, Math.SQRT2))!
    close(last.order!, 2, 0.02)
    close(last.constant!, 1 / (2 * Math.SQRT2), 0.05)
  })
})

describe("interpolación", () => {
  const nodes = [[0, 1], [1, 2], [2, 0], [3, 5]].map(([x, y]) => ({ x: fraction(x), y: fraction(y) }))
  test("Neville acaba en el valor del interpolador", () => {
    const table = neville(nodes, fraction(3, 2))
    assert.equal(fractionText(table[3][0]), "3/4")
  })
  test("Hermite: e^x con valores y derivadas en 0 y 1 da grado 3", () => {
    const { xs, table } = hermiteTable([
      { x: fraction(0), y: fraction(1), dy: fraction(1) },
      { x: fraction(1), y: fraction(3), dy: fraction(2) },
    ])
    const coefficients = newtonCoefficients(xs, table).map(toNumber)
    const p = (x: number) => coefficients.reduceRight((sum, c) => sum * x + c, 0)
    const dp = (x: number) => coefficients.reduceRight((sum, c, i) => (i ? sum * x + i * c : sum), 0)
    close(p(0), 1)
    close(dp(0), 1)
    close(p(1), 3)
    close(dp(1), 2)
  })
  test("Chebyshev minimiza max|ω| y arregla el ejemplo de Runge", () => {
    const chebyshev = interpolationNodes("chebyshev", -1, 1, 11)
    const uniform = interpolationNodes("equiespaciados", -1, 1, 11)
    close(nodeQuality(chebyshev, -1, 1).omega, 2 ** -10, 1e-6)
    assert.ok(nodeQuality(uniform, -1, 1).lebesgue > 10 * nodeQuality(chebyshev, -1, 1).lebesgue)
    const f = (x: number) => 1 / (1 + 25 * x * x)
    const error = (xs: number[]) => Math.abs(barycentric(xs, xs.map(f))(0.95) - f(0.95))
    assert.ok(error(uniform) > 1 && error(chebyshev) < 0.15)
  })
})

describe("derivación numérica", () => {
  test("cada fórmula es exacta en polinomios del grado que le toca", () => {
    for (const formula of DIFFERENCE_FORMULAS) {
      const degree = formula.order + formula.derivative - 1
      const f = (x: number) => x ** degree
      const exact = formula.derivative === 1 ? degree * 1.5 ** (degree - 1) : degree * (degree - 1) * 1.5 ** (degree - 2)
      close(applyFormula(formula, f, 1.5, 0.25), exact, 1e-9, formula.id)
    }
  })
  test("orden observado de la centrada", () => {
    const formula = differenceFormula("centrada-3")!
    const error = (h: number) => Math.abs(applyFormula(formula, Math.exp, 0, h) - 1)
    close(Math.log2(error(0.1) / error(0.05)), 2, 0.01)
  })
})

describe("Newton-Cotes, Romberg y grado de precisión", () => {
  const texts = (n: number, open = false) => cotesWeights(n, open).map(fractionText)
  test("pesos exactos", () => {
    assert.deepEqual(texts(2), ["1/2", "1/2"])
    assert.deepEqual(texts(3), ["1/3", "4/3", "1/3"])
    assert.deepEqual(texts(5), ["14/45", "64/45", "8/15", "64/45", "14/45"])
    assert.deepEqual(texts(1, true), ["2"])
    assert.deepEqual(texts(3, true), ["8/3", "-4/3", "8/3"])
  })
  test("grado de precisión: n−1 con n par y n con n impar", () => {
    for (let n = 2; n <= 8; n++) assert.equal(degreeOfPrecision(cotesRule(n, false, 1, 4), 1, 4).degree, n % 2 ? n : n - 1, `n=${n}`)
  })
  test("una fórmula que no integra ni las constantes", () => {
    assert.equal(degreeOfPrecision([{ x: 0, weight: 1 }], -1, 1).degree, -1)
  })
  test("Romberg", () => {
    const table = romberg(Math.exp, 0, 1, 5)
    close(table[4][4], Math.E - 1, 1e-13)
    close(table[1][1], applyRule(cotesRule(3, false, 0, 1), Math.exp))
  })
})

describe("cuadraturas de Gauss", () => {
  test("Legendre con 7 nodos (numpy.leggauss)", () => {
    const rule = gaussRule("legendre", 7)
    close(rule[0].x, -0.9491079123427586, 1e-14)
    close(rule[1].weight, 0.27970539148927687, 1e-14)
    close(rule[3].weight, 0.4179591836734693, 1e-14)
  })
  test("Radau con 3 nodos y Lobatto con 5", () => {
    const radau = gaussRule("radau-izquierda", 3)
    close(radau[1].x, (1 - Math.sqrt(6)) / 5, 1e-14)
    close(radau[2].weight, (16 - Math.sqrt(6)) / 18, 1e-14)
    close(radau[0].weight, 2 / 9)
    const lobatto = gaussRule("lobatto", 5)
    close(lobatto[1].x, -Math.sqrt(3 / 7), 1e-14)
    close(lobatto[0].weight, 1 / 10)
    close(lobatto[2].weight, 32 / 45)
  })
  test("grado de precisión y pesos positivos", () => {
    for (const family of ["legendre", "radau-izquierda", "radau-derecha", "lobatto"] as const) {
      for (let n = 2; n <= 12; n++) {
        const rule = gaussRule(family, n)
        assert.equal(rule.length, n)
        assert.equal(degreeOfPrecision(rule, -1, 1).degree, expectedDegree(family, n), `${family} ${n}`)
        close(stabilityConstant(onInterval(rule, 2, 5)), 3)
      }
    }
  })
})

describe("métodos multipaso y estabilidad", () => {
  test("intervalos de estabilidad reales", () => {
    close(realStabilityLimit("euler")!, -2, 1e-6)
    close(realStabilityLimit("heun")!, -2, 1e-6)
    close(realStabilityLimit("rk4")!, -2.785293563405, 1e-6)
    close(realStabilityLimit("ab2")!, -1, 1e-6)
    close(realStabilityLimit("ab3")!, -6 / 11, 1e-6)
    close(realStabilityLimit("ab4")!, -3 / 10, 1e-6)
    close(realStabilityLimit("am3")!, -6, 1e-6)
    close(realStabilityLimit("am4")!, -3, 1e-6)
    close(realStabilityLimit("pc2")!, -2, 1e-6)
    assert.equal(realStabilityLimit("am1"), null)
    assert.equal(realStabilityLimit("am2"), null)
  })
  test("orden observado", () => {
    const field = compileField("x - y")
    assert.ok(field.ok)
    const exact = 1 - 1 + 2 * Math.exp(-1)
    for (const id of ["ab2", "ab3", "ab4", "am2", "am3", "am4", "pc2", "pc4"]) {
      const { method } = multistepMethod(id)!
      const error = (n: number) => Math.abs(solveMultistep(method, field.value, 0, 1, 1, n).end! - exact)
      close(Math.log2(error(40) / error(80)), method.order, 0.15, `${id}: ${Math.log2(error(40) / error(80))}`)
    }
  })
  test("problema rígido: AB2 explota y el implícito no", () => {
    const field = compileField("-50(y - cos(x))")
    assert.ok(field.ok)
    const explicit = solveMultistep(multistepMethod("ab2")!.method, field.value, 0, 0, 2, 20)
    assert.ok(explicit.end == null || Math.abs(explicit.end) > 100)
    const implicit = solveMultistep(multistepMethod("am1")!.method, field.value, 0, 0, 2, 20)
    assert.ok(Math.abs(implicit.end! - Math.cos(2)) < 0.05)
  })
})

describe("métodos iterativos", () => {
  const a = matrix("4 -1 0\n-1 4 -1\n0 -1 4")
  const b = [3, 2, 3].map((v) => fraction(v))
  test("radios espectrales (numpy)", () => {
    const radius = (method: "jacobi" | "gauss-seidel" | "sor") => spectralRadius(iterationMatrix(a, b, method, fraction(6, 5)).matrix)
    close(radius("jacobi"), 0.3535533905932738)
    close(radius("gauss-seidel"), 0.125)
    close(radius("sor"), 0.2)
  })
  test("criterios, ω óptimo e iteración", () => {
    assert.ok(strictlyDiagonallyDominant(a) && symmetricPositiveDefinite(a))
    assert.ok(!symmetricPositiveDefinite(matrix("1 2\n2 1")))
    close(optimalOmega(a)!, 2 / (1 + Math.sqrt(1 - 1 / 8)))
    for (const method of ["jacobi", "gauss-seidel", "sor"] as const) {
      const result = iterate(numbers(a), b.map(toNumber), [0, 0, 0], method, 1.1, 1e-10, 100)
      assert.ok(result.converged)
      for (const value of result.rows.at(-1)!.x) close(value, 1, 1e-8)
    }
  })
})

describe("método de la potencia", () => {
  const a = [[4, 1, 2], [1, 3, 0], [2, 0, 5]]
  const eigenvalues = [6.669079088282287, 3.476023602918134, 1.8548973087995775].map((re) => ({ re, im: 0 }))
  test("dominante, menor y el más cercano a σ (numpy)", () => {
    const run = (variant: "potencia" | "inversa" | "desplazada", shift = 0) => powerIteration(a, [1, 1, 1], variant, shift, 1e-12, 200).rows.at(-1)!.lambda
    close(run("potencia"), eigenvalues[0].re)
    close(run("inversa"), eigenvalues[2].re)
    close(run("desplazada", 3.4), eigenvalues[1].re)
    close(convergenceRatio(eigenvalues, "potencia", 0)!, eigenvalues[1].re / eigenvalues[0].re)
  })
  test("σ autovalor", () => {
    assert.ok(powerIteration([[2, 0], [0, 1]], [1, 1], "desplazada", 2, 1e-8, 10).problem)
  })
})

describe("Gram-Schmidt y SVD", () => {
  test("en la matriz de Läuchli el clásico pierde la ortogonalidad y el modificado no tanto", () => {
    const e = 1e-8
    const a = [[1, 1, 1], [e, 0, 0], [0, e, 0], [0, 0, e]]
    const classic = orthogonalityError(gramSchmidt(a, "clasico").q)
    const modified = orthogonalityError(gramSchmidt(a, "modificado").q)
    assert.ok(classic > 0.5 && modified < 1e-6, `${classic} ${modified}`)
  })
  test("valores singulares y pseudoinversa (numpy)", () => {
    for (const a of [[[1, 2], [3, 4], [5, 6]], [[1, 3, 5], [2, 4, 6]]]) {
      const s = svd(a).s
      close(s[0], 9.525518091565107)
      close(s[1], 0.5143005806586443)
    }
    const plus = pseudoinverse(svd([[1, 2], [3, 4], [5, 6]]))
    close(plus[0][0], -1.3333333333333337)
    close(plus[1][2], -0.4166666666666665)
  })
  test("rango deficiente, U ortonormal y Eckart-Young", () => {
    const a = [[1, 2, 3], [2, 4, 6], [1, 1, 1]]
    const result = svd(a)
    assert.equal(result.rank, 2)
    assert.ok(orthogonalityError(result.u) < 1e-12 && orthogonalityError(result.v) < 1e-12)
    const full = lowRank(result, 2)
    full.forEach((row, i) => row.forEach((value, j) => close(value, a[i][j])))
    const one = lowRank(result, 1)
    close(Math.hypot(...a.flatMap((row, i) => row.map((value, j) => value - one[i][j]))), result.s[1])
  })
})

describe("mínimos cuadrados", () => {
  test("sistema incompatible (numpy)", () => {
    const a = matrix("1 2\n3 4\n5 6")
    const result = leastSquares(a, [1, 0, 0].map((v) => fraction(v)))
    close(toNumber(result.x[0]), -1.3333333333333337)
    close(toNumber(result.x[1]), 1.083333333333334)
    const condition = conditioning(numbers(a))
    close(condition.condition, 18.521305341258135)
    close(condition.normalCondition, 18.521305341258135 ** 2)
    const floating = floatingSolutions(numbers(a), [1, 0, 0])
    close(floating.normal![0], -4 / 3)
    close(floating.qr![1], 13 / 12)
  })
  test("infinitas soluciones: la de norma mínima", () => {
    const result = leastSquares(matrix("1 1\n1 1"), [1, 3].map((v) => fraction(v)))
    assert.deepEqual(result.x.map(fractionText), ["1", "1"])
    assert.equal(result.kernel.length, 1)
  })
})

describe("errores de redondeo", () => {
  test("épsilon de máquina", () => {
    assert.equal(machineEpsilon("doble").epsilon, Number.EPSILON)
    assert.equal(machineEpsilon("simple").epsilon, 2 ** -23)
  })
  test("error relativo exacto de 0,1 + 0,2", () => {
    const result = operationError(parseFraction("0,1")!, parseFraction("0,2")!, "+", "doble")!
    // 0.30000000000000004 = 5404319552844596 · 2⁻⁵⁴
    close(result.relative!, (5404319552844596 / 2 ** 54 - 0.3) / 0.3, 0.3)
    assert.ok(result.relative! > 1e-17 && result.relative! < 3e-16)
  })
  test("cancelación y sus reformulaciones", () => {
    const difference = rootDifference(1e15, "doble")
    assert.ok(Math.abs(difference.naive - difference.reference) / difference.reference > 0.1)
    close(difference.stable, difference.reference, 1e-14)
    const roots = quadraticRoots(1e8, 1, "doble")!
    assert.ok(Math.abs(roots.naive[0] + 1e-8) / 1e-8 > 0.1)
    close(roots.stable[0], -1e-8, 1e-15)
  })
  test("Kahan gana a la suma ingenua", () => {
    const result = compensatedSum(parseFraction("0,1")!, 100000, "simple")
    assert.ok(Math.abs(result.kahan - 10000) < 1e-2 && Math.abs(result.naive - 10000) > 0.5)
  })
})
