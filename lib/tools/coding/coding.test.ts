import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { seededRandom } from "../crypto/primes.ts"
import { bchCode, decodeBch } from "./bch.ts"
import { codeField } from "./field.ts"
import { cyclicAmbient, cyclicCode, encodeProduct, encodeSystematic, generatorOf, toWord } from "./cyclic.ts"
import { decodeG23, decodeG24, decodeHamming, decodeTernary, extendControl, GOLAY, golayCode, hammingLength, hammingMatrix } from "./hamming.ts"
import { addWords, automorphisms, bounds, codewords, cosetLeaders, encode, extendCode, leaderDecode, linearCode, macWilliams, minimumWeight, punctureCode, shortenCode, timesVector, weightCounts, type Matrix } from "./linear.ts"
import { ballSize, checkIsbn, distance, isPerfect, nearest, parseBlockCode, parseErrors, parseInformation, parseWord, weight, wordText, type Word } from "./words.ts"

const M = (...rows: string[]): Matrix => rows.map((r) => [...r].map(Number))
const W = (text: string): Word => [...text].map(Number)
const ok = <T>(r: { ok: true; value: T } | { ok: false; error: string }): T => {
  assert.ok(r.ok, r.ok ? "" : r.error)
  return r.value
}
const random = seededRandom(654)
const pick = (n: number) => Math.floor(random() * n)
const randomWord = (q: number, n: number) => Array.from({ length: n }, () => pick(q))
const randomError = (q: number, n: number, size: number) => {
  const error = Array.from({ length: n }, () => 0)
  while (weight(error) < size) error[pick(n)] = 1 + pick(q - 1)
  return error
}
const all = (q: number, n: number): Word[] => Array.from({ length: q ** n }, (_, c) => Array.from({ length: n }, (_, i) => Math.floor(c / q ** i) % q))

suite("palabras y códigos bloque", () => {
  test("distancia, repetición y vecino más próximo", () => {
    const code = ok(parseBlockCode("00000 01101 10110 11011"))
    assert.deepEqual([code.n, code.q, code.d], [5, 2, 3])
    assert.deepEqual(nearest(code.words, "11111"), { distances: [5, 2, 2, 1], best: 1, candidates: [3] })
    assert.equal(ok(parseBlockCode("000 111")).d, 3)
    for (const bad of ["000", "000 11", "00 00"]) assert.equal(parseBlockCode(bad).ok, false)
  })
  test("la bola cuenta las palabras a distancia ≤ t; repetición y Golay son perfectos", () => {
    for (const [q, n] of [[2, 5], [3, 4]]) for (let t = 0; t <= n; t++) assert.equal(ballSize(q, n, t), BigInt(all(q, n).filter((x) => weight(x) <= t).length))
    assert.ok(isPerfect(2, 3, BigInt(2), 1))
    assert.ok(isPerfect(2, 23, BigInt(4096), 3))
    assert.ok(isPerfect(3, 11, BigInt(729), 2))
    assert.ok(!isPerfect(2, 5, BigInt(4), 1))
  })
  test("ISBN-10: detecta un error y la transposición de dos cifras", () => {
    const good = ok(checkIsbn("0-306-40615-2"))
    assert.ok(good.valid)
    assert.equal(good.isbn13, "9780306406157")
    assert.equal(ok(checkIsbn("097522980")).expected, "X")
    const digits = [...good.digits]
    for (let i = 0; i < 10; i++) {
      for (let v = 0; v < (i === 9 ? 11 : 10); v++) {
        const changed = digits.map((c, j) => (j === i ? (v === 10 ? "X" : v) : c)).join("")
        assert.equal(ok(checkIsbn(changed)).valid, v === digits[i])
      }
      if (i < 8 && digits[i] !== digits[i + 1]) assert.equal(ok(checkIsbn(digits.map((c, j) => (j === i ? digits[i + 1] : j === i + 1 ? digits[i] : c)).join(""))).valid, false)
    }
  })
  test("lectura de palabras y errores", () => {
    assert.deepEqual(ok(parseWord("1 0, 10", "y", 11)), [1, 0, 10])
    assert.equal(parseWord("12", "y", 2).ok, false)
    assert.deepEqual(ok(parseErrors("3:2, 1", 3, 4)), [1, 0, 2, 0])
    assert.equal(parseErrors("5", 2, 4).ok, false)
    assert.deepEqual(ok(parseInformation("1", 2, 3)), [1, 0, 0])
  })
})

suite("códigos lineales", () => {
  const code = linearCode(2, 4, M("1110", "1001"), "H")
  test("el [4, 2, 2] de los apuntes", () => {
    assert.deepEqual([code.n, code.k, code.d, code.dualD], [4, 2, 2, 2])
    assert.deepEqual(codewords(2, code.G, 4)!.map(wordText).sort(), ["0000", "0110", "1011", "1101"])
    assert.deepEqual(code.weights!.map(Number), [1, 0, 1, 2, 0])
    assert.deepEqual(code.dualWeights!.map(Number), [1, 0, 1, 2, 0])
    const table = cosetLeaders(2, code.H, 4)!
    assert.equal(table.length, 4)
    assert.equal(wordText(leaderDecode(2, code.H, table, W("1111")).word), "1011")
    assert.equal(table.find((c) => c.weight === 1 && c.leaders === 2)?.leaders, 2)
  })
  test("la tabla con la H de los apuntes: síndromes y líderes", () => {
    const table = cosetLeaders(2, M("1110", "1001"), 4)!
    assert.deepEqual(Object.fromEntries(table.map((c) => [wordText(c.syndrome), wordText(c.leader)])), { "00": "0000", "11": "1000", "10": "0100", "01": "0001" })
  })
  test("automorfismos del código de G = [1110; 0011]: ⟨(1 2), (3 4)⟩", () => {
    const group = automorphisms(linearCode(2, 4, M("1110", "0011"), "G"))!
    assert.equal(group.length, 4)
    assert.equal(automorphisms(linearCode(2, 7, hammingMatrix(2, 3), "H"))!.length, 168)
    assert.equal(automorphisms(linearCode(2, 8, extendControl(hammingMatrix(2, 3)), "H"))!.length, 1344)
  })
  test("autoortogonal y autodual", () => {
    const [k, l] = [linearCode(2, 4, M("1010"), "G"), linearCode(2, 4, M("1010", "0101"), "G")]
    assert.deepEqual([k.selfOrthogonal, k.selfDual, l.selfOrthogonal, l.selfDual], [true, false, true, true])
  })
  test("al azar en cada cuerpo: G·Hᵗ = 0, forma estándar, distancia y MacWilliams por enumeración", () => {
    for (const q of [2, 3, 4, 5, 7, 8, 9]) {
      for (let round = 0; round < 12; round++) {
        const n = 3 + pick(3)
        const G = Array.from({ length: 1 + pick(2) }, () => randomWord(q, n))
        if (!G.some((r) => weight(r))) continue
        const c = linearCode(q, n, G, "G")
        for (const row of c.G) assert.equal(weight(timesVector(q, c.H, row)), 0)
        for (const row of c.standardG) assert.equal(weight(timesVector(q, c.standardH, row)), 0)
        c.standardG.forEach((row, i) => assert.deepEqual(row.slice(0, c.k), row.slice(0, c.k).map((_, j) => (i === j ? 1 : 0))))
        const words = codewords(q, c.G, n)!
        assert.equal(words.length, q ** c.k)
        assert.deepEqual(c.weights, weightCounts(words, n))
        let best = n
        words.slice(0, 40).forEach((x, i) => words.forEach((y, j) => i !== j && (best = Math.min(best, distance(x, y)))))
        assert.equal(c.d, best)
        if (q ** c.H.length <= 60000) assert.deepEqual(c.dualWeights, weightCounts(codewords(q, c.H, n)!, n))
        assert.deepEqual(macWilliams(q, c.dualWeights!), c.weights)
      }
    }
  })
  test("extender, perforar y recortar", () => {
    const G = linearCode(2, 7, hammingMatrix(2, 3), "H").G
    const extended = linearCode(2, 8, extendCode(2, G), "G")
    assert.deepEqual([extended.n, extended.k, extended.d], [8, 4, 4])
    assert.deepEqual([linearCode(2, 7, punctureCode(extended.G, 7), "G").d, linearCode(2, 7, punctureCode(extended.G, 7), "G").k], [3, 4])
    const short = linearCode(2, 6, shortenCode(2, hammingMatrix(2, 3), 0), "G")
    assert.deepEqual([short.n, short.k, short.d], [6, 3, 3])
    const direct = codewords(2, G, 7)!.filter((w) => w[0] === 0).map((w) => w.slice(1).join("")).sort()
    assert.deepEqual(codewords(2, short.G, 6)!.map((w) => w.join("")).sort(), direct)
  })
  test("líderes: peso mínimo de cada clase, contado por fuerza bruta", () => {
    for (const [q, H] of [[2, M("11010", "01101")], [3, M("1120", "0112")], [4, M("1023", "0111")]] as [number, Matrix][]) {
      const n = H[0].length
      const table = cosetLeaders(q, H, n)!
      for (const c of table) {
        const same = all(q, n).filter((x) => distance(timesVector(q, H, x), c.syndrome) === 0)
        const least = Math.min(...same.map(weight))
        assert.equal(c.weight, least)
        assert.equal(c.leaders, same.filter((x) => weight(x) === least).length)
      }
    }
  })
})

suite("Hamming y Golay", () => {
  test("H₂(3) y H₃(3) de los apuntes, y parámetros", () => {
    assert.deepEqual(hammingMatrix(2, 3), M("0001111", "0110011", "1010101"))
    assert.deepEqual(hammingMatrix(3, 3), M("0000111111111", "0111000111222", "1012012012012"))
    for (const [q, r] of [[2, 2], [2, 3], [2, 4], [2, 5], [3, 2], [3, 3], [4, 2], [5, 2], [7, 2], [8, 2], [9, 2]]) {
      const n = hammingLength(q, r)
      const c = linearCode(q, n, hammingMatrix(q, r), "H")
      assert.deepEqual([c.n, c.k, c.d], [n, n - r, 3], `H${q}(${r})`)
      assert.ok(bounds({ q, n, k: c.k, d: 3 }).perfect)
    }
  })
  test("corrige cualquier error de peso 1 en todos los cuerpos", () => {
    for (const [q, r] of [[2, 3], [3, 3], [4, 2], [5, 2], [9, 2]]) {
      const H = hammingMatrix(q, r)
      const c = linearCode(q, H[0].length, H, "H")
      const word = encode(q, c.G, randomWord(q, c.k))
      for (let i = 0; i < c.n; i++) {
        for (let a = 1; a < q; a++) {
          const received = addWords(q, word, word.map((_, j) => (i === j ? a : 0)))
          assert.deepEqual(decodeHamming(q, H, received, false), { syndrome: timesVector(q, H, received), position: i, value: a, word, detected: false })
        }
      }
    }
  })
  test("el extendido corrige uno y detecta dos", () => {
    const H = extendControl(hammingMatrix(2, 3))
    const word = encode(2, linearCode(2, 8, H, "H").G, W("1011"))
    for (const x of all(2, 8)) {
      const run = decodeHamming(2, H, addWords(2, word, x), true)
      if (weight(x) === 1) assert.deepEqual(run.word, word)
      if (weight(x) === 2) assert.deepEqual([run.word, run.detected], [null, true])
    }
  })
  test("Golay: parámetros, distribución de pesos, autoduales y perfectos", () => {
    const expected: Record<string, Record<number, number>> = {
      "24": { 0: 1, 8: 759, 12: 2576, 16: 759, 24: 1 },
      "23": { 0: 1, 7: 253, 8: 506, 11: 1288, 12: 1288, 15: 506, 16: 253, 23: 1 },
      "12": { 0: 1, 6: 264, 9: 440, 12: 24 },
      "11": { 0: 1, 5: 132, 6: 132, 8: 330, 9: 110, 11: 24 },
    }
    for (const g of GOLAY) {
      const c = golayCode(g.value)
      assert.deepEqual([c.n, c.k, c.d], [g.n, g.k, g.d])
      assert.deepEqual(Object.fromEntries(c.weights!.flatMap((v, i) => (v ? [[i, Number(v)]] : []))), expected[g.value])
      assert.equal(c.selfDual, g.value === "24" || g.value === "12")
      assert.equal(bounds(c as { q: number; n: number; k: number; d: number }).perfect, g.value === "23" || g.value === "11")
    }
  })
  test("𝒢₂₄ corrige los errores de peso ≤ 3 y detecta los de peso 4; 𝒢₂₃ corrige 3", () => {
    const [c24, c23] = [golayCode("24"), golayCode("23")]
    for (let round = 0; round < 1500; round++) {
      const size = round % 5
      const word = encode(2, c24.G, randomWord(2, 12))
      const run = decodeG24(addWords(2, word, randomError(2, 24, size)))
      assert.deepEqual(run.word, size <= 3 ? word : null)
      const small = encode(2, c23.G, randomWord(2, 12))
      if (size <= 3) assert.deepEqual(decodeG23(addWords(2, small, randomError(2, 23, size))).word, small)
    }
  })
  test("los ternarios corrigen 2; en 𝒢₁₁ cualquier palabra tiene un vecino a distancia ≤ 2", () => {
    for (const id of ["12", "11"] as const) {
      const c = golayCode(id)
      for (let round = 0; round < 300; round++) {
        const word = encode(3, c.G, randomWord(3, 6))
        assert.deepEqual(decodeTernary(id, addWords(3, word, randomError(3, c.n, round % 3))).word, word)
        if (id === "11") assert.ok(decodeTernary(id, randomWord(3, 11)).word)
      }
    }
  })
})

suite("códigos cíclicos", () => {
  const poly = (...exponents: number[]) => toWord([], Math.max(...exponents) + 1).map((_, i) => (exponents.includes(i) ? 1 : 0))
  test("los binarios de longitud 3 y 7, H₂(3), 𝒢₂₃ y 𝒢₁₁ de los apuntes", () => {
    const seven = ok(cyclicAmbient(2, 7))
    assert.deepEqual(seven.factors.map((f) => f.poly), [[1, 1], poly(0, 1, 3), poly(0, 2, 3)])
    const h = ok(cyclicCode(seven, poly(0, 1, 3)))
    assert.deepEqual(h.G, M("1101000", "0110100", "0011010", "0001101"))
    assert.deepEqual([h.k, h.zeros, h.designed, linearCode(2, 7, h.G, "G").d], [4, [1, 2, 4], 3, 3])
    const golay = ok(cyclicCode(ok(cyclicAmbient(2, 23)), poly(0, 1, 5, 6, 7, 9, 11)))
    assert.equal(linearCode(2, 23, golay.G, "G").d, 7)
    const ternary = ok(cyclicCode(ok(cyclicAmbient(3, 11)), [2, 0, 1, 2, 1, 1]))
    assert.deepEqual([ternary.k, linearCode(3, 11, ternary.G, "G").d], [6, 5])
    assert.equal(cyclicCode(seven, poly(0, 1, 2)).ok, false)
  })
  test("para todos los códigos cíclicos pequeños: H controla G, es invariante, d ≥ cota BCH y el dual es cíclico", () => {
    for (const [q, n] of [[2, 7], [2, 9], [2, 15], [3, 8], [3, 10], [5, 6], [4, 3], [8, 7], [9, 8]]) {
      const ambient = ok(cyclicAmbient(q, n))
      assert.equal(ambient.factors.reduce((s, f) => s + f.poly.length - 1, 0), n)
      assert.ok(ambient.factors.every((f) => f.poly.every((c) => c < q)))
      const F = ambient.factors.length
      for (let mask = 0; mask < Math.min(2 ** F, 40); mask++) {
        const chosen = ambient.factors.flatMap((_, i) => (mask & (1 << i) ? [i] : []))
        const c = ok(cyclicCode(ambient, generatorOf(ambient, chosen)))
        if (!c.k || c.k === n) continue
        for (const row of c.G) {
          assert.equal(weight(timesVector(q, c.H, row)), 0)
          assert.equal(weight(timesVector(q, c.H, [row[n - 1], ...row.slice(0, -1)])), 0)
        }
        assert.deepEqual(c.zeros, chosen.flatMap((i) => ambient.factors[i].coset).sort((a, b) => a - b))
        const d = linearCode(q, n, c.G, "G").d
        if (d !== null) assert.ok(d >= c.designed, `q=${q} n=${n} ${chosen}: ${d} < ${c.designed}`)
        assert.ok(cyclicCode(ambient, c.dual).ok)
        const information = randomWord(q, c.k)
        for (const word of [encodeSystematic(q, n, c.g, information).word, encodeProduct(q, n, c.g, information)]) assert.equal(weight(timesVector(q, c.H, word)), 0)
        assert.deepEqual(encodeSystematic(q, n, c.g, information).word.slice(n - c.k), information)
      }
    }
  })
})

suite("BCH y Reed-Solomon", () => {
  test("los BCH binarios de longitud 7", () => {
    for (let delta = 2; delta <= 7; delta++) {
      const c = ok(bchCode(2, 7, delta))
      assert.deepEqual([c.k, linearCode(2, 7, c.G, "G").d], delta <= 3 ? [4, 3] : [1, 7])
    }
  })
  test("el ejemplo de los apuntes: [15, 5] con δ = 7 y errores en 5, 8 y 10", () => {
    const c = ok(bchCode(2, 15, 7))
    assert.deepEqual(c.g.flatMap((v, i) => (v ? [i] : [])), [0, 1, 2, 4, 5, 8, 10])
    const run = decodeBch(c, toWord([1, 1, 1, 0, 1], 15))
    const xi = (k: number) => c.ambient.power(k)
    // ξ², ξ + 1, ξ³ + ξ, ξ² + 1, ξ² + ξ, ξ³.
    assert.deepEqual(run.syndromes, [0b100, 0b11, 0b1010, 0b101, 0b110, 0b1000])
    assert.deepEqual(run.lambda, [1, xi(2), xi(2), 0b101])
    assert.deepEqual(run.omega, [xi(2), 0, 0b101])
    assert.deepEqual(run.chien.filter((s) => s.zero).map((s) => s.i), [5, 7, 10])
    assert.deepEqual(run.forney.map((f) => [f.position, f.value]), [[5, 1], [8, 1], [10, 1]])
    assert.deepEqual(run.word, toWord(c.g, 15))
  })
  test("corrige cualquier error de peso ≤ t, y lo que devuelve siempre es del código", () => {
    for (const [q, n, delta] of [[2, 15, 5], [2, 15, 7], [2, 31, 7], [2, 63, 11], [3, 8, 5], [3, 26, 7], [5, 24, 7], [7, 6, 5], [8, 7, 5], [16, 15, 7], [11, 10, 6], [32, 31, 9]]) {
      const c = ok(bchCode(q, n, delta))
      for (let round = 0; round < 60; round++) {
        const size = round % (c.t + 1)
        const word = encodeSystematic(q, n, c.g, randomWord(q, c.k)).word
        const run = decodeBch(c, addWords(q, word, randomError(q, n, size)))
        assert.deepEqual(run.word, word, `[${n}, ${c.k}]${q} δ=${delta}, ${size} errores`)
        const wild = decodeBch(c, randomWord(q, n))
        if (wild.word) assert.equal(weight(timesVector(q, c.H, wild.word)), 0)
      }
    }
  })
  test("Reed-Solomon es MDS: d = δ = n − k + 1", () => {
    for (const [q, delta] of [[5, 3], [7, 4], [8, 5], [8, 6]]) {
      const c = ok(bchCode(q, q - 1, delta))
      const d = linearCode(q, q - 1, c.G, "G").d
      assert.deepEqual([c.reedSolomon, d, c.k], [true, delta, q - delta])
    }
  })
  test("un error basta para que el evaluador sea constante, y aun así se corrige", () => {
    const c = ok(bchCode(2, 15, 7))
    const run = decodeBch(c, toWord([0, 0, 0, 1], 15))
    assert.equal(run.omega.length, 1)
    assert.equal(minimumWeight(weightCounts([run.word!], 15)), null)
  })
  test("la numeración de 𝔽₄: 2·3 = 1", () => assert.equal(codeField(4).mul(2, 3), 1))
})
