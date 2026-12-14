// Pruebas de la aritmética modular. Referencias de Python (math.gcd, pow(a, -1, m), pow(a, e, m)) y, para el teorema
// chino del resto, una búsqueda exhaustiva de la solución.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { extendedGcd, gcd, mod, modInverse, modPow, parseCongruences, parseInteger, solveCrt, solveLinear, type Congruence } from "./modular.ts"

const big = (text: string) => BigInt(text)
const crt = (...pairs: [number, number][]) => {
  const result = solveCrt(pairs.map(([a, m]) => ({ a: big(String(a)), m: big(String(m)) })))
  assert.ok(result.ok)
  return result.value
}

suite("mcd extendido", () => {
  test("mcd(1071, 462) = 21 y la identidad de Bézout", () => {
    const result = extendedGcd(big("1071"), big("462"))
    assert.equal(result.gcd, big("21"))
    assert.equal(big("1071") * result.x + big("462") * result.y, big("21"))
    // Euclides: 1071 = 2·462 + 147; 462 = 3·147 + 21; 147 = 7·21 + 0.
    assert.deepEqual(
      result.rows.slice(2).map((row) => [row.quotient, row.remainder]),
      [[big("2"), big("147")], [big("3"), big("21")], [big("7"), big("0")]],
    )
  })
  test("cada fila de la tabla cumple a·s + b·t = resto", () => {
    const a = big("123456789012345678901234567890")
    const b = big("987654321098765432109876543210")
    const result = extendedGcd(a, b)
    for (const row of result.rows) assert.equal(a * row.s + b * row.t, row.remainder)
    assert.equal(a * result.x + b * result.y, result.gcd)
  })
  test("batería con la definición: nada mayor divide a los dos y Bézout", () => {
    for (let a = -30; a <= 30; a += 7) {
      for (let b = -45; b <= 45; b += 11) {
        if (a === 0 && b === 0) continue
        let expected = 0
        for (let d = 1; d <= 45; d++) if (a % d === 0 && b % d === 0) expected = d
        const result = extendedGcd(BigInt(a), BigInt(b))
        assert.equal(result.gcd, BigInt(expected), `mcd(${a}, ${b})`)
        assert.equal(BigInt(a) * result.x + BigInt(b) * result.y, result.gcd, `Bézout ${a}, ${b}`)
      }
    }
  })
  test("mcd con cero", () => {
    assert.equal(gcd(big("0"), big("9")), big("9"))
    assert.equal(gcd(big("12"), big("0")), big("12"))
  })
})

suite("inverso modular", () => {
  test("valores de Python", () => {
    const check = (a: string, m: string, inverse: string) => {
      const result = modInverse(big(a), big(m))
      assert.ok(result.ok && result.value.inverse === big(inverse), `${a}⁻¹ mod ${m}`)
    }
    check("17", "3120", "2753")
    check("3", "7", "5")
    check("7", "26", "15")
    check("-3", "7", "2")
  })
  test("sin inverso cuando mcd ≠ 1", () => {
    const result = modInverse(big("6"), big("9"))
    assert.ok(result.ok && result.value.inverse === null && result.value.euclid.gcd === big("3"))
  })
  test("a·a⁻¹ ≡ 1 para todos los coprimos con 36", () => {
    for (let a = 0; a < 36; a++) {
      const result = modInverse(BigInt(a), BigInt(36))
      assert.ok(result.ok)
      if (gcd(BigInt(a), BigInt(36)) === BigInt(1)) assert.equal(mod(BigInt(a) * (result.value.inverse as bigint), BigInt(36)), BigInt(1))
      else assert.equal(result.value.inverse, null)
    }
  })
})

suite("potencia modular", () => {
  test("valores de Python", () => {
    const check = (a: string, e: string, m: string, expected: string) => {
      const result = modPow(big(a), big(e), big(m))
      assert.ok(result.ok && result.value.value === big(expected), `${a}^${e} mod ${m}`)
    }
    check("2", "100", "13", "3")
    check("7", "222", "1000", "49")
    check("123456789", "987654321", "1000000007", "652541198")
    check("5", "0", "7", "1")
    check("2", "10", "1", "0")
    check("2", "1000000000000000000000000000000", "1000000007", "312267046")
    check("-2", "3", "7", "6")
  })
  test("la tabla de pasos tiene un bit por fila y el acumulado final es el resultado", () => {
    const result = modPow(big("3"), big("13"), big("7"))
    assert.ok(result.ok)
    assert.equal(result.value.bits, "1101")
    assert.equal(result.value.steps.length, 4)
    assert.equal(result.value.steps[3].result, result.value.value)
    assert.equal(result.value.value, big("3"))
  })
  test("errores", () => {
    assert.equal(modPow(big("2"), big("-1"), big("5")).ok, false)
    assert.equal(modPow(big("2"), big("3"), big("0")).ok, false)
  })
})

suite("congruencia lineal", () => {
  test("6x ≡ 9 (mod 15): x ≡ 4 (mod 5), tres soluciones", () => {
    const result = solveLinear(big("6"), big("9"), big("15"))
    assert.ok(result.ok && result.value.solvable)
    assert.deepEqual(result.value.solutions, [big("4"), big("9"), big("14")])
    assert.equal(result.value.step, big("5"))
  })
  test("sin solución cuando mcd no divide a b", () => {
    const result = solveLinear(big("14"), big("31"), big("100"))
    assert.ok(result.ok && !result.value.solvable)
  })
  test("batería contra búsqueda exhaustiva", () => {
    for (let m = 1; m <= 12; m++) {
      for (let a = 0; a < m; a++) {
        for (let b = 0; b < m; b++) {
          const expected: number[] = []
          for (let x = 0; x < m; x++) if ((a * x - b) % m === 0) expected.push(x)
          const result = solveLinear(BigInt(a), BigInt(b), BigInt(m))
          assert.ok(result.ok)
          assert.deepEqual(result.value.solutions.map(Number).sort((p, q) => p - q), expected, `${a}x ≡ ${b} (mod ${m})`)
        }
      }
    }
  })
})

suite("teorema chino del resto", () => {
  test("coprimos: x ≡ 2 (3), 3 (5), 2 (7) → 23 (mod 105)", () => {
    const result = crt([2, 3], [3, 5], [2, 7])
    assert.ok(result.solvable)
    assert.deepEqual(result.solution, { a: big("23"), m: big("105") })
    assert.equal(result.coprime, true)
    // Fórmula clásica: M = 105, Mᵢ = 35, 21, 15 y yᵢ = 2, 1, 1 (35·2 ≡ 1 mod 3; 21 ≡ 1 mod 5; 15 ≡ 1 mod 7).
    assert.equal(result.classic?.M, big("105"))
    assert.deepEqual(result.classic?.terms.map((term) => [term.Mi, term.yi]), [[big("35"), big("2")], [big("21"), big("1")], [big("15"), big("1")]])
  })
  test("no coprimos con solución: x ≡ 1 (4), 3 (6) → 9 (mod 12); x ≡ 2 (12), 8 (18) → 26 (mod 36)", () => {
    const first = crt([1, 4], [3, 6])
    assert.ok(first.solvable)
    assert.deepEqual(first.solution, { a: big("9"), m: big("12") })
    assert.equal(first.coprime, false)
    const second = crt([2, 12], [8, 18])
    assert.ok(second.solvable)
    assert.deepEqual(second.solution, { a: big("26"), m: big("36") })
  })
  test("incompatibles: x ≡ 1 (4), 2 (6)", () => {
    const result = crt([1, 4], [2, 6])
    assert.ok(!result.solvable)
    assert.equal(result.conflict.gcd, big("2"))
  })
  test("restos negativos o mayores que el módulo se reducen", () => {
    const result = crt([-1, 5], [9, 4])
    assert.ok(result.solvable)
    assert.deepEqual(result.solution, { a: big("9"), m: big("20") })
  })
  test("una sola congruencia", () => {
    const result = crt([7, 5])
    assert.ok(result.solvable)
    assert.deepEqual(result.solution, { a: big("2"), m: big("5") })
  })
  // Contraste independiente: la solución cumple todas las congruencias y es la única en [0, mcm).
  test("sistemas aleatorios contra búsqueda exhaustiva", () => {
    let seed = 42
    const next = (limit: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648
      return seed % limit
    }
    for (let i = 0; i < 150; i++) {
      const count = 2 + next(3)
      const pairs: [number, number][] = Array.from({ length: count }, () => [next(30), 1 + next(12)])
      let lcm = 1
      for (const [, m] of pairs) lcm = Number((BigInt(lcm) * BigInt(m)) / gcd(BigInt(lcm), BigInt(m)))
      const found: number[] = []
      for (let x = 0; x < lcm; x++) if (pairs.every(([a, m]) => (((x - a) % m) + m) % m === 0)) found.push(x)
      const result = crt(...pairs)
      if (found.length === 0) assert.ok(!result.solvable, JSON.stringify(pairs))
      else {
        assert.ok(result.solvable, JSON.stringify(pairs))
        assert.deepEqual([Number(result.solution.a), Number(result.solution.m)], [found[0], lcm], JSON.stringify(pairs))
        assert.equal(found.length, 1)
      }
    }
  })
  test("módulos enormes", () => {
    const result = solveCrt([
      { a: big("12345678901234567890"), m: big("1000000000000000000000000000057") },
      { a: big("98765432109876543210"), m: big("1000000000000000000000000000063") },
    ])
    assert.ok(result.ok && result.value.solvable)
    const { solution } = result.value
    assert.equal(mod(solution.a - big("12345678901234567890"), big("1000000000000000000000000000057")), big("0"))
    assert.equal(mod(solution.a - big("98765432109876543210"), big("1000000000000000000000000000063")), big("0"))
  })
})

suite("lectura de entradas", () => {
  test("enteros", () => {
    const ok = parseInteger(" -12 ", "a")
    assert.ok(ok.ok && ok.value === big("-12"))
    const spaced = parseInteger("1 000", "a")
    assert.ok(spaced.ok && spaced.value === big("1000"))
    for (const text of ["", "1,5", "abc", "1e3"]) assert.equal(parseInteger(text, "a").ok, false, text)
  })
  test("congruencias en varios formatos", () => {
    const result = parseCongruences("x ≡ 2 (mod 3)\nx = 3 mod 5\n2, 7\nx ≡ -1 (mod 4)")
    assert.ok(result.ok)
    assert.deepEqual(result.value.map((c: Congruence) => [Number(c.a), Number(c.m)]), [[2, 3], [3, 5], [2, 7], [-1, 4]])
    for (const text of ["", "x ≡ 2", "1 2 3", "2 (mod 0)"]) assert.equal(parseCongruences(text).ok, false, text)
  })
})
