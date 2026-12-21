// Factorizaciones del tema 6 de ANM: LU sin pivoteo, LDLᵀ, QR completa, iteración de Cholesky y el coste de
// los algoritmos. Referencias: el ejemplo resuelto de los apuntes y fórmulas deducidas a mano.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { fraction, fractionText, parseFraction, toNumber, type Fraction } from "../algebra/fraction.ts"
import { backwardSubstitution, forwardSubstitution, leadingMinors, ldlt, luNoPivot, matricesEqual, multiplyVector, pivotsFromMinors, solveWithLdlt, solveWithLu, diagonal, transposeMatrix } from "../algebra/factorizations.ts"
import { multiply, parseMatrix, type Matrix } from "../algebra/matrix.ts"
import { multiplyReal, transposeReal } from "./decompositions.ts"
import { choleskyIteration, qrFull } from "./factorizations-extra.ts"
import {
  backwardCounted,
  choleskyCounted,
  countOperations,
  determinantByMinors,
  estimateTime,
  exactCount,
  forwardCounted,
  LEADING_TERM,
  ldltCounted,
  luCounted,
  newCounter,
  productCounted,
  qrCounted,
  recurrence,
  testMatrix,
  totalOps,
  type Algorithm,
} from "./op-count.ts"

const matrix = (text: string): Matrix => {
  const parsed = parseMatrix(text)
  if (!parsed.ok) throw new Error(parsed.error)
  return parsed.value
}
const f = (text: string): Fraction => parseFraction(text)!
const texts = (m: Matrix) => m.map((row) => row.map(fractionText))

function close(actual: number, expected: number, relative = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= Math.max(Math.abs(expected) * relative, 1e-12), `${actual} no es ${expected}`)
}

suite("LU sin pivoteo (ejemplo del tema 6)", () => {
  const a = matrix("2 2 2\n4 7 7\n6 18 22")
  test("L, U y los multiplicadores de los apuntes", () => {
    const lu = luNoPivot(a)
    assert.ok(lu.ok)
    if (!lu.ok) return
    assert.deepEqual(texts(lu.l), [["1", "0", "0"], ["2", "1", "0"], ["3", "4", "1"]])
    assert.deepEqual(texts(lu.u), [["2", "2", "2"], ["0", "3", "3"], ["0", "0", "4"]])
    assert.ok(matricesEqual(multiply(lu.l, lu.u), a))
    assert.equal(lu.steps.length, 2)
    assert.deepEqual(lu.steps[0].multipliers.map(fractionText), ["2", "3"])
    assert.deepEqual(texts(lu.steps[0].elementary), [["1", "0", "0"], ["-2", "1", "0"], ["-3", "0", "1"]])
    assert.deepEqual(texts(lu.steps[1].elementary), [["1", "0", "0"], ["0", "1", "0"], ["0", "-4", "1"]])
    assert.ok(!lu.singular && lu.unique)
  })
  test("u_kk = det(A_k) / det(A_{k-1})", () => {
    const lu = luNoPivot(a)
    assert.ok(lu.ok)
    if (!lu.ok) return
    assert.deepEqual(lu.minors.map(fractionText), ["2", "6", "24"])
    assert.deepEqual(pivotsFromMinors(lu.minors).map(fractionText), lu.u.map((row, i) => fractionText(row[i])))
    assert.deepEqual(pivotsFromMinors(leadingMinors(a)).map(fractionText), ["2", "3", "4"])
  })
  test("resolver Ax = b con las sustituciones", () => {
    const b = [f("5"), f("11"), f("22")]
    const solved = solveWithLu(a, b)
    assert.ok(solved.ok)
    if (!solved.ok) return
    assert.deepEqual(solved.y.map(fractionText), ["5", "1", "3"])
    assert.deepEqual(solved.x.map(fractionText), ["13/6", "-5/12", "3/4"])
    assert.deepEqual(multiplyVector(a, solved.x).map(fractionText), ["5", "11", "22"])
  })
  test("si a₁₁ = 0 no existe (ejercicio 4) aunque sí con pivoteo", () => {
    const lu = luNoPivot(matrix("0 1\n1 1"))
    assert.ok(!lu.ok)
    if (!lu.ok) assert.equal(lu.failedAt, 0)
    const second = luNoPivot(matrix("1 1 1\n1 1 2\n1 2 3"))
    assert.ok(!second.ok)
    if (!second.ok) {
      assert.equal(second.failedAt, 1)
      assert.deepEqual(second.minors.map(fractionText), ["1", "0", "-1"])
    }
  })
  test("un pivote nulo con ceros debajo: existe pero no es única", () => {
    const lu = luNoPivot(matrix("0 0\n0 1"))
    assert.ok(lu.ok)
    if (lu.ok) {
      assert.ok(!lu.unique)
      assert.ok(matricesEqual(multiply(lu.l, lu.u), matrix("0 0\n0 1")))
    }
  })
  test("matriz singular: u_nn = 0", () => {
    const lu = luNoPivot(matrix("1 2\n2 4"))
    assert.ok(lu.ok)
    if (lu.ok) assert.ok(lu.singular)
  })
  test("sustituciones aleatorias con fracciones", () => {
    let seed = 11
    const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
    for (let trial = 0; trial < 25; trial++) {
      const n = 2 + Math.floor(random() * 4)
      const lower: Matrix = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (j > i ? fraction(0) : fraction(i === j ? 1 + Math.floor(random() * 3) : Math.floor(random() * 7) - 3, 1 + Math.floor(random() * 3)))))
      const b = Array.from({ length: n }, () => fraction(Math.floor(random() * 9) - 4))
      assert.deepEqual(multiplyVector(lower, forwardSubstitution(lower, b)).map(fractionText), b.map(fractionText))
      const upper = transposeMatrix(lower)
      assert.deepEqual(multiplyVector(upper, backwardSubstitution(upper, b)).map(fractionText), b.map(fractionText))
    }
  })
})

suite("LDLᵀ y Cholesky", () => {
  const a = matrix("4 2 2\n2 5 3\n2 3 6")
  test("A = L·D·Lᵀ exacta", () => {
    const result = ldlt(a)
    assert.ok(result.ok)
    if (!result.ok) return
    assert.deepEqual(result.d.map(fractionText), ["4", "4", "4"])
    assert.deepEqual(texts(result.l), [["1", "0", "0"], ["1/2", "1", "0"], ["1/2", "1/2", "1"]])
    assert.ok(matricesEqual(multiply(multiply(result.l, diagonal(result.d)), transposeMatrix(result.l)), a))
    assert.ok(result.positiveDefinite)
  })
  test("indefinida: D con un negativo; no simétrica: error", () => {
    const indefinite = ldlt(matrix("1 2\n2 1"))
    assert.ok(indefinite.ok)
    if (indefinite.ok) assert.ok(!indefinite.positiveDefinite)
    assert.ok(!ldlt(matrix("1 2\n3 4")).ok)
    assert.ok(!ldlt(matrix("0 1\n1 0")).ok)
  })
  test("resolver con LDLᵀ da lo mismo que con LU", () => {
    const b = [f("1"), f("2"), f("3")]
    const viaLdlt = solveWithLdlt(a, b)
    const viaLu = solveWithLu(a, b)
    assert.ok(viaLdlt.ok && viaLu.ok)
    if (viaLdlt.ok && viaLu.ok) assert.deepEqual(viaLdlt.x.map(fractionText), viaLu.x.map(fractionText))
  })
})

suite("QR completa", () => {
  test("A = Q·R con Q ortogonal m×m y R m×n", () => {
    const a = [[12, -51], [6, 167], [-4, 24]]
    const { q, r } = qrFull(a)
    assert.equal(q.length, 3)
    assert.equal(q[0].length, 3)
    assert.equal(r.length, 3)
    assert.equal(r[0].length, 2)
    const identity = multiplyReal(transposeReal(q), q)
    identity.forEach((row, i) => row.forEach((value, j) => close(value + 1, (i === j ? 1 : 0) + 1, 1e-12)))
    const product = multiplyReal(q, r)
    product.forEach((row, i) => row.forEach((value, j) => close(value + 100, a[i][j] + 100, 1e-12)))
    assert.ok(r[0][0] > 0 && r[1][1] > 0)
    for (const row of [1, 2]) for (let j = 0; j < Math.min(row, 2); j++) assert.equal(r[row][j], 0)
    // Referencia (NumPy): R = [[14, 21], [0, 175], [0, 0]].
    close(r[0][0], 14)
    close(r[0][1], 21)
    close(r[1][1], 175)
  })
  test("cuadrada y ancha", () => {
    for (const a of [[[1, 2], [3, 4]], [[1, 2, 3], [4, 5, 6]]]) {
      const { q, r } = qrFull(a)
      const product = multiplyReal(q, r)
      product.forEach((row, i) => row.forEach((value, j) => close(value + 10, a[i][j] + 10, 1e-12)))
    }
  })
})

suite("iteración de Cholesky", () => {
  test("conserva la traza y los valores propios y tiende a una diagonal", () => {
    const a = [[4, 1, 0], [1, 3, 1], [0, 1, 2]]
    const result = choleskyIteration(a, 200)
    assert.ok(result.ok)
    if (!result.ok) return
    const last = result.rows[result.rows.length - 1]
    assert.ok(last.offDiagonal < 1e-8, String(last.offDiagonal))
    last.matrix.forEach((row, i) => close(row[i], result.eigenvalues[i], 1e-6))
    for (const step of result.rows) close(step.matrix.reduce((sum, row, i) => sum + row[i], 0), 9, 1e-9)
    assert.ok(result.rows[0].offDiagonal > result.rows[10].offDiagonal)
  })
  test("falla si no es definida positiva", () => {
    assert.ok(!choleskyIteration([[1, 2], [2, 1]], 3).ok)
  })
})

suite("coste de los algoritmos", () => {
  test("el determinante por menores cumple T(n) = n·T(n-1) + 2n − 1", () => {
    for (let n = 1; n <= 7; n++) {
      const c = newCounter()
      determinantByMinors(testMatrix(n), c)
      assert.equal(totalOps(c), recurrence(n), `n = ${n}`)
    }
    assert.deepEqual([1, 2, 3, 4, 5].map(recurrence), [0, 3, 14, 63, 324])
    // T(n) ~ e·n!
    close(recurrence(12) / (Math.E * 479001600), 1, 1e-8)
  })
  test("el determinante calculado coincide con el exacto", () => {
    close(determinantByMinors([[2, 1], [5, 3]], newCounter()), 1)
    close(determinantByMinors([[1, 2, 3], [4, 5, 6], [7, 8, 10]], newCounter()), -3)
  })
  test("cada algoritmo cuenta exactamente su fórmula", () => {
    const algorithms: Algorithm[] = ["determinante", "lu", "ldlt", "cholesky", "qr", "progresiva", "regresiva", "producto"]
    for (const algorithm of algorithms) {
      for (let n = 1; n <= (algorithm === "determinante" ? 7 : 12); n++) {
        assert.equal(totalOps(countOperations(algorithm, n)), exactCount(algorithm, n), `${algorithm} n = ${n}`)
      }
    }
  })
  test("el término principal se alcanza al crecer n", () => {
    for (const algorithm of ["lu", "ldlt", "cholesky", "qr", "producto"] as Algorithm[]) {
      const n = 400
      close(exactCount(algorithm, n) / LEADING_TERM[algorithm].value(n), 1, 0.02)
    }
    for (const algorithm of ["progresiva", "regresiva"] as Algorithm[]) close(exactCount(algorithm, 400) / LEADING_TERM[algorithm].value(400), 1, 0.01)
  })
  test("la QR general cuesta 2mn², no 2n³", () => {
    close(exactCount("qr", 100, 1000) / (2 * 1000 * 100 * 100), 1, 0.02)
  })
  test("los algoritmos contados dan resultados correctos", () => {
    const a = testMatrix(5)
    const { l, u } = luCounted(a, newCounter())
    multiplyReal(l, u).forEach((row, i) => row.forEach((value, j) => close(value, a[i][j], 1e-12)))
    const { l: l2, d } = ldltCounted(a, newCounter())
    multiplyReal(multiplyReal(l2, d.map((v, i) => d.map((_, j) => (i === j ? v : 0)))), transposeReal(l2)).forEach((row, i) => row.forEach((value, j) => close(value, a[i][j], 1e-12)))
    const { g } = choleskyCounted(a, newCounter())
    multiplyReal(g, transposeReal(g)).forEach((row, i) => row.forEach((value, j) => close(value, a[i][j], 1e-12)))
    const { q, r } = qrCounted(a, newCounter())
    multiplyReal(transposeReal(q), r).forEach((row, i) => row.forEach((value, j) => close(value, a[i][j], 1e-11)))
    const b = [1, 2, 3, 4, 5]
    const x = backwardCounted(u, forwardCounted(l, b, newCounter()), newCounter())
    a.forEach((row, i) => close(row.reduce((sum, value, j) => sum + value * x[j], 0), b[i], 1e-11))
    const product = productCounted(a, a, newCounter())
    close(product[0][0], a[0].reduce((sum, value, j) => sum + value * a[j][0], 0))
  })
  test("estimación de tiempo", () => {
    // 20!·e operaciones a 10 GFLOPS: unos 21 años.
    const operations = recurrence(20)
    assert.match(estimateTime(operations, 10).text, /^2[01],?\d* años$/)
    assert.equal(estimateTime(3e9, 1).text, "3 segundos")
    assert.equal(estimateTime(90e9, 1).text, "1,5 minutos")
    assert.equal(estimateTime(1, 1).text, "menos de 1 microsegundo")
  })
  test("toNumber de una fracción de los apuntes", () => {
    close(toNumber(f("13/6")), 13 / 6)
  })
})
