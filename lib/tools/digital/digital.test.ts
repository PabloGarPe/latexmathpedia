// Bases, enteros con signo, IEEE 754, álgebra de Boole, IPv4 y caché. IEEE 754 e IPv4 se contrastan con
// `struct` e `ipaddress` de Python; la minimización, con fuerza bruta.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { convertTo, parseInBase, type Base } from "./bases.ts"
import { compileExpression, covers, formulaText, minimize, parseIndexList, primeImplicants, truthTable, type Implicant } from "./boolean.ts"
import { cacheLayout, simulateCache } from "./cache.ts"
import { decode, encode, exactDecimal, parseBits, toHex, type Format } from "./ieee754.ts"
import { addressKind, parseAddress, parsePrefix, split, subnet, toAddress, vlsm } from "./ipv4.ts"
import { addTwosComplement, decode as decodeSigned, encode as encodeSigned, range } from "./signed.ts"

const convert = (text: string, from: Base, to: Base) => {
  const parsed = parseInBase(text, from)
  assert.ok(parsed.ok, text)
  return convertTo(parsed.value, to).text
}

suite("bases", () => {
  test("enteros y fracciones", () => {
    assert.equal(convert("156", 10, 2), "10011100")
    assert.equal(convert("10011100", 2, 16), "9C")
    assert.equal(convert("-FF,8", 16, 10), "-255,5")
    assert.equal(convert("0x1f", 16, 8), "37")
    assert.equal(convert("0", 10, 2), "0")
    assert.equal(convert("-0", 10, 2), "0")
  })
  test("expansiones periódicas y cortadas", () => {
    assert.equal(convert("0,1", 10, 2), "0,0(0011)")
    assert.equal(convert("0.625", 10, 2), "0,101")
    assert.match(convert("0,0000000000000000000000000000000000000000000000000001", 10, 2), /…$/)
  })
  test("cifras que no son de la base", () => {
    assert.equal(parseInBase("102", 2).ok, false)
    assert.equal(parseInBase("1.2.3", 10).ok, false)
    assert.equal(parseInBase("", 10).ok, false)
  })
})

suite("enteros con signo", () => {
  const none = BigInt(0)
  test("−5 en 8 bits", () => {
    const five = BigInt(-5)
    assert.equal(encodeSigned(five, "magnitud", 8, none), "10000101")
    assert.equal(encodeSigned(five, "c1", 8, none), "11111010")
    assert.equal(encodeSigned(five, "c2", 8, none), "11111011")
    assert.equal(encodeSigned(five, "exceso", 8, BigInt(127)), "01111010")
    for (const [bits, kind] of [["10000101", "magnitud"], ["11111010", "c1"], ["11111011", "c2"]] as const) assert.equal(decodeSigned(bits, kind, none), five)
  })
  test("rangos y desbordamiento", () => {
    assert.deepEqual(range("c2", 8, none), [BigInt(-128), BigInt(127)])
    assert.deepEqual(range("c1", 8, none), [BigInt(-127), BigInt(127)])
    assert.equal(encodeSigned(BigInt(128), "c2", 8, none), null)
    assert.equal(encodeSigned(BigInt(-128), "c2", 8, none), "10000000")
  })
  test("suma en complemento a 2", () => {
    const overflow = addTwosComplement("01111111", "00000001")
    assert.deepEqual([overflow.sum, overflow.overflow, overflow.carryOut], ["10000000", true, 0])
    const fine = addTwosComplement("11111111", "00000001")
    assert.deepEqual([fine.sum, fine.overflow, fine.carryOut], ["00000000", false, 1])
  })
})

const hex = (value: string, format: Format) => {
  const result = encode(value, format)
  assert.ok(result.ok, value)
  return toHex(result.bits)
}

suite("IEEE 754", () => {
  test("codificar como struct", () => {
    for (const [value, single, double] of [["0,1", "3DCCCCCD", "3FB999999999999A"], ["-6,25", "C0C80000", "C019000000000000"], ["3.14159265", "40490FDB", "400921FB53C8D4F1"], ["3.4028235e38", "7F7FFFFF", "47EFFFFFE54DAFF8"], ["16777217", "4B800000", "4170000010000000"]]) {
      assert.equal(hex(value, "simple"), single, value)
      assert.equal(hex(value, "doble"), double, value)
    }
    assert.equal(hex("1e-45", "simple"), "00000001")
    assert.equal(hex("1e39", "simple"), "7F800000")
    assert.equal(hex("-0", "simple"), "80000000")
    assert.equal(hex("-inf", "simple"), "FF800000")
    assert.equal(hex("nan", "simple"), "7FC00000")
  })
  test("decodificar", () => {
    const parsed = parseBits("3DCCCCCD", "simple")
    assert.ok(parsed.ok)
    const value = decode(parsed.bits, "simple")
    assert.deepEqual([value.kind, value.sign, value.exponent], ["normal", 0, -4])
    assert.equal(exactDecimal(value.exact!), "0,100000001490116119384765625")
    assert.equal(decode("0".repeat(31) + "1", "simple").kind, "subnormal")
    assert.equal(decode("0" + "1".repeat(8) + "0".repeat(23), "simple").kind, "infinito")
    assert.equal(parseBits("101", "simple").ok, false)
  })
})

suite("álgebra de Boole", () => {
  const table = (text: string) => {
    const result = compileExpression(text)
    assert.ok(result.ok, text)
    return truthTable(result.node, result.variables).map(Number).join("")
  }
  test("notaciones", () => {
    assert.equal(table("AB"), "0001")
    assert.equal(table("A + B"), "0111")
    assert.equal(table("A'"), "10")
    assert.equal(table("!(a & b) | 0"), table("(ab)'"))
    assert.equal(table("A ⊕ B"), "0110")
    assert.equal(table("p -> q"), "1101")
    assert.equal(table("p <-> q"), "1001")
    assert.equal(table("A + B C"), "00011111")
    assert.equal(table("not A and B"), "0100")
  })
  test("errores", () => {
    for (const text of ["", "A +", "(A", "A)", "A $ B", "A B C D E F G", "+ A"]) assert.equal(compileExpression(text).ok, false, text)
    assert.equal(parseIndexList("1 9", 3).ok, false)
  })
  test("minimización conocida", () => {
    const { terms } = minimize([1, 3, 7, 11, 15], [0, 2, 5], 4)
    assert.equal(formulaText(terms, ["A", "B", "C", "D"], "sop").split(" + ").length, 2)
    assert.equal(formulaText(minimize([], [], 2).terms, ["A", "B"], "sop"), "0")
    assert.equal(formulaText(minimize([0, 1, 2, 3], [], 2).terms, ["A", "B"], "sop"), "1")
  })
  test("es equivalente y mínima (fuerza bruta, 3 variables)", () => {
    const covered = (terms: Implicant[], row: number) => terms.some((term) => covers(term, row))
    for (let f = 1; f < 256; f++) {
      const rows = [...Array(8).keys()].filter((row) => (f >> row) & 1)
      const { terms } = minimize(rows, [], 3)
      for (let row = 0; row < 8; row++) assert.equal(covered(terms, row), rows.includes(row), `f=${f}`)
      const primes = primeImplicants(rows, 3)
      let best = Infinity
      for (let subset = 1; subset < 1 << primes.length; subset++) {
        const chosen = primes.filter((_, i) => (subset >> i) & 1)
        if (rows.every((row) => covered(chosen, row))) best = Math.min(best, chosen.length)
      }
      assert.equal(terms.length, best, `f=${f}`)
    }
  })
})

suite("IPv4", () => {
  test("red y broadcast", () => {
    const value = subnet(parseAddress("192.168.10.77")!, 26)
    assert.deepEqual([value.network, value.broadcast, value.mask].map(toAddress), ["192.168.10.64", "192.168.10.127", "255.255.255.192"])
    assert.equal(value.hosts, 62)
    assert.equal(subnet(parseAddress("10.0.0.1")!, 31).hosts, 2)
    assert.equal(subnet(parseAddress("10.0.0.1")!, 0).size, 2 ** 32)
    assert.equal(addressKind(parseAddress("172.20.0.1")!).scope, "Privada (RFC 1918)")
  })
  test("lectura", () => {
    assert.equal(parsePrefix("/24"), 24)
    assert.equal(parsePrefix("255.255.240.0"), 20)
    assert.equal(parsePrefix("255.0.255.0"), null)
    assert.equal(parsePrefix("33"), null)
    assert.equal(parseAddress("256.1.1.1"), null)
  })
  test("subredes y VLSM", () => {
    const parts = split(parseAddress("192.168.1.0")!, 24, 5)!
    assert.equal(parts.prefix, 27)
    assert.equal(toAddress(parts.subnets[4].network), "192.168.1.128")
    const plan = vlsm(parseAddress("192.168.1.0")!, 24, [25, 100, 2, 50])
    assert.ok(plan.fits)
    assert.deepEqual(plan.assigned.map((item) => [item.needed, toAddress(item.subnet!.network), item.subnet!.prefix]), [[100, "192.168.1.0", 25], [50, "192.168.1.128", 26], [25, "192.168.1.192", 27], [2, "192.168.1.224", 30]])
    assert.ok(!vlsm(parseAddress("192.168.1.0")!, 28, [100]).fits)
  })
})

suite("caché", () => {
  const config = { addressBits: 16, cacheBytes: 64, blockBytes: 16, ways: 1, policy: "lru" as const }
  test("partición de la dirección", () => {
    const layout = cacheLayout(config)
    assert.ok(layout.ok)
    assert.deepEqual([layout.value.offset, layout.value.index, layout.value.tag, layout.value.lines], [4, 2, 10, 4])
    assert.equal(cacheLayout({ ...config, blockBytes: 12 }).ok, false)
    assert.equal(cacheLayout({ ...config, ways: 8 }).ok, false)
  })
  test("correspondencia directa: conflictos", () => {
    const result = simulateCache(config, [0, 4, 64, 0, 16])!
    assert.deepEqual(result.accesses.map((a) => a.hit), [false, true, false, false, false])
    assert.equal(result.accesses[2].evicted, 0)
  })
  test("LRU frente a FIFO", () => {
    const sequence = [0, 16, 0, 32, 0]
    const two = { ...config, cacheBytes: 32, ways: 2 }
    assert.deepEqual(simulateCache(two, sequence)!.accesses.map((a) => a.hit), [false, false, true, false, true])
    assert.deepEqual(simulateCache({ ...two, policy: "fifo" }, sequence)!.accesses.map((a) => a.hit), [false, false, true, false, false])
  })
})
