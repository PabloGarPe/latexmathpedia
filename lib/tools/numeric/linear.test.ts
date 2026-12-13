// Descomposiciones, normas, interpolación, cuadratura y EDOs. Referencias calculadas con NumPy y SciPy.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { fraction, fractionText } from "../algebra/fraction.ts"
import { compileField, compileFunction } from "./expression.ts"
import { cholesky, conditionNumbers, luDecomposition, multiplyReal, norms, qrDecomposition, symmetricEigenvalues } from "./decompositions.ts"
import { integrate, quadratureNodes, referenceIntegral } from "./integration.ts"
import { dividedDifferences, naturalSpline, newtonPolynomial, splineValue } from "./interpolation.ts"
import { compareSteps, solveOde } from "./ode.ts"

function close(actual: number, expected: number, relative = 1e-9) {
  const tolerance = Math.max(Math.abs(expected) * relative, 1e-12)
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} no es ${expected} (±${tolerance})`)
}
const closeAll = (actual: number[][], expected: number[][]) => actual.forEach((row, i) => row.forEach((value, j) => close(value, expected[i][j])))

const A = [[2, 1, 1], [4, -6, 0], [-2, 7, 2]]
const B = [[12, -51, 4], [6, 167, -68], [-4, 24, -41]]

suite("descomposiciones", () => {
  test("LU con pivoteo", () => {
    const { l, u, permutation, swaps, singular } = luDecomposition(A)
    closeAll(l, [[1, 0, 0], [0.5, 1, 0], [-0.5, 1, 1]])
    closeAll(u, [[4, -6, 0], [0, 4, 1], [0, 0, 1]])
    assert.deepEqual(permutation, [1, 0, 2])
    assert.equal(swaps, 1)
    assert.ok(!singular)
    const rank1 = luDecomposition([[1, 2], [2, 4]])
    assert.ok(rank1.singular)
    closeAll(multiplyReal(rank1.l, rank1.u), [[2, 4], [1, 2]])
  })
  test("Cholesky", () => {
    const result = cholesky([[4, 12, -16], [12, 37, -43], [-16, -43, 98]])
    assert.ok(result.ok)
    closeAll(result.l, [[2, 0, 0], [6, 1, 0], [-8, 5, 3]])
    assert.equal(cholesky([[1, 2], [2, 1]]).ok, false)
    assert.equal(cholesky([[1, 2], [0, 1]]).ok, false)
  })
  test("QR", () => {
    const { q, r, rankDeficient } = qrDecomposition(B)
    closeAll(r, [[14, 21, -14], [0, 175, -70], [0, 0, 35]])
    closeAll(multiplyReal(q, r), B)
    assert.ok(!rankDeficient)
    const tall = qrDecomposition([[1, 0], [1, 1], [1, 2]])
    closeAll(multiplyReal(tall.q, tall.r), [[1, 0], [1, 1], [1, 2]])
    assert.ok(qrDecomposition([[1, 2], [2, 4]]).rankDeficient)
  })
  test("autovalores simétricos, normas y condición", () => {
    closeAll([symmetricEigenvalues([[2, 1], [1, 2]])], [[3, 1]])
    const value = norms(A)
    close(value.one, 14)
    close(value.infinity, 11)
    close(value.frobenius, 10.723805294763608)
    close(value.two, 10.22808200453232)
    const condition = conditionNumbers(A, [[0.75, -0.3125, -0.375], [0.5, -0.375, -0.25], [-1, 1, 1]])
    close(condition.one, 31.5)
    close(condition.infinity, 33)
    close(condition.frobenius, 22.117848420449942)
    close(condition.two, 20.825585115907533)
  })
})

const nodes = (values: [number, number][]) => values.map(([x, y]) => ({ x: fraction(x), y: fraction(y) }))

suite("interpolación", () => {
  const points = nodes([[0, 1], [1, 2], [2, 0], [3, 5]])
  test("diferencias divididas y polinomio exactos", () => {
    assert.deepEqual(dividedDifferences(points).map((column) => fractionText(column[0])), ["1", "1", "-3/2", "5/3"])
    assert.deepEqual(newtonPolynomial(points).map(fractionText), ["1", "35/6", "-13/2", "5/3"])
  })
  test("spline natural", () => {
    const spline = naturalSpline(points)
    close(splineValue(spline, 0.5), 1.975)
    close(splineValue(spline, 2.5), 1.725)
    close(splineValue(spline, 1), 2)
    close(splineValue(spline, 3), 5)
  })
})

suite("integración", () => {
  const f = (x: number) => Math.exp(-x * x)
  test("reglas compuestas", () => {
    close(integrate("trapecio", f, 0, 1, 4), 0.7429840978003812)
    close(integrate("simpson", f, 0, 1, 4), 0.7468553797909873)
    close(integrate("punto-medio", f, 0, 1, 4), 0.7487471318910093)
    close(referenceIntegral(f, 0, 1), 0.7468241328124271, 1e-12)
    assert.equal(quadratureNodes("simpson", 0, 1, 4).length, 5)
  })
})

suite("EDOs", () => {
  const field = compileField("x - y")
  assert.ok(field.ok)
  const f = field.value.value
  test("los tres métodos", () => {
    close(solveOde("euler", f, 0, 1, 1, 10).end!, 0.6973568802)
    close(solveOde("heun", f, 0, 1, 1, 10).end!, 0.7370819696671036)
    close(solveOde("rk4", f, 0, 1, 1, 10).end!, 0.735759548824997)
  })
  test("orden observado", () => {
    const [euler, heun, rk4] = compareSteps(f, 0, 1, 1, 20, 2 * Math.exp(-1))
    assert.ok(Math.abs(euler.runs[2].order! - 1) < 0.1)
    assert.ok(Math.abs(heun.runs[2].order! - 2) < 0.1)
    assert.ok(Math.abs(rk4.runs[2].order! - 4) < 0.2)
  })
  test("solución que explota", () => {
    assert.equal(solveOde("euler", (_, y) => y * y, 0, 1e200, 1, 10).end, null)
  })
  test("y solo existe en f(x, y)", () => {
    assert.equal(compileFunction("x + y").ok, false)
    assert.equal(compileField("x + z").ok, false)
    assert.equal(field.value.tex, "x-y")
  })
})
