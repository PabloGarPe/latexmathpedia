import assert from "node:assert/strict"
import { createPrivateKey, createSign } from "node:crypto"
import { describe as suite, test } from "node:test"
import { utf8 } from "./bytes.ts"
import { babyGiant, bruteForce, diffieHellman, dlogProblem, elGamal, manInTheMiddle, pohligHellman, rhoLog } from "./dlog.ts"
import { bitLength, factorBig, factorFromPhi, fermatFactor, fermatTest, findPrime, isProbablePrime, isqrt, liars, millerRabin, pMinusOne, powMod, primeCounts, rhoFactor, trialDivision } from "./primes.ts"
import { bigToBytes, bytesToBig, decryptCrt, fixedCount, fixedMessages, hashToNumber, modulusBytes, pairedKeys, pkcs1Encode, rsaKeys } from "./rsa.ts"
import { eulerPhi, orderOf, powerMod, powersOf, unitGroup } from "./units.ts"

const B = BigInt
const keys = (p: number, q: number, e: number) => {
  const result = rsaKeys(B(p), B(q), B(e))
  assert.ok(result.ok)
  return result.value
}
const naivePrime = (n: number) => n > 1 && Array.from({ length: Math.floor(Math.sqrt(n)) }, (_, i) => i + 1).every((d) => d === 1 || n % d)

suite("grupo de las unidades módulo n", () => {
  test("órdenes módulo 7 y unidades módulo 12 (apuntes)", () => {
    assert.deepEqual(unitGroup(7).elements.map((e) => e.order), [1, 3, 6, 3, 6, 2])
    assert.deepEqual(unitGroup(12).elements.map((e) => e.a), [1, 5, 7, 11])
    assert.deepEqual(powersOf(3, 7), [3, 2, 6, 4, 5, 1])
    assert.equal(powerMod(20, 23, 31), 19)
  })
  test("ℤ/13ℤ* no lo genera 5 y sí 7; ℤ/8ℤ* no es cíclico", () => {
    assert.equal(orderOf(5, 13), 4)
    assert.equal(orderOf(7, 13), 12)
    assert.equal(unitGroup(8).cyclic, false)
  })
  test("orden por definición, y cíclico si y solo si n = 1, 2, 4, pᵏ o 2pᵏ", () => {
    for (let n = 2; n <= 120; n++) {
      const group = unitGroup(n)
      assert.equal(group.elements.length, group.phi)
      for (const { a, order } of group.elements) {
        let x = a % n
        let k = 1
        while (x !== 1 % n) {
          x = (x * a) % n
          k++
        }
        assert.equal(order, k, `${a} mod ${n}`)
      }
      const odd = n % 2 ? n : n / 2
      const primePower = Array.from({ length: odd }, (_, i) => i + 1).filter((p) => p > 2 && odd % p === 0 && naivePrime(p)).length === 1 && odd % 2 === 1
      assert.equal(group.cyclic, n === 2 || n === 4 || primePower, `${n}`)
      if (group.cyclic) assert.equal(group.generators.length, eulerPhi(group.phi))
    }
  })
})

suite("logaritmo discreto", () => {
  const solve = (p: number, g: number, h: number) => {
    const prepared = dlogProblem(B(p), B(g), B(h))
    assert.ok(prepared?.solvable)
    const { problem } = prepared
    return [bruteForce(problem).x, babyGiant(problem).x, rhoLog(problem).x, pohligHellman(problem)?.x]
  }
  test("ejemplos de los apuntes con los cuatro métodos", () => {
    assert.deepEqual(solve(11, 2, 3), [8, 8, 8, 8].map(B))
    assert.deepEqual(solve(11, 2, 6), [9, 9, 9, 9].map(B))
    assert.deepEqual(solve(97, 5, 37), [91, 91, 91, 91].map(B))
  })
  test("la tabla del paso enano-paso gigante de los apuntes", () => {
    const result = babyGiant(dlogProblem(B(97), B(5), B(37))!.problem)
    assert.equal(result.m, 10)
    assert.deepEqual(result.baby.map((b) => Number(b.value)), [1, 5, 25, 28, 43, 21, 8, 40, 6, 30])
    assert.equal(result.factor, B(11))
    assert.deepEqual(result.giant.map((g) => Number(g.value)), [37, 19, 15, 68, 69, 80, 7, 77, 71, 5])
    assert.deepEqual(result.match, { i: 9, j: 1 })
  })
  test("los cuatro coinciden para todo h de varios grupos, también con g no generador", () => {
    for (const [p, g] of [[31, 3], [37, 7], [101, 2], [23, 2], [5, 2]]) {
      let h = 1
      const order = orderOf(g, p)
      for (let x = 0; x < order; x++) {
        for (const found of solve(p, g, h)) assert.equal(found, B(x), `log_${g}(${h}) mod ${p}`)
        h = (h * g) % p
      }
    }
  })
  test("detecta que no hay solución", () => assert.equal(dlogProblem(B(23), B(2), B(5))!.solvable, false))
  test("un primo de diez cifras", () => {
    const [p, g, x] = [B(9999999967), B(3), B(1234567890)]
    const { problem } = dlogProblem(p, g, powMod(g, x, p))!
    for (const found of [babyGiant(problem).x, pohligHellman(problem)?.x, rhoLog(problem).x]) assert.equal(powMod(g, found!, p), problem.h)
  })
})

suite("Diffie-Hellman y ElGamal", () => {
  const [p, g, a, b] = [B(97), B(5), B(36), B(58)]
  test("las dos partes obtienen la misma clave", () => {
    const run = diffieHellman(p, g, a, b)
    assert.equal(run.keyA, run.keyB)
    assert.equal(run.keyA, powMod(g, a * b, p))
  })
  test("el intermediario comparte una clave con cada uno", () => {
    const run = manInTheMiddle(p, g, a, b, B(11), B(29))
    assert.equal(run.alice, run.withAlice)
    assert.equal(run.bob, run.withBob)
    assert.notEqual(run.alice, run.bob)
  })
  test("ElGamal descifra todos los mensajes", () => {
    for (let m = 1; m < 97; m++) assert.equal(elGamal(p, g, b, a, B(m)).decrypted, B(m))
  })
})

suite("primalidad", () => {
  test("falsos positivos de los apuntes", () => {
    assert.ok(fermatTest(B(91), B(3)).passes)
    assert.ok(!millerRabin(B(91), B(3)).passes)
    assert.ok(millerRabin(B(1373653), B(2)).passes)
    assert.ok(!isProbablePrime(B(1373653)))
    assert.deepEqual([liars(561).fermat, liars(561).coprime], [320, 320])
  })
  test("la tabla de Miller-Rabin de 104729", () => {
    const rows = [23654, 785, 56149].map((a) => millerRabin(B(104729), B(a)))
    assert.deepEqual([rows[0].s, rows[0].t], [3, B(13091)])
    assert.deepEqual(rows.map((r) => r.sequence.map(Number)), [[17018, 36639, 104728], [1], [36639, 104728]])
    assert.ok(rows.every((r) => r.passes))
  })
  test("coincide con la división por fuerza bruta hasta 3000, y las bases que engañan son a lo sumo un cuarto", () => {
    for (let n = 2; n <= 3000; n++) assert.equal(isProbablePrime(B(n)), naivePrime(n), `${n}`)
    for (const n of [9, 15, 49, 91, 121, 561, 703, 1105, 1891]) assert.ok(liars(n).strong <= n / 4, `${n}`)
  })
  test("una raíz de 1 distinta de ±1 da un factor", () => {
    const run = millerRabin(B(561), B(2))
    assert.ok(!run.passes && run.factor !== null && B(561) % run.factor === B(0) && run.factor > B(1))
  })
  test("π(x) y raíz entera", () => {
    assert.deepEqual(primeCounts([10, 100, 1000, 100000]).map((c) => c.count), [4, 25, 168, 9592])
    for (let n = 0; n < 2000; n++) assert.equal(isqrt(B(n)), B(Math.floor(Math.sqrt(n))))
  })
  test("búsqueda de primos: con los bits pedidos, y seguros si se pide", () => {
    for (const bits of [8, 32, 128]) {
      const found = findPrime(bits, 7)
      assert.equal(bitLength(found.prime), bits)
      assert.ok(isProbablePrime(found.prime))
    }
    const safe = findPrime(24, 3, true).prime
    assert.ok(isProbablePrime((safe - B(1)) / B(2)))
  })
})

suite("factorización", () => {
  test("los ejemplos de los apuntes", () => {
    assert.equal(trialDivision(B(1247)).factor, B(29))
    const fermat = fermatFactor(B(200819))
    assert.deepEqual([fermat.factor, fermat.steps, fermat.rows[1].root], [B(409), 2, B(41)])
    const rho = rhoFactor(B(10147), B(5))
    assert.deepEqual(rho.rows.map((r) => [Number(r.a), Number(r.b), Number(r.gcd)]), [[5, 26, 1], [26, 1715, 1], [677, 2699, 1], [1715, 8348, 1], [8743, 7701, 1], [2699, 8466, 73]])
    assert.deepEqual([factorFromPhi(B(55), B(40))!.p, factorFromPhi(B(55), B(40))!.q], [B(5), B(11)])
    assert.equal(factorFromPhi(B(55), B(41)), null)
  })
  test("ρ de Pollard con el mcd agrupado encuentra lo mismo que paso a paso", () => {
    for (const n of [10147, 200819, 1000003 * 65537, 999983 * 1000003, 999983 * 999983]) {
      const run = rhoFactor(B(n), B(2))
      let [a, b, i] = [B(2), B(5), 1]
      const gcdOf = (x: bigint, y: bigint): bigint => (y ? gcdOf(y, x % y) : x < B(0) ? -x : x)
      while (gcdOf(a - b, B(n)) === B(1)) {
        a = (a * a + B(1)) % B(n)
        b = (b * b + B(1)) % B(n)
        b = (b * b + B(1)) % B(n)
        i++
      }
      assert.equal(run.steps, i, `${n}`)
      const g = gcdOf(a - b, B(n))
      assert.equal(run.factor, g === B(n) ? null : g)
    }
  })
  test("p − 1: encuentra 1 000 003·65 537 porque 65 536 solo tiene doses", () => {
    const N = B(65537) * B(1000003)
    const run = pMinusOne(N, B(3), 200)
    assert.ok(run.factor === B(65537))
    assert.ok(run.steps < 20)
  })
  test("Fermat y la división deciden todos los impares compuestos pequeños", () => {
    for (let n = 9; n < 1500; n += 2) {
      const fermat = fermatFactor(B(n)).factor
      assert.equal(fermat === null, naivePrime(n), `${n}`)
      if (fermat) assert.equal(B(n) % fermat, B(0))
    }
  })
  test("factorización completa", () => {
    for (const n of [1, 2, 360, 1024, 999999999989, 600851475143, 6469693230]) {
      const factors = factorBig(B(n))!
      assert.equal(factors.reduce((t, f) => t * f.p ** B(f.e), B(1)), B(n))
      assert.ok(factors.every((f) => isProbablePrime(f.p)))
    }
  })
})

suite("RSA", () => {
  test("(N, e) = (55, 3): clave, cifrado, descifrado y patologías", () => {
    const k = keys(5, 11, 3)
    assert.deepEqual([k.d, k.gamma, k.dGamma], [B(27), B(20), B(7)])
    assert.equal(powMod(B(4), k.e, k.N), B(9))
    const crt = decryptCrt(B(12), k)
    assert.deepEqual([crt.mp, crt.mq, crt.m], [B(3), B(1), B(23)])
    assert.deepEqual(fixedMessages(k), [0, 1, 10, 11, 21, 34, 44, 45, 54])
    assert.equal(fixedCount(k), B(9))
    assert.deepEqual(pairedKeys(k).first, [B(7), B(27), B(47)])
  })
  test("para todas las claves pequeñas: descifra todo, y los recuentos son los de la búsqueda exhaustiva", () => {
    for (const [p, q] of [[3, 11], [5, 7], [7, 13], [3, 5]]) {
      for (let e = 1; e < (p - 1) * (q - 1); e++) {
        const result = rsaKeys(B(p), B(q), B(e))
        if (!result.ok) continue
        const k = result.value
        const N = p * q
        for (let m = 0; m < N; m++) assert.equal(decryptCrt(powMod(B(m), k.e, k.N), k).m, B(m))
        assert.equal(B(fixedMessages(k)!.length), fixedCount(k), `${p}·${q}, e = ${e}`)
        const decrypts = (d: number) => Array.from({ length: N }, (_, m) => B(m)).every((m) => powMod(powMod(m, k.e, k.N), B(d), k.N) === m)
        const all = Array.from({ length: N - 1 }, (_, i) => i + 1).filter(decrypts)
        assert.deepEqual(pairedKeys(k, 1000).first.filter((d) => d > B(0)).map(Number), all, `${p}·${q}, e = ${e}`)
      }
    }
  })
  test("claves que no valen", () => {
    for (const [p, q, e] of [[4, 11, 3], [11, 11, 3], [5, 11, 5], [2, 11, 3]]) assert.equal(rsaKeys(B(p), B(q), B(e)).ok, false)
  })
  test("la firma PKCS #1 v1.5 es, byte a byte, la de OpenSSL", () => {
    const [p, q] = [findPrime(512, 11).prime, findPrime(512, 12).prime]
    const result = rsaKeys(p, q, B(65537))
    assert.ok(result.ok)
    const k = result.value
    const length = modulusBytes(k.N)
    const message = utf8("Un mensaje firmado")
    const signature = powMod(bytesToBig(pkcs1Encode(message, length)!.encoded), k.d, k.N)
    const b64 = (x: bigint) => Buffer.from(bigToBytes(x, Math.ceil(bitLength(x) / 8))).toString("base64url")
    const key = createPrivateKey({ format: "jwk", key: { kty: "RSA", n: b64(k.N), e: b64(k.e), d: b64(k.d), p: b64(k.p), q: b64(k.q), dp: b64(k.dp), dq: b64(k.dq), qi: b64(k.qInverse) } })
    assert.deepEqual(bigToBytes(signature, length), [...createSign("sha256").update(Buffer.from(message)).sign(key)])
    assert.equal(powMod(signature, k.e, k.N), bytesToBig(pkcs1Encode(message, length)!.encoded))
  })
  test("falsificaciones de la firma de libro", () => {
    const k = keys(1009, 2003, 5)
    const sign = (m: bigint) => powMod(m, k.d, k.N)
    // Multiplicativa: S(M₁)·S(M₂) firma M₁·M₂.
    assert.equal((sign(B(1234)) * sign(B(777))) % k.N, sign((B(1234) * B(777)) % k.N))
    assert.ok(hashToNumber(utf8("a"), k.N) < k.N)
    assert.equal(pkcs1Encode(utf8("a"), modulusBytes(k.N)), null)
  })
})
