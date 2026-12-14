// Pruebas de la combinatoria. Los valores de referencia salen de math.comb, math.perm y math.factorial de Python.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { binomial, count, factorial, fallingFactorial, groupDigits, multinomial, scientific } from "./combinatorics.ts"

const value = (kind: Parameters<typeof count>[0], n: number, k: number, groups?: number[]) => {
  const result = count(kind, n, k, groups)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value.value
}

suite("combinatoria exacta", () => {
  test("factorial y producto decreciente", () => {
    assert.equal(factorial(0), BigInt(1))
    assert.equal(factorial(10), BigInt(3628800))
    assert.equal(factorial(25), BigInt("15511210043330985984000000"))
    assert.equal(fallingFactorial(10, 3), BigInt(720))
    assert.equal(fallingFactorial(50, 10), BigInt("37276043023296000"))
    assert.equal(fallingFactorial(5, 0), BigInt(1))
  })
  test("combinaciones: valores de Python y simetría", () => {
    assert.equal(binomial(100, 50), BigInt("100891344545564193334812497256"))
    assert.equal(binomial(52, 5), BigInt(2598960))
    assert.equal(binomial(8, 3), BigInt(56))
    assert.equal(binomial(12, 5), BigInt(792))
    assert.equal(binomial(30, 10), binomial(30, 20))
    assert.equal(binomial(7, 0), BigInt(1))
    assert.equal(binomial(7, 7), BigInt(1))
  })
  test("los seis tipos", () => {
    assert.equal(value("variations", 10, 3), BigInt(720))
    assert.equal(value("variations-rep", 7, 30), BigInt("22539340290692258087863249"))
    assert.equal(value("permutations", 25, 0), BigInt("15511210043330985984000000"))
    assert.equal(value("permutations-rep", 0, 0, [4, 4, 2, 1]), BigInt(34650))
    assert.equal(value("combinations", 52, 5), BigInt(2598960))
    assert.equal(value("combinations-rep", 60, 10), BigInt(340032449328))
  })
  test("MISSISSIPPI: 11!/(4!·4!·2!·1!) = 34650", () => {
    assert.equal(multinomial([4, 4, 2, 1]), BigInt(34650))
  })
  test("relaciones entre fórmulas (pruebas independientes)", () => {
    for (let n = 0; n <= 12; n++) {
      for (let k = 0; k <= n; k++) {
        // V = C·k!, y la regla de Pascal.
        assert.equal(fallingFactorial(n, k), binomial(n, k) * factorial(k))
        if (k > 0 && n > 0) assert.equal(binomial(n, k), binomial(n - 1, k - 1) + binomial(n - 1, k))
      }
      // Σ C(n,k) = 2ⁿ.
      assert.equal(Array.from({ length: n + 1 }, (_, k) => binomial(n, k)).reduce((a, b) => a + b, BigInt(0)), BigInt(2) ** BigInt(n))
    }
  })
  test("combinaciones con repetición por estrellas y barras (recuento directo)", () => {
    // Soluciones enteras no negativas de x1 + … + xn = k, contadas una a una.
    const brute = (n: number, k: number): number => (n === 1 ? 1 : Array.from({ length: k + 1 }, (_, first) => brute(n - 1, k - first)).reduce((a, b) => a + b, 0))
    for (const [n, k] of [[3, 4], [4, 5], [5, 3], [2, 7]]) assert.equal(value("combinations-rep", n, k), BigInt(brute(n, k)))
  })
  test("errores", () => {
    assert.equal(count("variations", 3, 5).ok, false)
    assert.equal(count("combinations", 3, 4).ok, false)
    assert.equal(count("variations", 3, 1.5).ok, false)
    assert.equal(count("combinations-rep", 0, 2).ok, false)
    assert.equal(count("permutations-rep", 0, 0, []).ok, false)
    assert.equal(count("permutations-rep", 0, 0, [2, 0]).ok, false)
  })
  test("desarrollo", () => {
    const result = count("variations", 7, 3)
    assert.ok(result.ok)
    assert.equal(result.value.expansion, "7\\cdot 6\\cdot 5")
    assert.equal(result.value.symbol, "V_{7}^{3}")
    const comb = count("combinations", 8, 3)
    assert.ok(comb.ok)
    assert.equal(comb.value.expansion, "\\frac{8\\cdot 7\\cdot 6}{3\\cdot 2\\cdot 1}")
  })
  test("formato", () => {
    assert.equal(groupDigits(BigInt(1234)), "1234")
    assert.equal(groupDigits(BigInt(12345678)), "12 345 678")
    assert.equal(scientific(factorial(25)), "1,551·10²⁵")
    assert.equal(scientific(BigInt(12345)), "12345")
  })
  test("números enormes sin pérdida", () => {
    assert.equal(factorial(1000).toString().length, 2568)
    assert.equal(value("variations-rep", 1000, 1000).toString().length, 3001)
  })
})
