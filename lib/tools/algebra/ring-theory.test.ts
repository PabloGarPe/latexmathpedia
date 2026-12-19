// Pruebas de ℤ/nℤ, los polinomios sobre ℚ y ℤ/pℤ y las relaciones de equivalencia. Las referencias salen de
// fórmulas independientes del código (φ de Euler, 2^ω(n), n/rad(n), la fórmula de Gauss del número de mónicos
// irreducibles, los números de Bell) y de comprobaciones por fuerza bruta.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { fraction, fractionText, type Fraction } from "./fraction.ts"
import {
  addP,
  degP,
  divmodP,
  eisenstein,
  evalP,
  factorFp,
  gcdExtP,
  irreducibilityQ,
  modField,
  mulP,
  parsePolynomial,
  polyText,
  primitivePart,
  quotientRing,
  rationalRoots,
  rationals,
  rootsFp,
  taylorShift,
  trimP,
} from "./poly-ring.ts"
import { classesOf, emptyMatrix, equivalenceClosure, parseElements, parseMatrix, parsePairs, properties, type Matrix } from "./relations.ts"
import { chineseIsomorphism, cayleyTables, divisors, factorize, gcdN, znElement, znStructure } from "./zn.ts"

const Q = rationals
const q = (text: string) => {
  const result = parsePolynomial(Q, text, "f")
  assert.ok(result.ok, text)
  return result.value
}
const fp = (text: string, p: number) => {
  const result = parsePolynomial(modField(p), text, "f")
  assert.ok(result.ok, text)
  return result.value
}

// Generador pseudoaleatorio fijo (LCG) para que los tests sean deterministas.
function random(seed: number) {
  let state = seed
  return (limit: number) => {
    state = (state * 1103515245 + 12345) % 2147483648
    return Math.floor((state / 2147483648) * limit)
  }
}

suite("ℤ/nℤ: estructura", () => {
  test("ℤ/12: unidades, idempotentes, nilpotentes y divisores de cero", () => {
    const s = znStructure(12)
    assert.deepEqual(s.units, [1, 5, 7, 11])
    assert.deepEqual(s.idempotents, [0, 1, 4, 9])
    assert.deepEqual(s.nilpotents, [0, 6])
    assert.deepEqual(s.zeroDivisors, [2, 3, 4, 6, 8, 9, 10])
    assert.equal(s.isField, false)
    assert.deepEqual(s.ideals.map((i) => i.generator), [1, 2, 3, 4, 6, 12])
  })
  test("los recuentos coinciden con las fórmulas (φ, 2^ω, n/rad, nº de divisores)", () => {
    for (const n of [...Array.from({ length: 59 }, (_, i) => i + 2), 360, 1000, 1024, 4096, 6469]) {
      const s = znStructure(n)
      const factors = factorize(n)
      const phi = factors.reduce((value, { p }) => (value / p) * (p - 1), n)
      const radical = factors.reduce((value, { p }) => value * p, 1)
      assert.equal(s.units.length, phi, `φ(${n})`)
      assert.equal(s.idempotents.length, 2 ** factors.length, `idempotentes de ${n}`)
      assert.equal(s.nilpotents.length, n / radical, `nilpotentes de ${n}`)
      assert.equal(s.zeroDivisors.length, n - phi - 1, `divisores de cero de ${n}`)
      let divisorCount = 0
      for (let d = 1; d <= n; d++) if (n % d === 0) divisorCount++
      assert.equal(s.ideals.length, divisorCount, `ideales de ${n}`)
      assert.equal(s.isField, factors.length === 1 && factors[0].e === 1, `cuerpo ${n}`)
    }
  })
  test("cada unidad tiene un inverso (por fuerza bruta) y cada divisor de cero un anulador", () => {
    for (const n of [2, 6, 12, 30, 36, 97, 120]) {
      const s = znStructure(n)
      for (const a of s.units) assert.ok(Array.from({ length: n }, (_, b) => b).some((b) => (a * b) % n === 1), `${a} en ℤ/${n}`)
      for (const a of s.zeroDivisors) {
        const { annihilator } = znElement(a, n)
        assert.ok(annihilator !== null && annihilator !== 0 && (a * annihilator) % n === 0, `${a} en ℤ/${n}`)
      }
    }
  })
  test("elemento: índice de nilpotencia, orden y clasificación", () => {
    const two = znElement(2, 8)
    assert.equal(two.isNilpotent, true)
    assert.equal(two.nilpotencyIndex, 3)
    assert.equal(two.isZeroDivisor, true)
    assert.equal(two.additiveOrder, 4)
    const three = znElement(3, 8)
    assert.equal(three.isUnit, true)
    assert.equal(three.multiplicativeOrder, 2)
    assert.equal(znElement(-1, 7).a, 6)
    assert.equal(znElement(4, 12).isIdempotent, true)
  })
  test("los ideales son los múltiplos de cada divisor y su tamaño es n/d", () => {
    const s = znStructure(12)
    const four = s.ideals.find((i) => i.generator === 4)!
    assert.deepEqual(four.elements, [0, 4, 8])
    assert.equal(four.size, 3)
    assert.deepEqual(s.ideals.filter((i) => i.prime).map((i) => i.generator), [2, 3])
  })
  test("tablas de Cayley de ℤ/6", () => {
    const { add, mul } = cayleyTables(6)
    assert.equal(add[4][5], 3)
    assert.equal(mul[3][4], 0)
    assert.equal(mul[5][5], 1)
  })
})

suite("ℤ/mkℤ ≅ ℤ/mℤ × ℤ/kℤ", () => {
  test("con módulos coprimos la aplicación es biyectiva y los idempotentes suman 1", () => {
    for (const [m, k] of [[3, 4], [5, 7], [2, 9], [4, 15]]) {
      const iso = chineseIsomorphism(m, k)
      assert.equal(iso.coprime, true)
      assert.equal(new Set(iso.rows.map((row) => `${row.r},${row.s}`)).size, m * k)
      assert.equal(iso.imageSize, m * k)
      const { e1, e2 } = iso.idempotents!
      assert.equal((e1 + e2) % (m * k), 1)
      assert.equal((e1 * e2) % (m * k), 0)
      assert.equal((e1 * e1) % (m * k), e1)
      assert.equal(e1 % m, 1 % m)
      assert.equal(e2 % k, 1 % k)
    }
    assert.deepEqual(chineseIsomorphism(3, 4).idempotents, { e1: 4, e2: 9 })
  })
  test("es un homomorfismo de anillos", () => {
    const iso = chineseIsomorphism(5, 6)
    const n = 30
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        const sum = iso.rows[(a + b) % n]
        const product = iso.rows[(a * b) % n]
        assert.deepEqual([sum.r, sum.s], [(iso.rows[a].r + iso.rows[b].r) % 5, (iso.rows[a].s + iso.rows[b].s) % 6])
        assert.deepEqual([product.r, product.s], [(iso.rows[a].r * iso.rows[b].r) % 5, (iso.rows[a].s * iso.rows[b].s) % 6])
      }
    }
  })
  test("sin coprimos no es inyectiva: el núcleo es mcm·ℤ", () => {
    const iso = chineseIsomorphism(4, 6)
    assert.equal(iso.coprime, false)
    assert.equal(iso.idempotents, null)
    assert.equal(iso.imageSize, 12)
    assert.equal(new Set(iso.rows.map((row) => `${row.r},${row.s}`)).size, 12)
    const witness = iso.kernelWitness!
    assert.equal(witness, 12)
    assert.deepEqual([iso.rows[witness].r, iso.rows[witness].s], [0, 0])
    assert.equal(gcdN(4, 6), 2)
  })
})

suite("polinomios: lectura y texto", () => {
  test("sobre ℚ", () => {
    assert.equal(polyText(Q, q("x^3 - 2x + 1/2")), "x^3 - 2x + 1/2")
    assert.deepEqual(q("2x³ + x − 5").map(fractionText), ["-5", "1", "0", "2"])
    assert.deepEqual(q("X^2+X+1").map(fractionText), ["1", "1", "1"])
    assert.deepEqual(q("x + x + 3").map(fractionText), ["3", "2"])
    assert.deepEqual(q("0,5x^2").map(fractionText), ["0", "0", "1/2"])
  })
  test("sobre ℤ/p reduce los coeficientes", () => {
    assert.deepEqual(fp("x^2 + 7", 5), [2, 0, 1])
    assert.deepEqual(fp("-x + 3", 5), [3, 4])
    assert.deepEqual(fp("1/2 x", 5), [0, 3])
    assert.equal(parsePolynomial(modField(2), "1/2x", "f").ok, false)
  })
  test("rechaza lo que no es un polinomio", () => {
    for (const bad of ["", "x^", "2y", "x^100", "x**2 +", "1/0x"]) assert.equal(parsePolynomial(Q, bad, "f").ok, false, bad)
  })
})

suite("división y mcd", () => {
  test("f = q·g + r con grado de r menor que el de g, en ℚ y en ℤ/p", () => {
    const next = random(7)
    for (const p of [0, 2, 3, 5, 7, 11]) {
      for (let trial = 0; trial < 40; trial++) {
        const F = p === 0 ? (Q as never) : modField(p)
        const coefficient = () => (p === 0 ? fraction(next(11) - 5, next(4) + 1) : next(p))
        const build = (degree: number) => trimP(F as never, Array.from({ length: degree + 1 }, coefficient) as never[])
        const f = build(next(7)) as never[]
        const g = build(next(4)) as never[]
        if (!g.length) continue
        const { quotient, remainder } = divmodP(F as never, f, g)
        assert.ok(remainder.length < g.length)
        assert.deepEqual(addP(F as never, mulP(F as never, quotient, g), remainder), trimP(F as never, f))
      }
    }
  })
  test("mcd de x⁴ + x³ − 2x − 2 y x² − 1 es x + 1, con la identidad de Bézout", () => {
    const f = q("x^4 + x^3 - 2x - 2")
    const g = q("x^2 - 1")
    const r = gcdExtP(Q, f, g)
    assert.equal(polyText(Q, r.gcd), "x + 1")
    assert.deepEqual(addP(Q, mulP(Q, r.u, f), mulP(Q, r.v, g)), r.gcd)
  })
  test("la identidad de Bézout se cumple siempre (ℚ y ℤ/p) y el mcd divide a los dos", () => {
    const next = random(11)
    for (const p of [0, 2, 3, 5, 13]) {
      const F = p === 0 ? (Q as never) : modField(p)
      const coefficient = () => (p === 0 ? fraction(next(9) - 4, next(3) + 1) : next(p))
      for (let trial = 0; trial < 40; trial++) {
        const build = (degree: number) => trimP(F as never, Array.from({ length: degree + 1 }, coefficient) as never[]) as never[]
        const a = build(next(6))
        const b = build(next(5))
        const r = gcdExtP(F as never, a, b)
        assert.deepEqual(addP(F as never, mulP(F as never, r.u, a), mulP(F as never, r.v, b)), r.gcd)
        if (r.gcd.length) {
          assert.equal(divmodP(F as never, a, r.gcd).remainder.length, 0)
          assert.equal(divmodP(F as never, b, r.gcd).remainder.length, 0)
        }
      }
    }
  })
})

suite("𝔽ₚ[X]: raíces, factorización e irreducibles", () => {
  test("las raíces coinciden con probar los p valores", () => {
    const next = random(3)
    for (const p of [2, 3, 5, 7]) {
      const F = modField(p)
      for (let trial = 0; trial < 30; trial++) {
        const f = trimP(F, Array.from({ length: next(6) + 2 }, () => next(p)))
        if (!f.length) continue
        const brute = Array.from({ length: p }, (_, x) => x).filter((x) => evalP(F, f, x) === 0)
        assert.deepEqual(rootsFp(f, p).roots.map((r) => r.root), brute)
      }
    }
  })
  test("multiplicidades: (x − 1)³(x − 2) en 𝔽₅", () => {
    const F = modField(5)
    let f = [1]
    for (const root of [1, 1, 1, 2]) f = mulP(F, f, [5 - root, 1])
    assert.deepEqual(rootsFp(f, 5).roots, [{ root: 1, multiplicity: 3 }, { root: 2, multiplicity: 1 }])
  })
  test("el producto de los factores devuelve el polinomio", () => {
    const next = random(5)
    for (const p of [2, 3, 5, 7]) {
      const F = modField(p)
      for (let trial = 0; trial < 40; trial++) {
        const f = trimP(F, Array.from({ length: next(6) + 2 }, () => next(p)))
        if (f.length < 2) continue
        const result = factorFp(f, p)
        assert.ok(result.ok)
        let product = [result.value.lead]
        for (const factor of result.value.factors) for (let i = 0; i < factor.multiplicity; i++) product = mulP(F, product, factor.poly)
        assert.deepEqual(product, f)
        // Cada factor es irreducible: no tiene divisores propios de grado ≤ la mitad.
        for (const factor of result.value.factors) {
          const sub = factorFp(factor.poly, p)
          assert.ok(sub.ok && sub.value.factors.length === 1 && sub.value.factors[0].multiplicity === 1)
        }
      }
    }
  })
  test("el número de mónicos irreducibles de cada grado es el de la fórmula de Gauss", () => {
    const mobius = (n: number) => {
      const factors = factorize(n)
      return factors.some((f) => f.e > 1) ? 0 : factors.length % 2 ? -1 : 1
    }
    const gauss = (p: number, n: number) => divisors(n).reduce((total, d) => total + mobius(d) * p ** (n / d), 0) / n
    for (const [p, maxDegree] of [[2, 6], [3, 4], [5, 3], [7, 3]] as const) {
      for (let n = 2; n <= maxDegree; n++) {
        let count = 0
        for (let index = 0; index < p ** n; index++) {
          const f = [...Array.from({ length: n }, (_, i) => Math.floor(index / p ** i) % p), 1]
          const result = factorFp(f, p)
          assert.ok(result.ok)
          if (result.value.factors.length === 1 && result.value.factors[0].multiplicity === 1) count++
        }
        assert.equal(count, gauss(p, n), `p=${p}, grado ${n}`)
      }
    }
  })
  test("rechaza lo que la fuerza bruta no aguanta", () => {
    const result = factorFp([1, ...Array.from({ length: 11 }, () => 0), 1], 997)
    assert.equal(result.ok, false)
  })
})

suite("𝔽ₚ[X]/(f)", () => {
  test("𝔽₂[X]/(x² + x + 1) es un cuerpo de 4 elementos y x⁻¹ = x + 1", () => {
    const result = quotientRing(fp("x^2 + x + 1", 2), 2)
    assert.ok(result.ok)
    assert.equal(result.value.elements.length, 4)
    assert.equal(result.value.isField, true)
    assert.equal(result.value.irreducible, true)
    const x = result.value.elements.find((e) => e.poly.length === 2 && e.poly[0] === 0)!
    assert.deepEqual(x.inverse, [1, 1])
  })
  test("cuerpo si y solo si f es irreducible; con f reducible hay (p−1)² unidades en x² − 1", () => {
    const field = quotientRing(fp("x^2 + 1", 3), 3)
    assert.ok(field.ok && field.value.isField && field.value.units === 8)
    const ring = quotientRing(fp("x^2 - 1", 3), 3)
    assert.ok(ring.ok && !ring.value.isField && ring.value.units === 4 && !ring.value.irreducible)
  })
  test("cada inverso multiplica a 1 módulo f", () => {
    for (const [text, p] of [["x^3 + x + 1", 2], ["x^2 + 2", 5], ["x^3 + 2x + 1", 3]] as const) {
      const F = modField(p)
      const f = fp(text, p)
      const result = quotientRing(f, p)
      assert.ok(result.ok)
      for (const element of result.value.elements) {
        if (!element.inverse) continue
        assert.deepEqual(divmodP(F, mulP(F, element.poly, element.inverse), f).remainder, [1])
      }
    }
  })
  test("el máximo de elementos", () => {
    assert.equal(quotientRing(fp("x^10", 3), 3).ok, false)
  })
})

suite("ℚ[X]: irreducibilidad", () => {
  test("raíces racionales de (2x − 1)(3x + 2)(x − 5) = 6x³ − 29x² − 7x + 10", () => {
    const result = rationalRoots(q("6x^3 - 29x^2 - 7x + 10"))
    assert.ok(result.ok)
    assert.deepEqual(result.value.roots.map((r) => fractionText(r.root)), ["-2/3", "1/2", "5"])
    assert.equal(result.value.cofactor.length, 1)
  })
  test("raíz cero y multiplicidades", () => {
    const result = rationalRoots(q("x^5 - 2x^4 + x^3"))
    assert.ok(result.ok)
    assert.deepEqual(result.value.roots.map((r) => [fractionText(r.root), r.multiplicity]), [["0", 3], ["1", 2]])
  })
  test("parte primitiva", () => {
    assert.deepEqual(primitivePart(q("1/2x^2 - 3/2")), [BigInt(-3), BigInt(0), BigInt(1)])
    assert.deepEqual(primitivePart(q("-4x^2 + 6")), [BigInt(-3), BigInt(0), BigInt(2)])
  })
  test("desplazamiento de Taylor", () => {
    assert.deepEqual(taylorShift([BigInt(0), BigInt(0), BigInt(1)], 1), [BigInt(1), BigInt(2), BigInt(1)])
    // (x + 1)⁴ + 1 = x⁴ + 4x³ + 6x² + 4x + 2.
    assert.deepEqual(taylorShift([BigInt(1), BigInt(0), BigInt(0), BigInt(0), BigInt(1)], 1), [2, 4, 6, 4, 1].map(BigInt))
  })
  test("Eisenstein directo y tras desplazar x → x + 1", () => {
    assert.deepEqual(eisenstein([BigInt(2), BigInt(4), BigInt(0), BigInt(0), BigInt(1)]), { prime: 2, shift: 0 })
    assert.deepEqual(eisenstein([BigInt(1), BigInt(0), BigInt(0), BigInt(0), BigInt(1)]), { prime: 2, shift: 1 })
    // x² + 1 → (x + 1)² + 1 = x² + 2x + 2.
    assert.deepEqual(eisenstein([BigInt(1), BigInt(0), BigInt(1)]), { prime: 2, shift: 1 })
    assert.equal(eisenstein([BigInt(4), BigInt(0), BigInt(0), BigInt(0), BigInt(1)]), null)
  })
  const verdict = (text: string) => irreducibilityQ(q(text)).verdict
  test("grado 2 y 3: irreducible si y solo si no hay raíces racionales", () => {
    assert.equal(verdict("x^2 + 1"), "irreducible")
    assert.equal(verdict("x^3 - 2"), "irreducible")
    assert.equal(verdict("x^2 - 4"), "reducible")
    assert.equal(verdict("x^3 - 3x + 2"), "reducible")
    assert.equal(verdict("x"), "irreducible")
    assert.equal(verdict("7"), "constant")
  })
  test("grado 4: Eisenstein, reducción módulo p y el caso no concluyente", () => {
    const eis = irreducibilityQ(q("x^4 + 1"))
    assert.equal(eis.verdict, "irreducible")
    assert.deepEqual(eis.eisenstein, { prime: 2, shift: 1 })
    const reduction = irreducibilityQ(q("x^4 + x + 1"))
    assert.equal(reduction.verdict, "irreducible")
    assert.equal(reduction.reduction, 2)
    // x⁴ + 4 = (x² + 2x + 2)(x² − 2x + 2): sin raíces racionales y reducible módulo todo primo.
    assert.equal(verdict("x^4 + 4"), "unknown")
    const reducible = irreducibilityQ(q("x^4 - 1"))
    assert.equal(reducible.verdict, "reducible")
    assert.equal(polyText(Q, reducible.cofactor), "x^2 + 1")
  })
  test("coherente con la factorización módulo p: si f mod p es irreducible del mismo grado, f no tiene raíces racionales", () => {
    const next = random(21)
    for (let trial = 0; trial < 60; trial++) {
      const coefficients: Fraction[] = Array.from({ length: 4 + next(2) }, () => fraction(next(9) - 4))
      const f = trimP(Q, [...coefficients, fraction(1 + next(3))])
      const result = irreducibilityQ(f)
      if (result.verdict === "irreducible") assert.equal(result.roots.length, 0)
      if (result.verdict === "reducible") assert.ok(result.roots.length > 0)
      assert.equal(degP(Q, f), result.degree)
    }
  })
})

// ---------------------------------------------------------------------------------------------------------------

const matrixFrom = (n: number, pairs: [number, number][]): Matrix => {
  const m = emptyMatrix(n)
  for (const [i, j] of pairs) m[i][j] = true
  return m
}

// Todas las relaciones sobre n elementos (2^(n²)).
function* allRelations(n: number): Generator<Matrix> {
  for (let bits = 0; bits < 2 ** (n * n); bits++) yield Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => Boolean((bits >> (i * n + j)) & 1)))
}

suite("relaciones", () => {
  test("lectura de pares y de la matriz", () => {
    const elements = parseElements("1 2, 3;4")
    assert.ok(elements.ok)
    assert.deepEqual(elements.value, ["1", "2", "3", "4"])
    const pairs = parsePairs("(1, 2) 2~3, (4,4) 3→1", elements.value)
    assert.ok(pairs.ok)
    assert.deepEqual(pairs.value, matrixFrom(4, [[0, 1], [1, 2], [3, 3], [2, 0]]))
    assert.equal(parsePairs("(1, 9)", elements.value).ok, false)
    assert.equal(parsePairs("(1, 2) basura", elements.value).ok, false)
    assert.equal(parseElements("a b a").ok, false)
    assert.equal(parseMatrix("1 0\n0 1", 2).ok, true)
    assert.equal(parseMatrix("1 0\n0 2", 2).ok, false)
    assert.equal(parseMatrix("1 0", 2).ok, false)
  })
  test("propiedades frente a la definición, sobre todas las relaciones de 3 elementos", () => {
    for (const m of allRelations(3)) {
      const p = properties(m)
      const r = [0, 1, 2]
      assert.equal(p.reflexive.holds, r.every((i) => m[i][i]))
      assert.equal(p.symmetric.holds, r.every((i) => r.every((j) => !m[i][j] || m[j][i])))
      assert.equal(p.antisymmetric.holds, r.every((i) => r.every((j) => i === j || !m[i][j] || !m[j][i])))
      assert.equal(p.transitive.holds, r.every((i) => r.every((j) => r.every((k) => !(m[i][j] && m[j][k]) || m[i][k]))))
    }
  })
  test("hay tantas relaciones de equivalencia como números de Bell (1, 2, 5, 15)", () => {
    for (const [n, bell] of [[1, 1], [2, 2], [3, 5], [4, 15]] as const) {
      let count = 0
      for (const m of allRelations(n)) if (properties(m).isEquivalence) count++
      assert.equal(count, bell, `n = ${n}`)
    }
  })
  test("la clausura de equivalencia coincide con las componentes conexas (union-find)", () => {
    const next = random(9)
    for (let trial = 0; trial < 200; trial++) {
      const n = 2 + next(7)
      const m = emptyMatrix(n)
      for (let k = next(n + 2); k > 0; k--) m[next(n)][next(n)] = true
      const parent = Array.from({ length: n }, (_, i) => i)
      const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])))
      m.forEach((row, i) => row.forEach((cell, j) => cell && (parent[find(i)] = find(j))))
      const closure = equivalenceClosure(m)
      assert.ok(properties(closure.matrix).isEquivalence)
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) assert.equal(closure.matrix[i][j], find(i) === find(j))
      // Contiene a R, y cada paso solo añade pares.
      m.forEach((row, i) => row.forEach((cell, j) => cell && assert.ok(closure.matrix[i][j])))
      // Una relación que ya es de equivalencia no cambia.
      if (properties(m).isEquivalence) assert.deepEqual(closure.matrix, m)
    }
  })
  test("las clases forman una partición y el cociente tiene tantas como componentes", () => {
    const m = equivalenceClosure(matrixFrom(6, [[0, 1], [1, 2], [3, 4]])).matrix
    const classes = classesOf(m)
    assert.deepEqual(classes, [[0, 1, 2], [3, 4], [5]])
    assert.deepEqual(classes.flat().sort(), [0, 1, 2, 3, 4, 5])
  })
  test("contraejemplos: lo que falta para ser transitiva", () => {
    const p = properties(matrixFrom(3, [[0, 1], [1, 2]]))
    assert.deepEqual(p.transitive.missing, [{ pair: [0, 2], via: 1 }])
    assert.deepEqual(p.symmetric.missing, [[1, 0], [2, 1]])
    assert.equal(p.reflexive.missing.length, 3)
    assert.equal(p.antisymmetric.holds, true)
  })
})
