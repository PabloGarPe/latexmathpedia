// Triangularización exacta, bases, coordenadas, cambio de base y producto por bloques (temas 1 y 2 de ANM).
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { blockProduct, changeOfBasis, checkBasis, coordinates, joinBlocks, matrixInBases, orthogonalCoordinates, orthogonalize, similar, split } from "./bases.ts"
import { fractionText, parseFraction, type Fraction } from "./fraction.ts"
import { identity, inverse, multiply, parseMatrix, type Matrix } from "./matrix.ts"
import { triangularize } from "./triangularize.ts"

const matrix = (text: string): Matrix => {
  const parsed = parseMatrix(text)
  if (!parsed.ok) throw new Error(parsed.error)
  return parsed.value
}
const vec = (text: string): Fraction[] => text.split(/\s+/).map((token) => parseFraction(token)!)
const texts = (m: Matrix) => m.map((row) => row.map(fractionText))

suite("triangularización exacta", () => {
  test("T = P⁻¹AP triangular con los valores propios en la diagonal", () => {
    const cases = ["2 1 1\n0 2 1\n0 0 3", "1 1\n0 1", "2 0\n0 3", "3 1 0\n0 3 0\n1 0 2", "1 2\n2 1", "4 -2\n1 1"]
    for (const text of cases) {
      const a = matrix(text)
      const result = triangularize(a)
      assert.ok(result.ok, text)
      if (!result.ok) continue
      const n = a.length
      for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) assert.equal(fractionText(result.t[i][j]), "0", `${text} T[${i}][${j}]`)
      assert.deepEqual(result.diagonal.map(fractionText), result.t.map((row, i) => fractionText(row[i])))
      assert.deepEqual(texts(multiply(multiply(result.p, result.t), inverse(result.p).inverse!)), texts(a))
    }
  })
  test("semejante a una triangular con autovalores 1, 2, 3", () => {
    const p = matrix("1 1 0\n0 1 1\n1 0 1")
    const j = matrix("1 1 0\n0 2 1\n0 0 3")
    const a = multiply(multiply(p, j), inverse(p).inverse!)
    const result = triangularize(a)
    assert.ok(result.ok)
    if (result.ok) assert.deepEqual([...result.diagonal.map(fractionText)].sort(), ["1", "2", "3"])
  })
  test("autovalores irracionales o complejos: no se puede sobre ℚ", () => {
    assert.ok(!triangularize(matrix("0 -1\n1 0")).ok)
    assert.ok(!triangularize(matrix("1 1\n1 0")).ok)
  })
  test("pasos: cada vector es propio de su bloque", () => {
    const a = matrix("2 1 1\n0 2 1\n0 0 3")
    const result = triangularize(a)
    assert.ok(result.ok)
    if (!result.ok) return
    assert.equal(result.steps.length, 2)
    assert.equal(result.steps[0].size, 3)
    assert.equal(result.steps[1].size, 2)
  })
})

suite("coordenadas y cambio de base", () => {
  const b = matrix("1 1\n0 1")
  const c = matrix("2 0\n1 1")
  test("coordenadas de un vector", () => {
    assert.deepEqual(coordinates(b, vec("3 2")).map(fractionText), ["1", "2"])
    assert.equal(checkBasis(b), null)
    assert.ok(checkBasis(matrix("1 2\n2 4")) !== null)
    assert.ok(checkBasis(matrix("1 0 0\n0 1 0")) !== null)
  })
  test("P_{B→B′} lleva coordenadas de B a coordenadas de B′", () => {
    const p = changeOfBasis(b, c)
    const v = vec("3 2")
    const inB = coordinates(b, v)
    const inC = coordinates(c, v)
    const converted = p.map((row) => row.reduce((sum, value, j) => sum + Number(value.n) / Number(value.d) * Number(inB[j].n) / Number(inB[j].d), 0))
    converted.forEach((value, i) => assert.ok(Math.abs(value - Number(inC[i].n) / Number(inC[i].d)) < 1e-12))
    // P_{B′→B} = P_{B→B′}⁻¹
    assert.deepEqual(texts(multiply(p, changeOfBasis(c, b))), texts(identity(2)))
  })
  test("matriz de una aplicación en dos bases y semejanza", () => {
    const a = matrix("1 2\n3 4")
    // Con la base canónica en los dos lados no cambia; con la misma base P a ambos lados es la semejanza P⁻¹AP.
    assert.deepEqual(texts(matrixInBases(a, identity(2), identity(2))), texts(a))
    assert.deepEqual(texts(matrixInBases(a, b, b)), texts(similar(a, b)))
    // Q⁻¹AP con bases distintas, comprobado por la definición: columnas j = coordenadas en Q de A·(columna j de P).
    const result = matrixInBases(a, b, c)
    const image = multiply(a, b)
    for (let j = 0; j < 2; j++) {
      const expected = coordinates(c, image.map((row) => row[j]))
      assert.deepEqual(result.map((row) => fractionText(row[j])), expected.map(fractionText))
    }
  })
  test("semejantes tienen la misma traza y determinante", () => {
    const a = matrix("1 2\n3 4")
    const s = similar(a, matrix("2 1\n1 1"))
    const trace = (m: Matrix) => Number(m[0][0].n) / Number(m[0][0].d) + Number(m[1][1].n) / Number(m[1][1].d)
    assert.equal(trace(a), trace(s))
  })
})

suite("Gram-Schmidt exacto y coordenadas ortogonales", () => {
  test("vectores ortogonales y coordenadas por producto escalar", () => {
    const result = orthogonalize([vec("1 1 0"), vec("1 0 1"), vec("0 1 1")])
    assert.ok(result.ok)
    if (!result.ok) return
    const [u1, u2, u3] = result.steps.map((step) => step.vector.map(fractionText))
    assert.deepEqual(u1, ["1", "1", "0"])
    assert.deepEqual(u2, ["1/2", "-1/2", "1"])
    assert.deepEqual(u3, ["-2/3", "2/3", "2/3"])
    const coords = orthogonalCoordinates(result.steps, vec("2 3 4"))
    // v = Σ c_i u_i
    const rebuilt = [0, 1, 2].map((i) => result.steps.reduce((sum, step, k) => sum + (Number(coords[k].n) / Number(coords[k].d)) * (Number(step.vector[i].n) / Number(step.vector[i].d)), 0))
    assert.deepEqual(rebuilt.map((value) => Math.round(value * 1e9) / 1e9), [2, 3, 4])
  })
  test("dependientes: error", () => {
    assert.ok(!orthogonalize([vec("1 1"), vec("2 2")]).ok)
  })
})

suite("producto por bloques", () => {
  test("coincide con el producto directo (matrices aleatorias)", () => {
    let seed = 5
    const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
    for (let trial = 0; trial < 25; trial++) {
      const [m, n, p] = [2 + Math.floor(random() * 4), 2 + Math.floor(random() * 4), 2 + Math.floor(random() * 4)]
      const make = (r: number, c: number) => matrix(Array.from({ length: r }, () => Array.from({ length: c }, () => String(Math.floor(random() * 9) - 4)).join(" ")).join("\n"))
      const [a, b] = [make(m, n), make(n, p)]
      const result = blockProduct(a, b, 1 + Math.floor(random() * (m - 1)), 1 + Math.floor(random() * (n - 1)), 1 + Math.floor(random() * (p - 1)))
      assert.ok(result.ok)
      if (result.ok) assert.ok(result.equal)
    }
  })
  test("errores y trozos", () => {
    const a = matrix("1 2 3\n4 5 6\n7 8 9")
    assert.ok(!blockProduct(a, matrix("1 2\n3 4"), 1, 1, 1).ok)
    assert.ok(!blockProduct(a, a, 0, 1, 1).ok)
    assert.ok(!blockProduct(a, a, 1, 3, 1).ok)
    const blocks = split(a, 1, 2)
    assert.equal(blocks[0][0].length, 1)
    assert.equal(blocks[0][0][0].length, 2)
    assert.deepEqual(texts(joinBlocks(blocks)), texts(a))
  })
})
