// Pruebas de la factorización y las funciones aritméticas, contra definiciones por fuerza bruta.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { divisorCount, divisors, divisorSum, factorize, gcdLcm, isPrime, parseIntegers, radical, totient, valueOf } from "./integers.ts"

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))

suite("factorización", () => {
  test("casos conocidos", () => {
    assert.deepEqual(factorize(1), [])
    assert.deepEqual(factorize(360), [{ prime: 2, exponent: 3 }, { prime: 3, exponent: 2 }, { prime: 5, exponent: 1 }])
    assert.deepEqual(factorize(600851475143).map((f) => f.prime), [71, 839, 1471, 6857])
    assert.deepEqual(factorize(2 ** 40), [{ prime: 2, exponent: 40 }])
    // 999999999999989 es el mayor primo menor que 10¹⁵.
    assert.deepEqual(factorize(999999999999989), [{ prime: 999999999999989, exponent: 1 }])
  })
  test("el producto de los factores devuelve el número y los primos son primos (1 a 5000)", () => {
    for (let n = 1; n <= 5000; n++) {
      const factors = factorize(n)
      assert.equal(valueOf(factors), BigInt(n))
      for (const { prime } of factors) assert.ok([...Array(prime - 1)].every((_, d) => d + 2 >= prime || prime % (d + 2) !== 0), `${prime} no es primo`)
    }
  })
  test("isPrime coincide con la definición", () => {
    for (let n = 0; n <= 2000; n++) {
      const reference = n >= 2 && ![...Array(Math.max(0, n - 2))].some((_, i) => n % (i + 2) === 0)
      assert.equal(isPrime(n), reference, String(n))
    }
  })
})

suite("funciones aritméticas", () => {
  test("τ, σ, φ y divisores contra la definición (1 a 3000)", () => {
    for (let n = 1; n <= 3000; n++) {
      const factors = factorize(n)
      const brute = Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0)
      assert.deepEqual(divisors(factors), brute, `divisores de ${n}`)
      assert.equal(divisorCount(factors), brute.length)
      assert.equal(divisorSum(factors), BigInt(brute.reduce((a, b) => a + b, 0)))
      assert.equal(totient(factors), BigInt(Array.from({ length: n }, (_, i) => i + 1).filter((k) => gcd(k, n) === 1).length), `φ(${n})`)
    }
  })
  test("identidades: Σ φ(d) = n y φ multiplicativa", () => {
    for (const n of [360, 1001, 4096, 5040, 65536, 99991]) {
      const sum = divisors(factorize(n)).reduce((acc, d) => acc + totient(factorize(d)), BigInt(0))
      assert.equal(sum, BigInt(n))
    }
    assert.equal(totient(factorize(7 * 11)), totient(factorize(7)) * totient(factorize(11)))
  })
  test("radical", () => {
    assert.equal(radical(factorize(360)), BigInt(30))
    assert.equal(radical(factorize(1)), BigInt(1))
  })
})

suite("mcd y mcm", () => {
  test("coinciden con Euclides y mcd·mcm = ab para dos números", () => {
    for (const [a, b] of [[360, 84], [17, 31], [1000, 250], [2 ** 20, 6 ** 5], [123456, 7890]]) {
      const result = gcdLcm([factorize(a), factorize(b)])
      assert.equal(valueOf(result.gcd), BigInt(gcd(a, b)))
      assert.equal(valueOf(result.gcd) * valueOf(result.lcm), BigInt(a) * BigInt(b))
    }
  })
  test("con varios números", () => {
    const result = gcdLcm([360, 84, 126].map(factorize))
    assert.equal(valueOf(result.gcd), BigInt(6))
    assert.equal(valueOf(result.lcm), BigInt(2520))
  })
})

suite("lectura", () => {
  test("valida", () => {
    assert.deepEqual(parseIntegers("360 84; 1001"), { ok: true, values: [360, 84, 1001] })
    for (const bad of ["", "12.5", "-3", "0", "abc", "1000000000000001", "1 2 3 4 5 6 7 8 9"]) assert.equal(parseIntegers(bad).ok, false, bad)
  })
})
