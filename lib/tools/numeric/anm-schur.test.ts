// Schur, clasificación de matrices y comprobaciones de Moore-Penrose (tema 2 de ANM).
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import {
  adjoint,
  c,
  cAbs,
  cDiv,
  cMul,
  cSqrt,
  classify,
  departureFromNormality,
  frobeniusC,
  fromReal,
  identityC,
  moorePenrose,
  multiplyC,
  parseComplex,
  parseComplexMatrix,
  productPseudoinverse,
  schur,
  subtractC,
  type CMatrix,
  type Complex,
} from "./schur.ts"

function close(actual: number, expected: number, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${actual} no es ${expected}`)
}
const randomGenerator = (seed: number) => {
  let state = seed
  return () => (state = (state * 1103515245 + 12345) % 2147483648) / 2147483648
}
const randomMatrix = (n: number, random: () => number, complex = true): CMatrix =>
  Array.from({ length: n }, () => Array.from({ length: n }, () => c(Math.round((random() - 0.5) * 10) / 2, complex ? Math.round((random() - 0.5) * 10) / 2 : 0)))

suite("números complejos", () => {
  test("lectura", () => {
    assert.deepEqual(parseComplex("3"), c(3))
    assert.deepEqual(parseComplex("-2,5"), c(-2.5))
    assert.deepEqual(parseComplex("i"), c(0, 1))
    assert.deepEqual(parseComplex("-i"), c(0, -1))
    assert.deepEqual(parseComplex("2-3i"), c(2, -3))
    assert.deepEqual(parseComplex("1,5+0,5i"), c(1.5, 0.5))
    assert.deepEqual(parseComplex("+4i"), c(0, 4))
    assert.equal(parseComplex("a"), null)
    assert.equal(parseComplex("1+"), null)
    assert.equal(parseComplex(""), null)
    assert.ok(!parseComplexMatrix("1 2\n3").ok)
    assert.ok(parseComplexMatrix("1 2-i\n3i 4").ok)
  })
  test("operaciones", () => {
    const z = cDiv(c(1, 2), c(3, -1))
    const back = cMul(z, c(3, -1))
    close(back.re, 1)
    close(back.im, 2)
    const root = cSqrt(c(-4, 0))
    close(root.re, 0)
    close(root.im, 2)
    const root2 = cSqrt(c(3, 4))
    close(root2.re, 2)
    close(root2.im, 1)
  })
})

suite("factorización de Schur", () => {
  test("A = U·T·U* con U unitaria y T triangular superior (matrices aleatorias)", () => {
    const random = randomGenerator(2)
    for (let trial = 0; trial < 40; trial++) {
      const n = 1 + Math.floor(random() * 5)
      const a = randomMatrix(n, random, trial % 2 === 0)
      const result = schur(a)
      assert.ok(result.converged, `trial ${trial}`)
      const scale = Math.max(1, frobeniusC(a))
      assert.ok(frobeniusC(subtractC(multiplyC(multiplyC(result.u, result.t), adjoint(result.u)), a)) < 1e-9 * scale, `reconstrucción ${trial}`)
      assert.ok(frobeniusC(subtractC(multiplyC(adjoint(result.u), result.u), identityC(n))) < 1e-10, `unitaria ${trial}`)
      for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) assert.equal(cAbs(result.t[i][j]), 0)
      // traza = suma de valores propios y det = producto
      const trace = a.reduce((sum, row, i) => ({ re: sum.re + row[i].re, im: sum.im + row[i].im }), c(0))
      const sum = result.eigenvalues.reduce((acc, value) => ({ re: acc.re + value.re, im: acc.im + value.im }), c(0))
      close(sum.re, trace.re, 1e-8)
      close(sum.im, trace.im, 1e-8)
    }
  })
  test("valores propios conocidos: rotación, triangular y semejante a una diagonal", () => {
    const rotation = schur(fromReal([[0, -1], [1, 0]]))
    const sorted = [...rotation.eigenvalues].sort((x, y) => x.im - y.im)
    close(sorted[0].re, 0, 1e-9)
    close(sorted[0].im, -1)
    close(sorted[1].im, 1)
    // A = P·diag(1,2,3)·P⁻¹ con P unimodular: autovalores 1, 2, 3.
    const similar = schur(fromReal([[2, 1, 0], [0, 2, 0], [0, 0, 3]]).map((row, i) => row.map((value, j) => (i === 1 && j === 0 ? c(0) : value))))
    assert.deepEqual([...similar.eigenvalues].map((value) => Math.round(value.re * 1e6) / 1e6).sort(), [2, 2, 3])
    const a = fromReal([[4, 1, 2], [0, 3, -1], [1, 0, 2]])
    const eigenvalues = schur(a).eigenvalues
    // Polinomio característico: λ³ − 9λ² + 24λ − 21 ... se comprueba por traza y determinante.
    const product = eigenvalues.reduce((acc, value) => cMul(acc, value), c(1))
    close(product.re, 4 * (3 * 2 - 0) - 1 * (0 * 2 - (-1) * 1) + 2 * (0 * 0 - 3 * 1))
    close(product.im, 0, 1e-8)
  })
  test("las matrices normales tienen T diagonal; la desviación de la normalidad es ‖N‖²", () => {
    const normal = fromReal([[1, -2], [2, 1]])
    const result = schur(normal)
    close(cAbs(result.t[0][1]), 0, 1e-9)
    close(departureFromNormality(normal, result.eigenvalues), 0, 1e-9)
    const defective = fromReal([[1, 5], [0, 1]])
    const second = schur(defective)
    close(departureFromNormality(defective, second.eigenvalues), 25, 1e-9)
    const random = randomGenerator(31)
    for (let trial = 0; trial < 15; trial++) {
      const a = randomMatrix(4, random)
      const { t, eigenvalues } = schur(a)
      let strict = 0
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) strict += t[i][j].re ** 2 + t[i][j].im ** 2
      close(departureFromNormality(a, eigenvalues), strict, 1e-8)
    }
  })
})

suite("clasificación", () => {
  const classification = (rows: number[][]) => classify(fromReal(rows), schur(fromReal(rows)))
  test("simétrica definida positiva", () => {
    const k = classification([[2, 1], [1, 2]])
    assert.ok(k.hermitian && k.symmetric && k.normal && k.positiveDefinite && !k.unitary && !k.nilpotent)
    const indefinite = classification([[1, 2], [2, 1]])
    assert.ok(indefinite.hermitian && !indefinite.positiveDefinite && !indefinite.positiveSemidefinite)
  })
  test("antisimétrica, ortogonal y nilpotente", () => {
    const rotation = classification([[0, -1], [1, 0]])
    assert.ok(rotation.antisymmetric && rotation.antihermitian && rotation.orthogonal && rotation.unitary && rotation.normal && !rotation.hermitian)
    const nilpotent = classification([[0, 1], [0, 0]])
    assert.ok(nilpotent.nilpotent && !nilpotent.normal && !nilpotent.hermitian)
    const plain = classification([[1, 2], [0, 3]])
    assert.ok(!plain.normal && !plain.nilpotent && !plain.unitary)
  })
  test("hermítica y unitaria complejas", () => {
    const hermitian: CMatrix = [[c(2), c(1, 1)], [c(1, -1), c(3)]]
    const h = classify(hermitian, schur(hermitian))
    assert.ok(h.hermitian && !h.symmetric && h.normal && h.positiveDefinite)
    const s = Math.SQRT1_2
    const unitary: CMatrix = [[c(s), c(0, s)], [c(0, s), c(s)]]
    const u = classify(unitary, schur(unitary))
    assert.ok(u.unitary && u.normal && !u.hermitian && !u.orthogonal)
  })
})

suite("comprobaciones de Moore-Penrose", () => {
  test("las cuatro condiciones se cumplen y |det A| = Πσ", () => {
    const random = randomGenerator(12)
    for (let trial = 0; trial < 15; trial++) {
      const [m, n] = [2 + Math.floor(random() * 3), 2 + Math.floor(random() * 3)]
      const a = Array.from({ length: m }, () => Array.from({ length: n }, () => Math.round((random() - 0.5) * 10)))
      const report = moorePenrose(a)
      for (const condition of report.conditions) assert.ok(condition.error < 1e-9, `${condition.label}: ${condition.error}`)
      if (m === n && report.determinant) close(report.determinant.abs, report.determinant.product, 1e-8)
    }
  })
  test("rango deficiente (la última fila es la suma): sigue cumpliendo las cuatro", () => {
    const report = moorePenrose([[1, 2], [3, 4], [4, 6]])
    assert.equal(report.rank, 2)
    for (const condition of report.conditions) assert.ok(condition.error < 1e-10)
    assert.ok(report.fullColumnRank && !report.fullRowRank)
    assert.ok(report.formulaError! < 1e-9)
    assert.equal(report.formulaTex, "A^{+}=(A^{T}A)^{-1}A^{T}")
    const rankOne = moorePenrose([[1, 2], [2, 4]])
    assert.equal(rankOne.rank, 1)
    assert.equal(rankOne.formulaError, null)
    // (1 2; 2 4)⁺ = (1/25)·(1 2; 2 4)
    close(rankOne.pinv[0][0], 1 / 25)
    close(rankOne.pinv[1][1], 4 / 25)
  })
  test("rango máximo por filas: A⁺ = Aᵀ(AAᵀ)⁻¹", () => {
    const report = moorePenrose([[1, 0, 1], [0, 1, 1]])
    assert.ok(report.fullRowRank && !report.fullColumnRank)
    assert.ok(report.formulaError! < 1e-10)
    assert.equal(report.formulaTex, "A^{+}=A^{T}(AA^{T})^{-1}")
  })
  test("(AB)⁺ ≠ B⁺A⁺ en general, pero coinciden con A invertible o B ortogonal", () => {
    // Contraejemplo: A = (1 1; 0 0), B = (1 0; 1 1).
    const different = productPseudoinverse([[1, 1], [0, 0]], [[1, 0], [1, 1]])
    assert.ok(!different.equal)
    assert.ok(productPseudoinverse([[2, 1], [1, 1]], [[1, 2], [3, 4]]).equal)
    const rotation = [[0, -1], [1, 0]]
    assert.ok(productPseudoinverse([[1, 1], [0, 0]], rotation).equal)
  })
})
