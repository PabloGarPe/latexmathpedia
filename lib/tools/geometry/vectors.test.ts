import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { classifyForm, cross, dot, mixedReport, symmetricEigenvalues, vectorReport } from "./vectors.ts"

const near = (a: number, b: number, eps = 1e-8) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`)

suite("vectores en ℝ³", () => {
  test("producto vectorial: ortogonal a los dos y |a×b| = |a||b| sen θ", () => {
    const a = [1, 2, 3]
    const b = [-2, 0.5, 4]
    const c = cross(a, b)
    near(dot(c, a), 0)
    near(dot(c, b), 0)
    const report = vectorReport(a, b)
    near(report.parallelogram, report.normA * report.normB * Math.sin((report.angle! * Math.PI) / 180))
    assert.deepEqual(cross(b, a), c.map((x) => -x))
    assert.deepEqual(cross([1, 0, 0], [0, 1, 0]), [0, 0, 1])
  })

  test("producto mixto: volumen, coplanaridad y orientación", () => {
    const direct = mixedReport([1, 0, 0], [0, 1, 0], [0, 0, 2])
    assert.equal(direct.mixed, 2)
    assert.equal(direct.orientation, "directa")
    assert.equal(direct.tetrahedron, 2 / 6)
    assert.equal(mixedReport([1, 0, 0], [0, 1, 0], [1, 1, 0]).coplanar, true)
    assert.equal(mixedReport([0, 1, 0], [1, 0, 0], [0, 0, 1]).orientation, "inversa")
  })

  test("proyección, ortogonalidad y paralelismo", () => {
    const report = vectorReport([3, 4, 0], [1, 0, 0])
    assert.deepEqual(report.projection, [3, 0, 0])
    assert.equal(vectorReport([1, 1, 0], [1, -1, 0]).orthogonal, true)
    assert.equal(vectorReport([1, 2, 3], [2, 4, 6]).parallel, true)
    assert.equal(vectorReport([0, 0, 0], [1, 2, 3]).angle, null)
  })
})

suite("formas cuadráticas", () => {
  test("autovalores de matrices simétricas conocidas", () => {
    const values = symmetricEigenvalues([[2, 1], [1, 2]])
    near(values[0], 1)
    near(values[1], 3)
    const three = symmetricEigenvalues([[2, -1, 0], [-1, 2, -1], [0, -1, 2]])
    near(three[0], 2 - Math.SQRT2)
    near(three[1], 2)
    near(three[2], 2 + Math.SQRT2)
  })

  test("clasificación y criterio de Sylvester", () => {
    assert.equal(classifyForm([[2, 1], [1, 2]]).kind, "definida positiva")
    assert.equal(classifyForm([[-2, 0], [0, -1]]).kind, "definida negativa")
    assert.equal(classifyForm([[1, 2], [2, 1]]).kind, "indefinida")
    const semi = classifyForm([[1, 1], [1, 1]])
    assert.equal(semi.kind, "semidefinida positiva")
    assert.equal(semi.degenerate, true)
    assert.deepEqual(classifyForm([[2, -1, 0], [-1, 2, -1], [0, -1, 2]]).minors.map((x) => Math.round(x)), [2, 3, 4])
  })

  test("la traza y el determinante coinciden con la suma y el producto de los autovalores", () => {
    let seed = 5
    const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648 - 0.5
    for (let round = 0; round < 30; round++) {
      const a = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => random() * 4))
      const sym = a.map((row, i) => row.map((_, j) => (a[i][j] + a[j][i]) / 2))
      const report = classifyForm(sym)
      near(report.eigenvalues.reduce((s, x) => s + x, 0), sym[0][0] + sym[1][1] + sym[2][2], 1e-8)
      near(report.eigenvalues.reduce((p, x) => p * x, 1), report.determinant, 1e-7)
    }
  })
})
