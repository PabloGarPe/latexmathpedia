import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { classifyForm } from "../geometry/vectors.ts"
import { isValid, lagrange, quadraticText } from "./bilinear.ts"
import { fractionText, parseFraction, toNumber, type Fraction } from "./fraction.ts"
import { multiply, parseMatrix, type Matrix } from "./matrix.ts"
import { affinePosition, basisOf, contains, coordinates, dependencies, dimension, extendToBasis, implicitEquations, linearMap, preimage, twoSubspaces, type Vec } from "./subspaces.ts"

const M = (text: string): Matrix => {
  const parsed = parseMatrix(text)
  assert.ok(parsed.ok, text)
  return parsed.value
}
const show = (f: Fraction) => fractionText(f)
const text = (vs: Vec[]) => vs.map((v) => v.map(show).join(" "))

suite("subespacios", () => {
  test("base y dimensión de lo que generan unos vectores", () => {
    const v = M("1 2 3\n2 4 6\n1 0 1\n0 2 2")
    assert.equal(dimension(v), 2)
    assert.equal(basisOf(v).length, 2)
  })
  test("relaciones de dependencia: Σ cᵢvᵢ = 0", () => {
    const v = M("1 2 3\n2 4 6\n1 0 1\n0 2 2")
    const relations = dependencies(v)
    assert.equal(relations.length, 2)
    for (const c of relations) {
      for (let j = 0; j < 3; j++) assert.equal(c.reduce((s, ci, i) => s + toNumber(ci) * toNumber(v[i][j]), 0), 0)
    }
  })
  test("ecuaciones implícitas: la base las cumple y definen el mismo subespacio", () => {
    const basis = basisOf(M("1 0 1 0\n0 1 1 1"))
    const equations = implicitEquations(basis, 4)
    assert.equal(equations.length, 2)
    for (const e of equations) for (const b of basis) assert.equal(e.reduce((s, x, i) => s + toNumber(x) * toNumber(b[i]), 0), 0)
  })
  test("Grassmann, suma directa y suplementarios", () => {
    const u = M("1 0 0\n0 1 0")
    const w = M("0 1 0\n0 0 1")
    const r = twoSubspaces(u, w)
    assert.equal(r.dimSum, 3)
    assert.equal(r.dimIntersection, 1)
    assert.equal(r.grassmann, true)
    assert.deepEqual(text(r.intersection), ["0 1 0"])
    assert.equal(r.direct, false)
    const s = twoSubspaces(M("1 0 0"), M("0 1 0\n0 0 1"))
    assert.equal(s.supplementary, true)
    assert.equal(s.direct, true)
  })
  test("Grassmann en subespacios aleatorios (enteros pequeños)", () => {
    let seed = 7
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) % 7) - 3
    for (let round = 0; round < 40; round++) {
      const gen = (k: number) => Array.from({ length: k }, () => Array.from({ length: 4 }, () => parseFraction(String(rnd()))!))
      const r = twoSubspaces(gen(2), gen(2))
      assert.equal(r.grassmann, true)
      for (const x of r.intersection) {
        assert.equal(contains(r.basisU, x), true)
        assert.equal(contains(r.basisW, x), true)
      }
    }
  })
  test("completar a una base y coordenadas", () => {
    const basis = basisOf(M("1 1 0 0"))
    const { added, full } = extendToBasis(basis, 4)
    assert.equal(added.length, 3)
    assert.equal(dimension(full), 4)
    const c = coordinates(M("1 0\n0 1"), M("3 -2")[0])!
    assert.deepEqual(c.map(show), ["3", "-2"])
    assert.equal(coordinates(M("1 0 0\n0 1 0"), M("0 0 1")[0]), null)
  })
})

suite("aplicaciones lineales", () => {
  test("teorema de la dimensión: rango + nulidad = n", () => {
    const a = M("1 2 3 4\n2 4 6 8\n0 1 1 1")
    const r = linearMap(a)
    assert.equal(r.rank + r.nullity, 4)
    assert.equal(r.rank, 2)
    assert.equal(r.injective, false)
    assert.equal(r.surjective, false)
    for (const x of r.kernel) {
      const image = a.map((row) => row.reduce((s, v, j) => s + toNumber(v) * toNumber(x[j]), 0))
      assert.deepEqual(image, [0, 0, 0])
    }
  })
  test("isomorfismo y antiimagen", () => {
    const r = linearMap(M("1 1\n0 1"))
    assert.equal(r.injective && r.surjective, true)
    const pre = preimage(M("1 2\n2 4"), M("3 6")[0])
    assert.ok(pre)
    assert.equal(pre!.direction.length, 1)
    assert.equal(preimage(M("1 2\n2 4"), M("3 7")[0]), null)
  })
})

suite("variedades afines", () => {
  const v = (s: string) => M(s)[0]
  test("rectas en el espacio: secantes, paralelas y que se cruzan", () => {
    assert.equal(affinePosition(v("0 0 0"), M("1 0 0"), v("0 1 0"), M("0 0 1")).position, "se cruzan")
    assert.equal(affinePosition(v("0 0 0"), M("1 0 0"), v("0 1 0"), M("2 0 0")).position, "paralelas")
    const secant = affinePosition(v("0 0 0"), M("1 0 0"), v("2 0 0"), M("0 1 0"))
    assert.equal(secant.position, "secantes")
    assert.deepEqual(secant.point!.map(show), ["2", "0", "0"])
    assert.equal(secant.dimIntersection, 0)
  })
  test("recta contenida en un plano y coincidentes", () => {
    const inside = affinePosition(v("0 0 0"), M("1 0 0"), v("1 0 0"), M("1 0 0\n0 1 0"))
    assert.equal(inside.position, "una dentro de la otra")
    assert.equal(inside.containment, "V ⊆ W")
    assert.equal(affinePosition(v("0 0 0"), M("1 1 0"), v("2 2 0"), M("1 1 0")).position, "coincidentes")
  })
  test("dos planos de ℝ³ que se cortan en una recta", () => {
    const r = affinePosition(v("0 0 0"), M("1 0 0\n0 1 0"), v("0 0 0"), M("1 0 0\n0 0 1"))
    assert.equal(r.dimIntersection, 1)
    assert.equal(r.position, "secantes")
  })
})

suite("método de Lagrange", () => {
  test("PᵀAP = D diagonal con P regular", () => {
    for (const text of ["1 2 0\n2 1 0\n0 0 3", "0 1 1\n1 0 1\n1 1 0", "2 -1 0\n-1 2 -1\n0 -1 2", "0 0 0\n0 0 0\n0 0 0", "1 1\n1 1", "0 3\n3 0"]) {
      const a = M(text)
      const r = lagrange(a)
      assert.equal(isValid(r), true, text)
    }
  })
  test("la signatura coincide con los signos de los autovalores (ley de inercia de Sylvester)", () => {
    let seed = 11
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) % 9) - 4
    for (let round = 0; round < 60; round++) {
      const n = 3
      const raw = Array.from({ length: n }, () => Array.from({ length: n }, () => rnd()))
      const sym = raw.map((row, i) => row.map((_, j) => raw[Math.min(i, j)][Math.max(i, j)]))
      const a = sym.map((row) => row.map((x) => parseFraction(String(x))!))
      const r = lagrange(a)
      const reference = classifyForm(sym)
      assert.equal(r.positive, reference.positive, JSON.stringify(sym))
      assert.equal(r.negative, reference.negative, JSON.stringify(sym))
      assert.equal(isValid(r), true)
    }
  })
  test("clasificación y texto de la forma cuadrática", () => {
    assert.equal(lagrange(M("2 1\n1 2")).kind, "definida positiva")
    assert.equal(lagrange(M("1 2\n2 1")).kind, "indefinida")
    assert.equal(lagrange(M("1 1\n1 1")).kind, "semidefinida positiva")
    assert.equal(quadraticText(M("1 2\n2 -3"), show), "x1² + 4x1x2 − 3x2²")
    assert.equal(multiply(M("1 0\n0 1"), M("2 0\n0 2"))[0][0].n, BigInt(2))
  })
})
