import assert from "node:assert/strict"
import { createCipheriv } from "node:crypto"
import { describe as suite, test } from "node:test"
import { inverseMod } from "./classical.ts"
import { compileExpression, evaluateExpression } from "../digital/boolean.ts"
import { berlekampMassey, combine, connectionText, cycleLengths, golomb, linearFeedback, outputBits, parseConnection, runRegister, smallestPeriod, type Bit } from "./lfsr.ts"
import { parseDistribution, secrecy } from "./otp.ts"
import { bbs, chacha20, chachaBlock, crackLcg, lcg, rc4, recurrence, statisticalTests } from "./prng.ts"
import { parseHex, toHex, utf8 } from "./bytes.ts"

const bits = (text: string) => Array.from(text.replace(/\s/g, ""), (c) => Number(c) as Bit)
const poly = (text: string) => {
  const parsed = parseConnection(text)
  assert.ok(parsed.ok)
  return parsed.value
}
const hex = (text: string) => {
  const parsed = parseHex(text, "x")
  assert.ok(parsed.ok)
  return parsed.value
}

suite("LFSR: ejemplos de los apuntes", () => {
  const sequence = (f: string, seed: string) => runRegister(bits(seed), linearFeedback(poly(f))).sequence.join("")
  test("conector reducible x⁴ + x² + 1", () => {
    assert.equal(sequence("x^4+x^2+1", "0000"), "0")
    assert.equal(sequence("x^4+x^2+1", "1101"), "101")
    assert.equal(sequence("x^4+x^2+1", "0111"), "111001".slice(0, 6))
    assert.equal(sequence("x^4+x^2+1", "1000"), "000101")
  })
  test("irreducible no primitivo x⁴ + x³ + x² + x + 1: período 5", () => {
    assert.equal(sequence("x^4+x^3+x^2+x+1", "0001"), "10001")
    assert.equal(sequence("x^4+x^3+x^2+x+1", "0111"), "11101")
    assert.equal(sequence("x^4+x^3+x^2+x+1", "1100"), "00110")
    assert.deepEqual(cycleLengths(4, linearFeedback(poly("x^4+x^3+x^2+x+1"))), [{ period: 1, seeds: 1 }, { period: 5, seeds: 15 }])
  })
  test("primitivo x⁴ + x + 1: m-secuencia de período 15", () => {
    assert.equal(sequence("x^4+x+1", "0001"), "100011110101100")
    assert.deepEqual(cycleLengths(4, linearFeedback(poly("x⁴ + x + 1"))), [{ period: 1, seeds: 1 }, { period: 15, seeds: 15 }])
  })
  test("NLFSR con XOR, OR, AND y NOT: período 16 (de De Bruijn)", () => {
    const feedback = compileExpression("(s1 & s2 | !s3) ^ s4")
    assert.ok(feedback.ok)
    const g = (state: Bit[]) => (evaluateExpression(feedback.node, Object.fromEntries(state.map((s, i) => [`s${i + 1}`, s === 1]))) ? 1 : 0) as Bit
    const run = runRegister(bits("0111"), g)
    assert.equal(run.sequence.join(""), "1110110010100001")
    assert.equal(run.period, 16)
  })
})

suite("postulados de Golomb", () => {
  test("0111010 y la m-secuencia de período 15 los cumplen", () => {
    for (const [text, T] of [["0111010", 7], ["100011110101100", 15], ["001", 3]] as const) {
      const g = golomb(bits(text))
      assert.ok(g.g1 && g.g2 && g.g3, text)
      assert.ok(g.correlation.every((c) => c === -1), `${T}`)
    }
  })
  test("rachas de los apuntes", () => {
    assert.deepEqual(golomb(bits("0111010")).runs, [{ length: 1, total: 2, blocks: 1, gaps: 1 }, { length: 2, total: 1, blocks: 0, gaps: 1 }, { length: 3, total: 1, blocks: 1, gaps: 0 }])
    assert.deepEqual(golomb(bits("100011110101100")).runs.map((r) => [r.length, r.total, r.blocks, r.gaps]), [[1, 4, 2, 2], [2, 2, 1, 1], [3, 1, 0, 1], [4, 1, 1, 0]])
  })
  test("toda m-secuencia es una PN-secuencia (grados 2 a 10)", () => {
    for (const f of ["x^2+x+1", "x^3+x+1", "x^5+x^2+1", "x^6+x+1", "x^7+x+1", "x^10+x^3+1"]) {
      const c = poly(f)
      const run = runRegister([1, ...Array.from({ length: c.length - 1 }, () => 0 as Bit)], linearFeedback(c))
      assert.equal(run.period, 2 ** c.length - 1, f)
      const g = golomb(run.sequence)
      assert.ok(g.g1 && g.g2 && g.g3, f)
    }
  })
  test("período mínimo", () => {
    assert.equal(smallestPeriod(bits("011011")), 3)
    assert.equal(smallestPeriod(bits("0110110")), 7)
    assert.deepEqual(golomb(bits("1111")).runs, [])
  })
})

suite("Berlekamp-Massey", () => {
  test("11001000 → x⁴ + x + 1 (ejemplo de los apuntes)", () => {
    const result = berlekampMassey(bits("11001000"))
    assert.equal(result.complexity, 4)
    assert.equal(connectionText(result.connection), "x^4 + x + 1")
  })
  test("coincide con la búsqueda exhaustiva del LFSR más corto en todas las secuencias de 9 bits", () => {
    for (let code = 0; code < 512; code++) {
      const s = Array.from({ length: 9 }, (_, i) => ((code >> i) & 1) as Bit)
      let shortest = s.some(Boolean) ? 9 : 0
      for (let L = 1; L < shortest; L++) {
        for (let c = 0; c < 2 ** L; c++) {
          const fits = s.every((bit, t) => t < L || bit === Array.from({ length: L }, (_, i) => ((c >> i) & 1) & s[t - i - 1]).reduce((a, b) => a ^ b, 0))
          if (fits) shortest = L
        }
      }
      const result = berlekampMassey(s)
      assert.equal(result.complexity, shortest, s.join(""))
      s.forEach((bit, t) => {
        if (t >= result.complexity) assert.equal(result.connection.reduce<number>((acc, c, i) => acc ^ (c & s[t - i - 1]), 0), bit)
      })
    }
  })
  test("combinar registros sube la complejidad: Geffe da L₁L₂ + L₂L₃ + L₃", () => {
    const specs = ["x^2+x+1", "x^3+x+1", "x^5+x^2+1"].map((f) => {
      const connection = poly(f)
      return { connection, seed: connection.map((_, i) => (i === 0 ? 1 : 0) as Bit) }
    })
    assert.equal(berlekampMassey(combine("geffe", specs, 120)).complexity, 2 * 3 + 3 * 5 + 5)
    assert.equal(combine("shrinking", specs.slice(0, 2), 50).length, 50)
    assert.ok(berlekampMassey(combine("alternating", specs, 400)).complexity > 5)
  })
  test("shrinking: selecciona los bits del segundo donde el primero vale 1", () => {
    const [a, b] = ["x^3+x+1", "x^4+x+1"].map(poly)
    const seeds = [bits("001"), bits("0001")]
    const x = outputBits(seeds[0], linearFeedback(a), 60)
    const y = outputBits(seeds[1], linearFeedback(b), 60)
    const expected = y.filter((_, i) => x[i]).slice(0, 25)
    assert.deepEqual(combine("shrinking", [{ connection: a, seed: seeds[0] }, { connection: b, seed: seeds[1] }], 25), expected)
  })
})

suite("secreto perfecto", () => {
  test("OTP de un bit con P(M = 1) = 0,9", () => {
    const table = secrecy([0.1, 0.9], [0.5, 0.5])
    assert.ok(table.perfect)
    assert.deepEqual(table.cipher.map((p) => Number(p.toFixed(12))), [0.5, 0.5])
    assert.ok(Math.abs(table.joint[1][1] - 0.45) < 1e-12 && Math.abs(table.joint[0][0] - 0.05) < 1e-12)
  })
  test("con una clave no uniforme deja de haberlo", () => {
    const table = secrecy([0.1, 0.9], [0.8, 0.2])
    assert.ok(!table.perfect && table.leak > 0.2)
  })
  test("lectura", () => {
    assert.ok(parseDistribution("0,1; 0,9", "M").ok)
    for (const text of ["0,5; 0,6", "1", "a; b", "-0,5; 1,5"]) assert.equal(parseDistribution(text, "M").ok, false, text)
  })
})

suite("generadores", () => {
  test("período de la congruencia lineal y de Blum-Blum-Shub por simulación directa", () => {
    for (const [g, seed] of [[lcg(5, 3, 16), 7], [lcg(6, 0, 13), 1], [lcg(4, 1, 20), 3], [bbs(209), 3], [bbs(77), 10]] as const) {
      const result = recurrence(g, seed, 10)
      const seen = new Map<number, number>()
      let x = g(seed)
      let t = 0
      while (!seen.has(x)) {
        seen.set(x, t++)
        x = g(x)
      }
      assert.equal(result.period, t - seen.get(x)!)
      assert.equal(result.preperiod, seen.get(x)!)
    }
  })
  test("tres salidas de una congruencia lineal bastan para romperla", () => {
    const { states } = recurrence(lcg(17, 43, 101), 27, 3)
    assert.deepEqual(crackLcg(states as [number, number, number], 101, inverseMod), { a: 17, c: 43 })
  })
  test("RC4: vectores conocidos", () => {
    const encrypt = (key: string, text: string) => toHex(rc4(utf8(key), text.length).keystream.map((k, i) => k ^ text.charCodeAt(i)))
    assert.equal(encrypt("Key", "Plaintext"), "bbf316e8d940af0ad3")
    assert.equal(encrypt("Wiki", "pedia"), "1021bf0420")
    assert.equal(encrypt("Secret", "Attack at dawn"), "45a01f645fc35b383552544b9bf5")
  })
  test("ChaCha20 coincide con OpenSSL y con el RFC 8439", () => {
    const key = Array.from({ length: 32 }, (_, i) => i)
    const nonce = hex("000000090000004a00000000")
    assert.equal(toHex(chachaBlock(key, 1, nonce).keystream).slice(0, 32), "10f1e7e4d13b5915500fdd1fa32071c4")
    const cipher = createCipheriv("chacha20", Buffer.from(key), Buffer.from([1, 0, 0, 0, ...nonce]))
    assert.equal(toHex(chacha20(key, nonce, 200)), cipher.update(Buffer.alloc(200)).toString("hex"))
  })
  test("tests estadísticos: todo unos no pasa el primero", () => {
    const ones = Array.from({ length: 400 }, () => 1 as Bit)
    assert.deepEqual(statisticalTests(ones).map((t) => t.passes), [false, true])
  })
})
