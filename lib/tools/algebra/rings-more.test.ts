// Pruebas de los cuaterniones, ℤ[√n], el anillo grupo, los ideales de ℤ y K[X], los homomorfismos ℤ/nℤ → ℤ/mℤ y la
// localización. Las referencias salen de otra vía: la representación de ℍ por matrices complejas 2×2, la
// representación afín de los diedrales, ℚ[Cₙ] ≅ ℚ[x]/(xⁿ − 1), la búsqueda exhaustiva de homomorfismos y de
// clases de fracciones, los múltiplos comunes por enumeración y las soluciones pequeñas de la ecuación de Pell.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { fraction, fractionText } from "./fraction.ts"
import {
  addElements,
  elementText,
  equalElements,
  identityElement,
  integers,
  inverseInZ,
  inverseModP,
  makeGroup,
  modCoefficients,
  mulElements,
  parseElement,
  powElement,
  rationalCoefficients,
  type GroupSpec,
} from "./group-ring.ts"
import { divides, gcdExt, generatorOf, idealOperations, integerDomain, lcm, membership, modularDomain, parseGenerators, rationalDomain, classify } from "./ideals.ts"
import { complementSet, fractionInLocalization, fractionsEqual, kernelOfLocalization, localizeZ, localizeZn, multiplicativeSet, type Generators } from "./localization.ts"
import { addP, divmodP, modField, mulP, parsePolynomial, rationals, trimP } from "./poly-ring.ts"
import {
  fundamentalUnit,
  EUCLIDEAN_N,
  checkN,
  divide,
  euclideanDivision,
  euclideanGcd,
  qConjugate,
  qEquals,
  qMul,
  qNorm,
  quad,
  quadText,
  unitInverse,
  type Quad,
} from "./quadratic.ts"
import { BASIS_TABLE, isIntegral, parseQuaternion, q, qAdd, qCommutator, qConjugate as hConjugate, qInverse, qMul as hMul, qNormSquared, qPow, quaternionText, qEquals as hEquals, QONE, type Quaternion } from "./quaternion.ts"
import { correspondence, ringHoms } from "./zn-homs.ts"
import { divisors, gcdN } from "./zn.ts"

// Generador pseudoaleatorio fijo (LCG) para que los tests sean deterministas.
function random(seed: number) {
  let state = seed
  return (limit: number) => {
    state = (state * 1103515245 + 12345) % 2147483648
    return Math.floor((state / 2147483648) * limit)
  }
}

// ---------------------------------------------------------------------------------------------------------------
suite("cuaterniones de Hamilton", () => {
  // Referencia: q = a + bi + cj + dk ↦ [[a+bi, c+di], [−c+di, a−bi]] es un homomorfismo inyectivo de ℍ en M₂(ℂ).
  type Complex = [number, number]
  const cMul = (x: Complex, y: Complex): Complex => [x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0]]
  const cAdd = (x: Complex, y: Complex): Complex => [x[0] + y[0], x[1] + y[1]]
  type Matrix = [[Complex, Complex], [Complex, Complex]]
  const toMatrix = ([a, b, c, d]: number[]): Matrix => [
    [[a, b], [c, d]],
    [[-c, d], [a, -b]],
  ]
  const matMul = (x: Matrix, y: Matrix): Matrix => [
    [cAdd(cMul(x[0][0], y[0][0]), cMul(x[0][1], y[1][0])), cAdd(cMul(x[0][0], y[0][1]), cMul(x[0][1], y[1][1]))],
    [cAdd(cMul(x[1][0], y[0][0]), cMul(x[1][1], y[1][0])), cAdd(cMul(x[1][0], y[0][1]), cMul(x[1][1], y[1][1]))],
  ]
  const fromMatrix = (m: Matrix): number[] => [m[0][0][0], m[0][0][1], m[0][1][0], m[0][1][1]]
  const numbers = (a: Quaternion) => a.map((x) => Number(x.n) / Number(x.d))

  test("el producto coincide con el de matrices complejas 2×2", () => {
    const next = random(11)
    for (let t = 0; t < 200; t++) {
      const x = Array.from({ length: 4 }, () => next(21) - 10)
      const y = Array.from({ length: 4 }, () => next(21) - 10)
      const product = hMul(q(x[0], x[1], x[2], x[3]), q(y[0], y[1], y[2], y[3]))
      assert.deepEqual(numbers(product), fromMatrix(matMul(toMatrix(x), toMatrix(y))))
    }
  })

  test("tabla de la base: ij = k = −ji, i² = −1…", () => {
    const basis = [QONE, q(0, 1), q(0, 0, 1), q(0, 0, 0, 1)]
    const names = ["1", "i", "j", "k"]
    BASIS_TABLE.forEach((row, r) =>
      row.forEach((expected, c) => {
        const parsed = parseQuaternion(expected, "x")
        assert.ok(parsed.ok)
        assert.ok(hEquals(hMul(basis[r], basis[c]), parsed.value), `${names[r]}·${names[c]}`)
      }),
    )
  })

  test("q·q̄ = ‖q‖² = q̄·q y el inverso", () => {
    const next = random(5)
    for (let t = 0; t < 100; t++) {
      const a = q(next(15) - 7, next(15) - 7, next(15) - 7, next(15) - 7)
      const norm = qNormSquared(a)
      assert.ok(hEquals(hMul(a, hConjugate(a)), [norm, fraction(0), fraction(0), fraction(0)]))
      assert.ok(hEquals(hMul(hConjugate(a), a), hMul(a, hConjugate(a))))
      const inverse = qInverse(a)
      if (norm.n === BigInt(0)) assert.equal(inverse, null)
      else {
        assert.ok(inverse)
        assert.ok(hEquals(hMul(a, inverse as Quaternion), QONE))
        assert.ok(hEquals(hMul(inverse as Quaternion, a), QONE))
      }
    }
  })

  test("la norma es multiplicativa y ℍ no es conmutativo", () => {
    const a = q(1, 2, 3, 4)
    const b = q(2, -1, 0, 5)
    assert.deepEqual(qNormSquared(hMul(a, b)), fraction(qNormSquared(a).n * qNormSquared(b).n))
    assert.ok(!hEquals(hMul(a, b), hMul(b, a)))
    assert.ok(hEquals(qCommutator(q(0, 1), q(0, 0, 1)), q(0, 0, 0, 2)))
    assert.equal(quaternionText(qCommutator(a, a)), "0")
  })

  test("potencias y suma", () => {
    assert.equal(quaternionText(qPow(q(0, 1), 2) as Quaternion), "-1")
    assert.equal(quaternionText(qPow(q(0, 1), 4) as Quaternion), "1")
    const a = q(1, 1, 1, 1)
    assert.ok(hEquals(qPow(a, -1) as Quaternion, qInverse(a) as Quaternion))
    assert.ok(hEquals(qAdd(a, q(-1, -1, -1, -1)), q(0)))
    assert.equal(qPow(q(0), -1), null)
    assert.ok(isIntegral(a) && !isIntegral(qInverse(a) as Quaternion))
  })

  test("lectura y escritura", () => {
    const cases: [string, Quaternion][] = [
      ["1 + 2i - j + 3k", q(1, 2, -1, 3)],
      ["−k", q(0, 0, 0, -1)],
      ["3", q(3)],
      ["i + i", q(0, 2)],
      ["1/2 + 3/4j", [fraction(1, 2), fraction(0), fraction(3, 4), fraction(0)]],
      ["2.5i", [fraction(0), fraction(5, 2), fraction(0), fraction(0)]],
    ]
    for (const [text, expected] of cases) {
      const parsed = parseQuaternion(text, "q")
      assert.ok(parsed.ok, text)
      assert.ok(hEquals(parsed.value, expected), text)
    }
    assert.equal(quaternionText(q(1, 2, -1, 3)), "1 + 2i - j + 3k")
    assert.equal(quaternionText([fraction(1, 2), fraction(-1, 2), fraction(0), fraction(1)]), "1/2 - (1/2)i + k")
    assert.equal(parseQuaternion("1 + x", "q").ok, false)
    assert.equal(parseQuaternion("", "q").ok, false)
  })
})

// ---------------------------------------------------------------------------------------------------------------
suite("ℤ[√n]", () => {
  const next = random(23)
  const randomQuad = (limit: number): Quad => quad(next(2 * limit + 1) - limit, next(2 * limit + 1) - limit)

  test("la norma es multiplicativa y el producto, un homomorfismo", () => {
    for (const n of [-5, -3, -2, -1, 2, 3, 5, 6, 7, 10, 13]) {
      for (let t = 0; t < 40; t++) {
        const a = randomQuad(9)
        const b = randomQuad(9)
        assert.equal(qNorm(qMul(a, b, n), n), qNorm(a, n) * qNorm(b, n), `n = ${n}`)
        assert.equal(qNorm(qConjugate(a), n), qNorm(a, n))
      }
    }
  })

  test("unidades: N = ±1 y el inverso es ±ᾱ", () => {
    assert.ok(unitInverse(quad(2, 1), 3))
    assert.ok(qEquals(qMul(quad(2, 1), unitInverse(quad(2, 1), 3) as Quad, 3), quad(1)))
    assert.equal(unitInverse(quad(2, 0), 3), null)
    // Las unidades de ℤ[i] son ±1, ±i.
    const units: Quad[] = []
    for (let r = -3; r <= 3; r++) for (let s = -3; s <= 3; s++) if (unitInverse(quad(r, s), -1)) units.push(quad(r, s))
    assert.equal(units.length, 4)
    // Y las de ℤ[√−5] solo ±1.
    let count = 0
    for (let r = -9; r <= 9; r++) for (let s = -9; s <= 9; s++) if (unitInverse(quad(r, s), -5)) count++
    assert.equal(count, 2)
  })

  test("divisibilidad: α | β si y solo si existe γ con αγ = β (búsqueda exhaustiva)", () => {
    for (const n of [-1, -2, 5]) {
      for (let t = 0; t < 40; t++) {
        const alpha = randomQuad(4)
        const beta = randomQuad(8)
        if (alpha.r === BigInt(0) && alpha.s === BigInt(0)) continue
        const division = divide(beta, alpha, n)
        assert.ok(division)
        let found: Quad | null = null
        // N(γ) = N(β)/N(α): γ tiene coordenadas acotadas por √(|N(β)|) + algo; basta una caja holgada.
        for (let r = -40; r <= 40 && !found; r++) for (let s = -40; s <= 40; s++) if (qEquals(qMul(alpha, quad(r, s), n), beta)) found = quad(r, s)
        assert.equal(division.divides, found !== null, `n = ${n}`)
        if (found && division.quotient) assert.ok(qEquals(division.quotient, found))
      }
    }
    assert.equal(divide(quad(1), quad(0), -1), null)
  })

  test("división euclídea: N(resto) < N(divisor) y β = qα + r", () => {
    for (const n of EUCLIDEAN_N) {
      for (let t = 0; t < 200; t++) {
        const beta = randomQuad(60)
        const alpha = randomQuad(12)
        if (alpha.r === BigInt(0) && alpha.s === BigInt(0)) continue
        const result = euclideanDivision(beta, alpha, n)
        assert.ok(result)
        const rem = result.remainder
        assert.ok(qEquals(beta, { r: qMul(result.quotient, alpha, n).r + rem.r, s: qMul(result.quotient, alpha, n).s + rem.s }))
        const normRemainder = qNorm(rem, n)
        const normDivisor = qNorm(alpha, n)
        assert.ok((normRemainder < BigInt(0) ? -normRemainder : normRemainder) < (normDivisor < BigInt(0) ? -normDivisor : normDivisor), `n = ${n}`)
      }
    }
    assert.equal(euclideanDivision(quad(1, 1), quad(1, 1), 5), null)
  })

  test("mcd en ℤ[i]: divide a los dos y tiene la mayor norma entre los divisores comunes", () => {
    const pairs: [Quad, Quad][] = [
      [quad(11, 3), quad(1, 8)],
      [quad(5), quad(3, 4)],
      [quad(7, 1), quad(7, -1)],
      [quad(-12, 5), quad(6, 1)],
    ]
    for (const [a, b] of pairs) {
      const result = euclideanGcd(a, b, -1)
      assert.ok(result)
      const g = result.gcd
      assert.ok(divide(a, g, -1)?.divides && divide(b, g, -1)?.divides)
      let best = BigInt(0)
      for (let r = -14; r <= 14; r++) {
        for (let s = -14; s <= 14; s++) {
          const d = quad(r, s)
          if ((r === 0 && s === 0) || !divide(a, d, -1)?.divides || !divide(b, d, -1)?.divides) continue
          if (qNorm(d, -1) > best) best = qNorm(d, -1)
        }
      }
      assert.equal(qNorm(g, -1), best)
    }
    // (3 + 4i) = (2 + i)² y 5 = (2 + i)(2 − i): su mcd es 2 + i, salvo unidad.
    assert.equal(qNorm(euclideanGcd(quad(5), quad(3, 4), -1)?.gcd as Quad, -1), BigInt(5))
  })

  test("unidad fundamental por fracciones continuas = la menor solución de r² − n s² = ±1", () => {
    const known: [number, string, number][] = [
      [2, "1 + √2", -1],
      [3, "2 + √3", 1],
      [5, "2 + √5", -1],
      [6, "5 + 2√6", 1],
      [7, "8 + 3√7", 1],
      [13, "18 + 5√13", -1],
      [61, "29718 + 3805√61", -1],
    ]
    for (const [n, text, norm] of known) {
      const result = fundamentalUnit(n)
      assert.ok(result, `n = ${n}`)
      assert.equal(quadText(result.unit, n), text)
      assert.equal(result.norm, BigInt(norm))
    }
    // Contraste con la búsqueda de la menor s ≥ 1 con r² = n s² ± 1.
    for (let n = 2; n <= 80; n++) {
      if (Math.round(Math.sqrt(n)) ** 2 === n) continue
      const result = fundamentalUnit(n)
      assert.ok(result)
      let found: [number, number] | null = null
      for (let s = 1; s <= 400000 && !found; s++) {
        for (const delta of [-1, 1]) {
          const target = n * s * s + delta
          const r = Math.round(Math.sqrt(target))
          if (r * r === target) {
            found = [r, s]
            break
          }
        }
      }
      if (found) assert.deepEqual([Number(result.unit.r), Number(result.unit.s)], found, `n = ${n}`)
      else assert.ok(result.unit.s > BigInt(400000), `n = ${n}`)
    }
    assert.equal(fundamentalUnit(9), null)
    assert.equal(fundamentalUnit(-3), null)
  })

  test("n válido", () => {
    assert.equal(checkN(5), null)
    assert.ok(checkN(4))
    assert.ok(checkN(1))
    assert.ok(checkN(0))
    assert.equal(checkN(-1), null)
    assert.ok(checkN(2.5))
  })

  test("texto", () => {
    assert.equal(quadText(quad(3, 2), -1), "3 + 2i")
    assert.equal(quadText(quad(0, -1), 5), "-√5")
    assert.equal(quadText(quad(-4, -2), -5), "-4 - 2√(-5)")
  })
})

// ---------------------------------------------------------------------------------------------------------------
suite("anillo grupo", () => {
  const specs: GroupSpec[] = [{ kind: "cyclic", n: 5 }, { kind: "product", n: 2, m: 3 }, { kind: "dihedral", n: 3 }, { kind: "dihedral", n: 4 }, { kind: "quaternion" }]

  test("son grupos: neutro, inversos y asociatividad", () => {
    for (const spec of specs) {
      const G = makeGroup(spec)
      for (let a = 0; a < G.order; a++) {
        assert.equal(G.mul[0][a], a)
        assert.equal(G.mul[a][0], a)
        assert.equal(G.mul[a][G.inverse[a]], 0)
        for (let b = 0; b < G.order; b++) for (let c = 0; c < G.order; c++) assert.equal(G.mul[G.mul[a][b]][c], G.mul[a][G.mul[b][c]])
      }
    }
    assert.equal(makeGroup({ kind: "cyclic", n: 5 }).abelian, true)
    assert.equal(makeGroup({ kind: "dihedral", n: 3 }).abelian, false)
    assert.equal(makeGroup({ kind: "quaternion" }).abelian, false)
    assert.equal(makeGroup({ kind: "product", n: 2, m: 3 }).abelian, true)
  })

  test("Dₙ coincide con las aplicaciones afines x ↦ i + (−1)ʲ x de ℤ/n", () => {
    for (const n of [3, 4, 5, 6]) {
      const G = makeGroup({ kind: "dihedral", n })
      const apply = (e: number, x: number) => {
        const i = e % n
        const j = Math.floor(e / n)
        return (((i + (j === 0 ? x : -x)) % n) + n) % n
      }
      for (let a = 0; a < G.order; a++) for (let b = 0; b < G.order; b++) for (let x = 0; x < n; x++) assert.equal(apply(G.mul[a][b], x), apply(a, apply(b, x)))
    }
  })

  test("Q₈ coincide con las unidades ±1, ±i, ±j, ±k de ℍ", () => {
    const G = makeGroup({ kind: "quaternion" })
    // r = i, s = j: el elemento rⁱ sʲ ↦ iⁱ jʲ.
    const power = (u: Quaternion, k: number) => qPow(u, k) as Quaternion
    const image = (e: number) => hMul(power(q(0, 1), e % 4), power(q(0, 0, 1), Math.floor(e / 4)))
    for (let a = 0; a < G.order; a++) for (let b = 0; b < G.order; b++) assert.ok(hEquals(image(G.mul[a][b]), hMul(image(a), image(b))), `${G.label(a)}·${G.label(b)}`)
    const distinct = new Set(Array.from({ length: 8 }, (_, e) => quaternionText(image(e))))
    assert.equal(distinct.size, 8)
  })

  test("ℚ[Cₙ] ≅ ℚ[x]/(xⁿ − 1): el producto es el de polinomios módulo xⁿ − 1", () => {
    const next = random(9)
    for (const n of [2, 3, 4, 7]) {
      const G = makeGroup({ kind: "cyclic", n })
      const C = rationalCoefficients
      const modulus = (() => {
        const p = parsePolynomial(rationals, `x^${n} - 1`, "f")
        assert.ok(p.ok)
        return p.value
      })()
      for (let t = 0; t < 20; t++) {
        const a = Array.from({ length: n }, () => fraction(next(9) - 4))
        const b = Array.from({ length: n }, () => fraction(next(9) - 4))
        const reduced = divmodP(rationals, mulP(rationals, trimP(rationals, a), trimP(rationals, b)), modulus).remainder
        const expected = Array.from({ length: n }, (_, k) => reduced[k] ?? fraction(0))
        assert.ok(equalElements(C, mulElements(G, C, a, b), expected))
      }
    }
  })

  test("A[G] es asociativo, distributivo, con identidad 1_A·1_G, y conmuta solo si G es abeliano", () => {
    const next = random(77)
    for (const spec of specs) {
      const G = makeGroup(spec)
      for (const C of [integers, modCoefficients(6)] as never[]) {
        const make = () => Array.from({ length: G.order }, () => (C as typeof integers).parse(String(next(7) - 3)) ?? (C as typeof integers).zero)
        const a = make()
        const b = make()
        const c = make()
        const ring = C as typeof integers
        assert.ok(equalElements(ring, mulElements(G, ring, mulElements(G, ring, a, b), c), mulElements(G, ring, a, mulElements(G, ring, b, c))))
        assert.ok(equalElements(ring, mulElements(G, ring, a, addElements(ring, b, c)), addElements(ring, mulElements(G, ring, a, b), mulElements(G, ring, a, c))))
        assert.ok(equalElements(ring, mulElements(G, ring, identityElement(G, ring), a), a))
        assert.ok(equalElements(ring, mulElements(G, ring, a, identityElement(G, ring)), a))
      }
    }
    const D3 = makeGroup({ kind: "dihedral", n: 3 })
    const r = parseElement(D3, integers, "r", "a")
    const s = parseElement(D3, integers, "s", "b")
    assert.ok(r.ok && s.ok)
    assert.ok(!equalElements(integers, mulElements(D3, integers, r.value, s.value), mulElements(D3, integers, s.value, r.value)))
  })

  test("lectura: «sr» es r⁻¹s y los exponentes pueden ser negativos", () => {
    const D3 = makeGroup({ kind: "dihedral", n: 3 })
    const word = parseElement(D3, integers, "2sr - r^-1 s + 3", "a")
    assert.ok(word.ok)
    // sr = r²s (índice 2 + 3 = 5): 2 − 1 = 1 de coeficiente; el 3 va en la identidad.
    assert.equal(elementText(D3, integers, word.value), "3 + r^2s")
    assert.equal(parseElement(D3, integers, "t", "a").ok, false)
    assert.equal(parseElement(D3, integers, "1/2 r", "a").ok, false)
    const Q = parseElement(D3, rationalCoefficients, "1/2 r", "a")
    assert.ok(Q.ok)
    assert.equal(elementText(D3, rationalCoefficients, Q.value), "1/2r")
    const C = makeGroup({ kind: "cyclic", n: 4 })
    const mod = parseElement(C, modCoefficients(5), "-g + 7", "a")
    assert.ok(mod.ok)
    assert.equal(elementText(C, modCoefficients(5), mod.value), "2 + 4g")
  })

  test("inverso: a·x = 1 = x·a; cuentas de unidades de 𝔽₂[C₂] y 𝔽₂[C₃]", () => {
    const C2 = makeGroup({ kind: "cyclic", n: 2 })
    const F2 = modCoefficients(2)
    let units2 = 0
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) if (inverseModP(C2, [a, b], 2).status === "inverse") units2++
    assert.equal(units2, 2)
    const C3 = makeGroup({ kind: "cyclic", n: 3 })
    let units3 = 0
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) if (inverseModP(C3, [a, b, c], 2).status === "inverse") units3++
    assert.equal(units3, 3)
    assert.ok(F2)
    // ℚ[D₃]: el inverso de 1 + r es de dos lados y el de 1 − r no existe (r³ = 1, es divisor de cero con la suma 1 + r + r²).
    const D3 = makeGroup({ kind: "dihedral", n: 3 })
    const a = parseElement(D3, integers, "2 + r + s", "a")
    assert.ok(a.ok)
    const result = inverseInZ(D3, a.value)
    assert.ok(result.status === "inverse" || result.status === "rational-only")
    assert.ok(equalElements(integers, mulElements(D3, integers, a.value, result.inverse), identityElement(D3, integers)))
    assert.ok(equalElements(integers, mulElements(D3, integers, result.inverse, a.value), identityElement(D3, integers)))
    const zeroDivisor = parseElement(D3, integers, "1 + r + r^2", "a")
    assert.ok(zeroDivisor.ok)
    assert.equal(inverseInZ(D3, zeroDivisor.value).status, "none")
    // En ℤ[C₂], 1 + g no es unidad pero 1·g sí; 2 + g es invertible en ℚ[C₂] y no en ℤ[C₂].
    const Z2 = makeGroup({ kind: "cyclic", n: 2 })
    const element = (text: string) => {
      const parsed = parseElement(Z2, integers, text, "a")
      assert.ok(parsed.ok)
      return parsed.value
    }
    assert.equal(inverseInZ(Z2, element("g")).status, "inverse")
    assert.equal(inverseInZ(Z2, element("2 + g")).status, "rational-only")
  })

  test("potencias", () => {
    const C = makeGroup({ kind: "cyclic", n: 3 })
    const a = parseElement(C, integers, "1 + g", "a")
    assert.ok(a.ok)
    assert.equal(elementText(C, integers, powElement(C, integers, a.value, 3)), "2 + 3g + 3g^2")
  })
})

// ---------------------------------------------------------------------------------------------------------------
suite("ideales de ℤ y K[X]", () => {
  const Z = integerDomain
  const generator = (values: number[]) => generatorOf(Z, values.map(BigInt)).generator

  test("(a₁,…,aₙ) = (mcd) y las operaciones de la proposición", () => {
    assert.equal(generator([12, 18]), BigInt(6))
    assert.equal(generator([0, 0]), BigInt(0))
    assert.equal(generator([-8]), BigInt(8))
    const ops = idealOperations(Z, BigInt(12), BigInt(18))
    assert.equal(ops.sum.gcd, BigInt(6))
    assert.equal(ops.sum.u * BigInt(12) + ops.sum.v * BigInt(18), BigInt(6))
    assert.equal(ops.intersection, BigInt(36))
    assert.equal(ops.product, BigInt(216))
    assert.equal(ops.colonIJ, BigInt(2))
    assert.equal(ops.colonJI, BigInt(3))
    assert.deepEqual(ops.radicalI, { value: BigInt(6) })
    assert.equal(ops.comaximal, false)
    assert.equal(idealOperations(Z, BigInt(8), BigInt(15)).comaximal, true)
    assert.equal(idealOperations(Z, BigInt(6), BigInt(12)).inclusion, "j-in-i")
    assert.equal(idealOperations(Z, BigInt(6), BigInt(6)).inclusion, "equal")
    assert.equal(idealOperations(Z, BigInt(4), BigInt(6)).inclusion, "none")
  })

  test("en ℤ coincide con la enumeración de conjuntos: suma, intersección y cociente", () => {
    const next = random(3)
    for (let t = 0; t < 60; t++) {
      const a = next(40) + 1
      const b = next(40) + 1
      const ops = idealOperations(Z, BigInt(a), BigInt(b))
      // (a) + (b): el menor positivo de ax + by.
      let smallest = Infinity
      for (let x = -60; x <= 60; x++) for (let y = -60; y <= 60; y++) {
        const value = a * x + b * y
        if (value > 0 && value < smallest) smallest = value
      }
      assert.equal(Number(ops.sum.gcd), smallest)
      // (a) ∩ (b): el menor múltiplo común positivo.
      let common = 1
      while (common % a || common % b) common++
      assert.equal(Number(ops.intersection), common)
      // (a : b) = {x : xb ∈ (a)}: el menor x positivo.
      let x = 1
      while ((x * b) % a) x++
      assert.equal(Number(ops.colonIJ), x)
      assert.equal(Number(ops.product), a * b)
    }
  })

  test("casos con el ideal cero", () => {
    const zero = BigInt(0)
    const ops = idealOperations(Z, zero, BigInt(6))
    assert.equal(ops.sum.gcd, BigInt(6))
    assert.equal(ops.intersection, zero)
    assert.equal(ops.product, zero)
    assert.equal(ops.colonIJ, zero)
    assert.equal(ops.colonJI, BigInt(1))
    const both = idealOperations(Z, zero, zero)
    assert.equal(both.sum.gcd, zero)
    assert.equal(both.colonIJ, BigInt(1))
    assert.equal(lcm(Z, BigInt(4), zero), zero)
  })

  test("pertenencia, radical y clasificación en ℤ", () => {
    assert.deepEqual(membership(Z, BigInt(6), BigInt(-42)), { member: true, cofactor: BigInt(-7) })
    assert.equal(membership(Z, BigInt(6), BigInt(10)).member, false)
    assert.equal(membership(Z, BigInt(0), BigInt(0)).member, true)
    assert.equal(membership(Z, BigInt(0), BigInt(3)).member, false)
    assert.deepEqual(Z.radical(BigInt(360)), { value: BigInt(30) })
    assert.deepEqual(Z.radical(BigInt(1)), { value: BigInt(1) })
    assert.equal(classify(Z, BigInt(7)).kind, "maximal")
    assert.equal(classify(Z, BigInt(12)).kind, "none")
    assert.equal(classify(Z, BigInt(0)).kind, "zero")
    assert.equal(classify(Z, BigInt(1)).kind, "total")
    assert.equal(divides(Z, BigInt(0), BigInt(0)), true)
  })

  test("Bézout con signo y lectura de generadores", () => {
    const r = gcdExt(Z, BigInt(-12), BigInt(18))
    assert.equal(r.gcd, BigInt(6))
    assert.equal(r.u * BigInt(-12) + r.v * BigInt(18), BigInt(6))
    const list = parseGenerators(Z, "12, 18; 30", "I")
    assert.ok(list.ok)
    assert.equal(list.value.length, 3)
    assert.equal(parseGenerators(Z, "", "I").ok, false)
    assert.equal(parseGenerators(Z, "12, a", "I").ok, false)
  })

  const poly = <T>(D: { parse(text: string, name: string): { ok: boolean; value?: unknown } }, text: string) => {
    const parsed = D.parse(text, "f")
    assert.ok(parsed.ok, text)
    return parsed.value as T
  }

  test("ℚ[X]: mcd, mcm, producto y radical", () => {
    const Qx = rationalDomain
    const a = Qx.normalize(poly(Qx, "x^2 - 1"))
    const b = Qx.normalize(poly(Qx, "x^2 + 2x + 1"))
    const ops = idealOperations(Qx, a, b)
    assert.equal(Qx.text(ops.sum.gcd), "x + 1")
    assert.equal(Qx.text(ops.intersection), "x^3 + x^2 - x - 1")
    assert.equal(Qx.text(ops.product), "x^4 + 2x^3 - 2x - 1")
    assert.equal(Qx.text(ops.colonIJ), "x - 1")
    // u·a + v·b = mcd
    const bezout = addP(rationals, mulP(rationals, ops.sum.u, a), mulP(rationals, ops.sum.v, b))
    assert.equal(Qx.text(bezout), "x + 1")
    // Radical de (x² − 1)²(x + 2) = (x² − 1)(x + 2).
    const f = Qx.normalize(poly(Qx, "x^5 + 2x^4 - 2x^3 - 4x^2 + x + 2"))
    const radical = Qx.radical(f)
    assert.ok("value" in radical)
    assert.equal(Qx.text(radical.value), "x^3 + 2x^2 - x - 2")
    assert.equal(classify(Qx, poly(Qx, "x^2 + 1")).kind, "maximal")
    assert.equal(classify(Qx, poly(Qx, "x^2 - 1")).kind, "none")
    assert.equal(classify(Qx, poly(Qx, "3")).kind, "total")
  })

  test("𝔽₂[X]: la intersección y la suma coinciden con la enumeración de todos los polinomios de grado ≤ 5", () => {
    const F2 = modField(2)
    const F2x = modularDomain(2)
    const trim = (c: number[]) => trimP(F2, c)
    const all: number[][] = []
    for (let mask = 0; mask < 64; mask++) all.push(trim(Array.from({ length: 6 }, (_, k) => (mask >> k) & 1)))
    const monics = all.filter((c) => c.length)
    const next = random(41)
    for (let t = 0; t < 40; t++) {
      const a = monics[next(monics.length)]
      const b = monics[next(monics.length)]
      const ops = idealOperations(F2x, a, b)
      // Los elementos de (a) + (b) con cofactores de grado ≤ 5 (los de grado ≤ 5 del ideal suma están todos ahí).
      const sums = new Set<string>()
      for (const u of all) for (const v of all) sums.add(addP(F2, mulP(F2, u, a), mulP(F2, v, b)).join(""))
      for (const x of all) {
        assert.equal(divides(F2x, ops.intersection, x), divides(F2x, a, x) && divides(F2x, b, x))
        // x ∈ (a) + (b) ⇔ el mcd lo divide.
        assert.equal(divides(F2x, ops.sum.gcd, x), sums.has(x.join("")))
      }
      assert.deepEqual(addP(F2, mulP(F2, ops.sum.u, a), mulP(F2, ops.sum.v, b)), trim(ops.sum.gcd))
    }
  })

  test("𝔽₃[X]: radical = producto de los irreducibles distintos", () => {
    const F3x = modularDomain(3)
    const f = F3x.normalize(poly(F3x, "x^7 + 2x^5 + x^4 + x^3 + 2x^2 + 1"))
    const radical = F3x.radical(f)
    assert.ok("value" in radical)
    // f = (x+1)^3 (x²+1)² en 𝔽₃[X]; su radical (x+1)(x²+1) = x³ + x² + x + 1.
    assert.equal(F3x.text(radical.value), "x^3 + x^2 + x + 1")
    assert.equal(classify(F3x, poly(F3x, "x^2 + 1")).kind, "maximal")
    assert.equal(classify(F3x, poly(F3x, "x^2 + 2")).kind, "none")
  })
})

// ---------------------------------------------------------------------------------------------------------------
suite("homomorfismos ℤ/nℤ → ℤ/mℤ", () => {
  test("coinciden con todas las aplicaciones aditivas y multiplicativas (búsqueda exhaustiva, n y m ≤ 6)", () => {
    for (let n = 1; n <= 6; n++) {
      for (let m = 1; m <= 6; m++) {
        // Todas las aplicaciones f: ℤ/n → ℤ/m: m^n.
        const maps: number[][] = []
        const total = m ** n
        for (let code = 0; code < total; code++) {
          const f: number[] = []
          let rest = code
          for (let x = 0; x < n; x++) {
            f.push(rest % m)
            rest = Math.floor(rest / m)
          }
          let ok = true
          for (let x = 0; x < n && ok; x++) for (let y = 0; y < n && ok; y++) {
            if (f[(x + y) % n] !== (f[x] + f[y]) % m) ok = false
            if (f[(x * y) % n] !== (f[x] * f[y]) % m) ok = false
          }
          if (ok) maps.push(f)
        }
        const result = ringHoms(n, m)
        assert.equal(result.homs.length, maps.length, `n = ${n}, m = ${m}`)
        assert.deepEqual(result.homs.map((h) => h.values).sort(), maps.sort(), `n = ${n}, m = ${m}`)
      }
    }
  })

  test("2^r homomorfismos, núcleo, imagen y primer teorema de isomorfía", () => {
    for (let n = 1; n <= 48; n++) {
      for (let m = 1; m <= 48; m++) {
        const result = ringHoms(n, m)
        assert.equal(result.homs.length, result.predicted, `n = ${n}, m = ${m}`)
        assert.equal(result.unitalCount, m === 1 || n % m === 0 ? 1 : 0)
        for (const hom of result.homs) {
          const kernel = hom.values.map((v, x) => (v === 0 ? x : -1)).filter((x) => x >= 0)
          const image = [...new Set(hom.values)].sort((a, b) => a - b)
          assert.equal(kernel.length, hom.kernelSize)
          assert.deepEqual(kernel, Array.from({ length: hom.kernelSize }, (_, t) => t * hom.kernelGenerator).filter((x) => x < n))
          assert.equal(image.length, hom.imageSize)
          assert.equal(n / hom.kernelSize, hom.imageSize)
          assert.equal(hom.injective, kernel.length === 1)
          assert.equal(hom.surjective, image.length === m)
          // La imagen es el subanillo ⟨e⟩: los múltiplos de mcd(e, m).
          assert.deepEqual(image, divisors(m).includes(hom.imageGenerator) ? Array.from({ length: hom.imageSize }, (_, t) => t * hom.imageGenerator) : [])
        }
      }
    }
  })

  test("ℤ/12 → ℤ/6: tres homomorfismos no nulos y la correspondencia de ideales", () => {
    const result = ringHoms(12, 6)
    assert.deepEqual(result.homs.map((h) => h.e), [0, 1, 3, 4])
    assert.equal(result.unitalCount, 1)
    const unital = result.homs.find((h) => h.unital)
    assert.ok(unital)
    assert.equal(unital.kernelGenerator, 6)
    const table = correspondence(12, unital, 6)
    assert.deepEqual(table.map((row) => row.d), [1, 2, 3, 6])
    // f((d)) = (d) en ℤ/6ℤ: el ideal (d) de ℤ/12ℤ y el de ℤ/6ℤ con el mismo generador.
    assert.deepEqual(table.map((row) => row.imageIdeal), [1, 2, 3, 6])
    assert.equal(ringHoms(5, 3).homs.length, 1)
    assert.equal(ringHoms(7, 7).homs.length, 2)
  })
})

// ---------------------------------------------------------------------------------------------------------------
suite("localización", () => {
  // Contraste: el número de clases de fracciones (a, s) ∈ A × S bajo la relación ∃t: t(as' − a's) = 0 es |AS⁻¹| = d.
  function classCount(n: number, set: number[]): number {
    const pairs: [number, number][] = []
    for (let a = 0; a < n; a++) for (const s of set) pairs.push([a, s])
    const parent = pairs.map((_, i) => i)
    const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])))
    for (let i = 0; i < pairs.length; i++) for (let j = i + 1; j < pairs.length; j++) {
      const [a, s] = pairs[i]
      const [a2, s2] = pairs[j]
      if (fractionsEqual(n, set, a, s, a2, s2).equal) parent[find(i)] = find(j)
    }
    return new Set(pairs.map((_, i) => find(i))).size
  }

  test("ℤ/nℤ: |AS⁻¹| = d, el núcleo es (d) y primos que sobreviven (búsqueda exhaustiva)", () => {
    const cases: [number, number[]][] = [
      [12, [2]],
      [12, [3]],
      [12, [5]],
      [12, [2, 3]],
      [12, [0]],
      [30, [2]],
      [30, [6]],
      [36, [2, 5]],
      [18, [3, 4]],
      [16, [3]],
      [20, [10]],
      [24, [5, 7]],
    ]
    for (const [n, elements] of cases) {
      const set = multiplicativeSet(n, elements)
      const info = localizeZn(n, { kind: "generated", elements })
      assert.equal(classCount(n, set), info.d, `n = ${n}, S = ${elements}`)
      assert.deepEqual(kernelOfLocalization(n, set), Array.from({ length: info.kernelSize }, (_, t) => t * info.d), `n = ${n}, S = ${elements}`)
      assert.equal(info.d * info.kernelSize, n)
    }
  })

  test("complemento de un ideal primo: ℤ/nℤ localizado en (p) es ℤ/p^e", () => {
    for (const [n, p, expected] of [[12, 2, 4], [12, 3, 3], [24, 2, 8], [18, 3, 9], [30, 5, 5]] as const) {
      const info = localizeZn(n, { kind: "complement", p })
      assert.equal(info.d, expected)
      const set = complementSet(n, p)
      assert.equal(classCount(n, set), expected)
      assert.equal(info.setSize, set.length)
    }
  })

  test("igualdad de fracciones con su testigo", () => {
    const set = multiplicativeSet(12, [2])
    // 1/2 y 7/2 en ℤ/12 con S = {1, 2, 4, 8}: 1·2 − 7·2 = −12 ≡ 0.
    assert.equal(fractionsEqual(12, set, 1, 2, 7, 2).equal, true)
    // 3/1 = 0/1 porque 4·3 = 12 ≡ 0.
    const r = fractionsEqual(12, set, 3, 1, 0, 1)
    assert.equal(r.equal, true)
    assert.equal(r.witness, 4)
    assert.equal(fractionsEqual(12, set, 1, 1, 0, 1).equal, false)
  })

  test("ℤ: denominadores permitidos y primos", () => {
    const info = localizeZ({ kind: "generated", elements: [6, 10] })
    assert.deepEqual(info.denominatorPrimes, [2, 3, 5])
    assert.equal(info.radical, 30)
    assert.ok(!info.survivingPrimes.includes(2) && info.survivingPrimes.includes(7))
    const local = localizeZ({ kind: "complement", p: 3 })
    assert.deepEqual(local.survivingPrimes, [3])
    assert.ok(local.denominatorPrimes.includes(2) && !local.denominatorPrimes.includes(3))
  })

  test("ℤ: pertenencia de fracciones", () => {
    const generated: Generators = { kind: "generated", elements: [2, 3] }
    assert.equal(fractionInLocalization(BigInt(5), BigInt(12), generated).inside, true)
    assert.equal(fractionInLocalization(BigInt(1), BigInt(10), generated).inside, false)
    // 10/20 = 1/2.
    assert.equal(fractionInLocalization(BigInt(10), BigInt(20), generated).inside, true)
    assert.deepEqual(fractionInLocalization(BigInt(1), BigInt(-6), generated).reduced, { n: BigInt(-1), d: BigInt(6) })
    const local: Generators = { kind: "complement", p: 5 }
    assert.equal(fractionInLocalization(BigInt(1), BigInt(14), local).inside, true)
    assert.equal(fractionInLocalization(BigInt(1), BigInt(10), local).inside, false)
    assert.equal(fractionInLocalization(BigInt(5), BigInt(10), local).inside, true)
  })
})

// Para que no queden sin usar (se importan por las firmas).
void fractionText
void gcdN
