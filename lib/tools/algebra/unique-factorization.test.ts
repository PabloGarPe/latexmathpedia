// Pruebas de los irreducibles, primos y factorizaciones de ℤ[√n] con n < 0. Las referencias son las definiciones,
// comprobadas a lo bruto: divisores por búsqueda en una caja y primos con todas las clases módulo x.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { combinationTex, divide, euclideanGcd, qAdd, qEquals, qMul, quad } from "./quadratic.ts"
import {
  canonical,
  divides,
  divisors,
  elem,
  factorCount,
  factorizations,
  gcdByDefinition,
  idealIndex,
  isUfd,
  isUnit,
  isZero,
  kindOf,
  mul,
  norm,
  primality,
  same,
  type Elem,
} from "./unique-factorization.ts"

const RINGS = [-1, -2, -3, -4, -5, -6, -7, -10, -13]

function box(size: number): Elem[] {
  const list: Elem[] = []
  for (let r = -size; r <= size; r++) for (let s = -size; s <= size; s++) if (r !== 0 || s !== 0) list.push(elem(r, s))
  return list
}

const minus = (a: Elem, b: Elem) => elem(a.r - b.r, a.s - b.s)

// Un representante de cada clase módulo x: N(x) está en (x), así que basta con 0 ≤ r, s < N(x).
function classes(x: Elem, n: number): Elem[] {
  const reps: Elem[] = []
  const total = norm(x, n)
  for (let s = 0; s < total && reps.length < total; s++) {
    for (let r = 0; r < total && reps.length < total; r++) {
      const c = elem(r, s)
      if (!reps.some((other) => divides(x, minus(c, other), n))) reps.push(c)
    }
  }
  return reps
}

suite("divisores e irreducibles", () => {
  test("los divisores son los de la búsqueda exhaustiva, uno por clase de asociados", () => {
    for (const n of RINGS) {
      for (const x of box(6)) {
        const all = box(9).filter((d) => divides(d, x, n))
        const expected = new Set(all.map((d) => JSON.stringify(canonical(d, n))))
        const found = divisors(x, n)
        assert.equal(found.length, new Set(found.map((d) => JSON.stringify(d))).size)
        assert.deepEqual(new Set(found.map((d) => JSON.stringify(d))), expected, `${n} ${JSON.stringify(x)}`)
      }
    }
  })

  test("irreducible = no es producto de dos no unidades", () => {
    for (const n of RINGS) {
      const nonUnits = box(5).filter((a) => !isUnit(a, n))
      const products = new Set(nonUnits.flatMap((a) => nonUnits.map((b) => JSON.stringify(mul(a, b, n)))))
      for (const x of box(3)) if (!isUnit(x, n)) assert.equal(kindOf(x, n), products.has(JSON.stringify({ r: x.r, s: x.s })) ? "reducible" : "irreducible", `${n} ${JSON.stringify(x)}`)
    }
  })

  test("cero y unidades", () => {
    assert.equal(kindOf(elem(0), -5), "zero")
    assert.equal(kindOf(elem(0, -1), -1), "unit")
    assert.equal(primality(elem(-1), -5), null)
  })
})

suite("primos", () => {
  test("coincide con la definición sobre todas las clases módulo x", () => {
    for (const n of RINGS) {
      for (const x of box(5)) {
        if (norm(x, n) > 60 || isUnit(x, n)) continue
        const reps = classes(x, n).filter((a) => !divides(x, a, n))
        const expected = !reps.some((a) => reps.some((b) => divides(x, mul(a, b, n), n)))
        assert.equal(primality(x, n)?.prime, expected, `${n} ${JSON.stringify(x)}`)
      }
    }
  })

  test("el contraejemplo lo es: x divide a ab y no a los factores", () => {
    for (const n of RINGS) {
      for (const x of box(12)) {
        const result = primality(x, n)
        if (!result || result.prime) continue
        assert.ok(divides(x, mul(result.a, result.b, n), n) && !divides(x, result.a, n) && !divides(x, result.b, n), `${n} ${JSON.stringify(x)}`)
      }
    }
  })

  test("2 + √−5 es irreducible y no primo: divide a 3·3", () => {
    assert.equal(kindOf(elem(2, 1), -5), "irreducible")
    assert.deepEqual(primality(elem(2, 1), -5), { prime: false, a: elem(3), b: elem(3) })
  })
})

suite("factorizaciones", () => {
  test("el producto da x, los factores son irreducibles y no se repite ninguna", () => {
    for (const n of RINGS) {
      for (const x of box(12)) {
        if (isUnit(x, n)) continue
        const { list, complete } = factorizations(x, n)
        assert.ok(complete && list.length > 0)
        assert.equal(new Set(list.map((f) => JSON.stringify(f.factors))).size, list.length)
        for (const f of list) {
          let product = f.unit
          for (const { element, exponent } of f.factors) for (let k = 0; k < exponent; k++) product = mul(product, element, n)
          assert.ok(same(product, x), `${n} ${JSON.stringify(x)}`)
          assert.ok(isUnit(f.unit, n) && f.factors.every(({ element }) => kindOf(element, n) === "irreducible"))
        }
        if (isUfd(n)) assert.equal(list.length, 1)
      }
    }
  })

  test("ejemplos conocidos", () => {
    const count = (r: number, s: number, n: number) => factorizations(elem(r, s), n).list.length
    // 9 = 3·3 = (2 + √−5)(2 − √−5) y 6 = 2·3 = (1 + √−5)(1 − √−5)
    assert.equal(count(9, 0, -5), 2)
    assert.equal(count(6, 0, -5), 2)
    assert.equal(count(4, 0, -3), 2)
    // 8 = 2·2·2 = (1 + √−7)(1 − √−7): ni siquiera tienen el mismo número de factores.
    assert.deepEqual(factorizations(elem(8), -7).list.map(factorCount).sort(), [2, 3])
  })

  test("se para en el tope y lo dice", () => {
    const { list, complete } = factorizations(elem(3024), -5, 3)
    assert.equal(list.length, 3)
    assert.equal(complete, false)
  })

  test("con n ≤ −3, 2 es irreducible y no primo: ℤ[√n] no es DFU", () => {
    for (let n = -3; n >= -300; n--) {
      assert.equal(kindOf(elem(2), n), "irreducible")
      assert.ok(divides(elem(2), mul(elem(n, 1), elem(n, -1), n), n) && !divides(elem(2), elem(n, 1), n) && !divides(elem(2), elem(n, -1), n))
      assert.equal(isUfd(n), false)
    }
  })
})

suite("mcd con la definición", () => {
  test("en ℤ[i] y ℤ[√−2] existe siempre, coincide con Euclides y hay Bézout", () => {
    for (const n of [-1, -2]) {
      for (const a of box(5)) {
        for (const b of box(4)) {
          const result = gcdByDefinition(a, b, n)!
          const euclid = euclideanGcd(quad(a.r, a.s), quad(b.r, b.s), n)!
          assert.ok(result.gcd && result.bezout)
          assert.ok(same(result.gcd, canonical(elem(Number(euclid.gcd.r), Number(euclid.gcd.s)), n)))
        }
      }
    }
  })

  test("6 y 2 + 2√−5 no tienen mcd en ℤ[√−5]", () => {
    const result = gcdByDefinition(elem(6), elem(2, 2), -5)!
    assert.equal(result.gcd, null)
    assert.deepEqual(result.maximal, [elem(2), elem(1, 1)])
  })

  test("2 y 1 + √−5 tienen mcd 1 pero no hay Bézout", () => {
    const result = gcdByDefinition(elem(2), elem(1, 1), -5)!
    assert.deepEqual(result.gcd, elem(1))
    assert.equal(result.index, 2)
    assert.equal(result.bezout, false)
  })

  test("el índice de un ideal principal es la norma", () => {
    for (const n of RINGS) for (const a of box(4)) assert.equal(idealIndex(a, mul(a, elem(2, 3), n), n), norm(a, n))
  })
})

suite("Bézout en ℤ[√n]", () => {
  test("se escribe sin coeficientes 1 ni sumandos nulos", () => {
    assert.equal(combinationTex([[quad(-1), "a"], [quad(3), "b"]], -1), "-a+3b")
    assert.equal(combinationTex([[quad(0), "a"], [quad(1, -2), "b"]], -1), "\\left(1 - 2i\\right)b")
    assert.equal(combinationTex([[quad(1), "a"], [quad(0, -1), "b"]], -1), "a-ib")
  })

  test("el mcd de Euclides es x·a + y·b y divide a los dos", () => {
    for (const n of [-2, -1, 2, 3]) {
      for (const a of box(5)) {
        for (const b of box(3)) {
          if (isZero(a) || isZero(b)) continue
          const [p, q] = [quad(a.r, a.s), quad(b.r, b.s)]
          const { gcd, x, y } = euclideanGcd(p, q, n)!
          if (n < 0) assert.ok(same(canonical(elem(Number(gcd.r), Number(gcd.s)), n), elem(Number(gcd.r), Number(gcd.s))))
          assert.ok(qEquals(qAdd(qMul(x, p, n), qMul(y, q, n)), gcd))
          assert.ok(divide(p, gcd, n)?.divides && divide(q, gcd, n)?.divides)
        }
      }
    }
  })
})
