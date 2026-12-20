import assert from "node:assert/strict"
import { crc32 as zlibCrc32 } from "node:zlib"
import { test } from "node:test"
import { ALU_OPERATIONS, compute, flagsNibble, mask, overflowDetector, parseWord, toHex, toSigned, type AluOperation } from "./alu.ts"
import { describeCharacter, parseCharacters, utf16Bytes, utf8Bytes } from "./characters.ts"
import { buildHeader, fragment } from "./datagram.ts"
import {
  checksumVerifies, crc32, crcDivision, crcRemainder, fcsBytes, flipBit, hammingDecode, hammingEncode, internetChecksum, parseGenerator, parityBit, parityHolds, parseHexBytes,
} from "./errors.ts"
import { buildMap, locate, parseChips } from "./memory-map.ts"
import { bitRate, demodulate, modulate } from "./modulation.ts"
import { parseBusProgram, simulateBus, simulateFlipFlop } from "./sequential.ts"
import { connection, slidingWindow } from "./tcp.ts"

// ── ALU ─────────────────────────────────────────────────────────────────────

test("ALU de 4 bits: todos los pares y operaciones contra la aritmética de enteros", () => {
  const ops: AluOperation[] = ["and", "or", "xor", "add", "sub"]
  for (const op of ops)
    for (let a = 0; a < 16; a++)
      for (let b = 0; b < 16; b++) {
        const r = compute(a, b, 4, op)
        const expected = op === "and" ? a & b : op === "or" ? a | b : op === "xor" ? a ^ b : op === "add" ? (a + b) & 15 : (a - b + 16) & 15
        assert.equal(r.result, expected, `${op} ${a} ${b}`)
        assert.equal(r.flags.z, expected === 0 ? 1 : 0)
        assert.equal(r.flags.s, expected >= 8 ? 1 : 0)
        if (op === "add") {
          assert.equal(r.flags.c, a + b > 15 ? 1 : 0)
          const exact = toSigned(a, 4) + toSigned(b, 4)
          assert.equal(r.flags.o, exact < -8 || exact > 7 ? 1 : 0)
          assert.equal(r.flags.o, overflowDetector(a >> 3, b >> 3, expected >> 3))
        } else if (op === "sub") {
          assert.equal(r.flags.c, b > a ? 1 : 0)
          const exact = toSigned(a, 4) - toSigned(b, 4)
          assert.equal(r.flags.o, exact < -8 || exact > 7 ? 1 : 0)
        } else {
          assert.equal(r.flags.c, 0)
          assert.equal(r.flags.o, 0)
        }
      }
})

test("ALU: tabla de control de los apuntes", () => {
  assert.deepEqual(ALU_OPERATIONS.sub, { label: "Resta", symbol: "−", op1: 1, op0: 1, cin: 1, comp1: 1 })
  assert.equal(compute(4, 12, 4, "sub").result, 8) // A=4, B=12: 4 − 12 = −8 → 1000
})

test("ALU de 16 bits: ejercicios del tema V", () => {
  // Ejercicio 6: 0xAB65 − 0x72CC
  const sub6 = compute(0xab65, 0x72cc, 16, "sub")
  assert.equal(toHex(sub6.result, 16), "3899")
  assert.equal(flagsNibble(sub6.flags), 2)
  // Ejercicio 12: 0x1234 − 0x5678
  const sub12 = compute(0x1234, 0x5678, 16, "sub")
  assert.equal(toHex(sub12.result, 16), "BBBC")
  assert.equal(flagsNibble(sub12.flags), 5)
  // Ejercicio 11: XOR de 0xACDF y 0x7FB3. El apunte da CF = 1; una lógica no genera acarreo, así que ZCOS = 0001.
  const xor = compute(0xacdf, 0x7fb3, 16, "xor")
  assert.equal(toHex(xor.result, 16), "D36C")
  assert.equal(flagsNibble(xor.flags), 1)
})

test("ALU: sumador en cascada con acarreos", () => {
  const r = compute(0b1110, 0b1001, 4, "add") // el ejemplo de desbordamiento de los apuntes: 14 + 9
  assert.equal(r.result, 0b0111)
  assert.equal(r.carryOut, 1)
  assert.deepEqual(r.stages.map((s) => s.carryOut), [0, 0, 0, 1])
})

test("parseWord: naturales, enteros con signo y errores", () => {
  assert.deepEqual(parseWord("-6", 10, 4), { ok: true, value: 10 })
  assert.deepEqual(parseWord("1010", 2, 4), { ok: true, value: 10 })
  assert.deepEqual(parseWord("FF", 16, 8), { ok: true, value: 255 })
  assert.equal(parseWord("16", 10, 4).ok, false)
  assert.equal(parseWord("-9", 10, 4).ok, false)
  assert.equal(parseWord("12", 2, 4).ok, false)
  assert.equal(mask(16), 65535)
})

// ── Errores ─────────────────────────────────────────────────────────────────

test("paridad par e impar", () => {
  assert.equal(parityBit("1011001", "par"), 0 + (4 % 2))
  assert.equal(parityBit("1011000", "par"), 1)
  assert.equal(parityBit("1011000", "impar"), 0)
  assert.ok(parityHolds("10110001", "par"))
  assert.ok(!parityHolds("10110011", "par"))
})

test("suma de comprobación de Internet: cabecera IPv4 de referencia (RFC 1071 / Wikipedia)", () => {
  const header = [0x45, 0x00, 0x00, 0x73, 0x00, 0x00, 0x40, 0x00, 0x40, 0x11, 0x00, 0x00, 0xc0, 0xa8, 0x00, 0x01, 0xc0, 0xa8, 0x00, 0xc7]
  const { checksum } = internetChecksum(header)
  assert.equal(checksum, 0xb861)
  header[10] = 0xb8
  header[11] = 0x61
  assert.ok(checksumVerifies(header))
  header[19] ^= 1
  assert.ok(!checksumVerifies(header))
  // RFC 1071: 00 01 f2 03 f4 f5 f6 f7 → suma 0xDDF2, complemento 0x220D
  const rfc = internetChecksum([0x00, 0x01, 0xf2, 0x03, 0xf4, 0xf5, 0xf6, 0xf7])
  assert.equal(rfc.sum, 0xddf2)
  assert.equal(rfc.checksum, 0x220d)
  // Un byte suelto se completa con ceros.
  assert.equal(internetChecksum([0x12, 0x34, 0x56]).words[1], 0x5600)
})

test("CRC: división módulo 2 del libro de Tanenbaum y propiedades", () => {
  const result = crcDivision("1101011011", "10011")
  assert.equal(result.remainder, "1110")
  assert.equal(result.codeword, "11010110111110")
  assert.equal(crcRemainder(result.codeword, "10011"), "0000")
  assert.notEqual(crcRemainder(flipBit(result.codeword, 3), "10011"), "0000")
  // Cualquier error de un solo bit se detecta con un generador de al menos dos términos.
  for (const generator of ["1011", "10011", "100000111"]) {
    const data = "110100111010"
    const { codeword } = crcDivision(data, generator)
    assert.equal(crcRemainder(codeword, generator), "0".repeat(generator.length - 1))
    for (let i = 1; i <= codeword.length; i++) assert.notEqual(crcRemainder(flipBit(codeword, i), generator), "0".repeat(generator.length - 1))
  }
})

test("generador: bits y polinomios", () => {
  assert.deepEqual(parseGenerator("x^3+x+1"), { ok: true, bits: "1011" })
  assert.deepEqual(parseGenerator("x4 + x + 1"), { ok: true, bits: "10011" })
  assert.deepEqual(parseGenerator("1011"), { ok: true, bits: "1011" })
  assert.equal(parseGenerator("0110").ok, false)
  assert.equal(parseGenerator("x^40+1").ok, false)
})

test("CRC-32 de Ethernet contra zlib", () => {
  const encoder = new TextEncoder()
  assert.equal(crc32(Array.from(encoder.encode("123456789"))), 0xcbf43926)
  let seed = 7
  for (let n = 0; n < 40; n++) {
    const bytes = Array.from({ length: n * 3 }, () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) >> 8) & 255)
    assert.equal(crc32(bytes), zlibCrc32(Buffer.from(bytes)))
  }
  assert.deepEqual(fcsBytes(0xcbf43926), [0x26, 0x39, 0xf4, 0xcb])
  assert.deepEqual(parseHexBytes("45 00 0x7F"), { ok: true, bytes: [0x45, 0x00, 0x7f] })
})

test("Hamming: Hamming(7,4) clásico y corrección de cualquier error simple", () => {
  assert.equal(hammingEncode("1011").codeword, "0110011")
  for (let m = 1; m <= 20; m++)
    for (let trial = 0; trial < 4; trial++) {
      const data = Array.from({ length: m }, (_, i) => ((i * 7 + trial * 5 + m) % 3 === 0 ? "1" : "0")).join("")
      const { codeword, n } = hammingEncode(data)
      const clean = hammingDecode(codeword)
      assert.equal(clean.errorAt, 0)
      assert.equal(clean.data, data)
      for (let position = 1; position <= n; position++) {
        const decoded = hammingDecode(flipBit(codeword, position))
        assert.equal(decoded.errorAt, position)
        assert.equal(decoded.corrected, codeword)
        assert.equal(decoded.data, data)
      }
    }
})

// ── Caracteres ──────────────────────────────────────────────────────────────

test("caracteres: UTF-8 y UTF-16 contra Buffer", () => {
  for (const ch of ["A", "ñ", "Ç", "€", "语", "😀", "\u0000", "~"]) {
    const code = ch.codePointAt(0) as number
    assert.deepEqual(utf8Bytes(code), Array.from(Buffer.from(ch, "utf8")))
    assert.deepEqual(utf16Bytes(code, "LE"), Array.from(Buffer.from(ch, "utf16le")))
    const le = Buffer.from(ch, "utf16le")
    assert.deepEqual(utf16Bytes(code, "BE"), Array.from(Buffer.from(le).swap16()))
  }
  const ntilde = describeCharacter("ñ")
  assert.deepEqual([ntilde.utf8, ntilde.utf16le, ntilde.utf16be], [[0xc3, 0xb1], [0xf1, 0x00], [0x00, 0xf1]])
  const euro = describeCharacter("€")
  assert.deepEqual([euro.utf8, euro.utf16le, euro.utf16be], [[0xe2, 0x82, 0xac], [0xac, 0x20], [0x20, 0xac]])
  assert.equal(euro.iso, null)
  assert.equal(describeCharacter("A").letterCase, "mayúscula")
  assert.equal(describeCharacter("a").letterCase, "minúscula")
  assert.equal(describeCharacter("\u007f").kind, "control")
  assert.equal(describeCharacter("~").kind, "imprimible")
})

test("caracteres: puntos de código escritos como U+", () => {
  const parsed = parseCharacters("U+00F1 0x20AC")
  assert.ok(parsed.ok && parsed.rows.map((r) => r.character).join("") === "ñ€")
  assert.equal(parseCharacters("U+D800").ok, false)
  assert.equal(parseCharacters("   ").ok, false)
})

// ── Mapa de memoria ─────────────────────────────────────────────────────────

function mapOf(bits: number, text: string) {
  const parsed = parseChips(text)
  assert.ok(parsed.ok)
  const map = buildMap(bits, parsed.chips)
  assert.ok(map.ok)
  return map
}

test("mapa de memoria: caso simple de los apuntes (RAM y ROM de 4 palabras en 4 líneas)", () => {
  const map = mapOf(4, "RAM 4 0\nROM 4 C")
  assert.deepEqual(map.chips.map((c) => [c.name, c.select, c.activation, c.base, c.end]), [
    ["RAM", "00", "¬a3 · ¬a2", 0, 3],
    ["ROM", "11", "a3 · a2", 12, 15],
  ])
  assert.deepEqual(map.holes, [{ from: 4, to: 11 }])
  assert.equal(map.overlaps.length, 0)
})

test("mapa de memoria: caso complejo (1 Mi en un espacio de 4 Mi, mitad superior) y periféricos del CT", () => {
  const big = mapOf(22, "MEM 1Mi 200000")
  assert.equal(big.chips[0].activation, "a21 · ¬a20")
  assert.equal(big.chips[0].end, 0x2fffff)
  const ct = mapOf(16, "Pantalla 128 F100\nTeclado 2 F000")
  assert.equal(ct.chips[0].select, "111100010")
  assert.equal(ct.chips[1].select, "111100000000000")
})

test("mapa de memoria: colocación automática, solapes y errores", () => {
  const auto = mapOf(8, "ROM 64\nRAM 128\nIO 16")
  assert.deepEqual(auto.chips.map((c) => c.base), [0, 128, 64])
  const overlap = mapOf(8, "A 64 0\nB 32 20")
  assert.deepEqual(overlap.overlaps, [{ a: "A", b: "B", from: 32, to: 63 }])
  const bad = parseChips("A 6")
  assert.ok(bad.ok && !buildMap(8, bad.chips).ok)
  const unaligned = parseChips("A 64 20")
  assert.ok(unaligned.ok && !buildMap(8, unaligned.chips).ok)
})

test("mapa de memoria: cada dirección cae en el chip cuyo patrón de selección coincide", () => {
  const map = mapOf(8, "A 64 0\nB 32 C0\nC 16 90")
  for (let address = 0; address < 256; address++) {
    const bin = address.toString(2).padStart(8, "0")
    const hit = locate(map.chips, address).map((h) => h.chip.name)
    const byPattern = map.chips.filter((c) => bin.startsWith(c.select)).map((c) => c.name)
    assert.deepEqual(hit, byPattern, `dirección ${address}`)
  }
})

// ── Secuenciales ────────────────────────────────────────────────────────────

test("biestables: tablas características", () => {
  const q = (kind: "D" | "T" | "SR" | "JK", initial: 0 | 1, ...inputs: number[][]) => simulateFlipFlop(kind, initial, inputs as never).map((s) => s.after)
  assert.deepEqual(q("D", 0, [1, 1, 0, 1, 0]), [1, 1, 0, 1, 0])
  assert.deepEqual(q("T", 0, [1, 0, 1, 1]), [1, 1, 0, 1])
  assert.deepEqual(q("JK", 0, [1, 0, 1, 0, 0], [0, 0, 1, 1, 0]), [1, 1, 0, 0, 0])
  assert.deepEqual(q("JK", 0, [1, 1, 1], [1, 1, 1]), [1, 0, 1])
  assert.deepEqual(q("SR", 0, [1, 0, 0, 1], [0, 0, 1, 1]), [1, 1, 0, "X"])
  assert.deepEqual(q("SR", 0, [1, 1, 0], [1, 0, 0]), ["X", 1, 1])
})

test("registros sobre un bus: copiar B en A (ejemplo de los apuntes)", () => {
  const program = parseBusProgram("READ_A\nREAD_B WRITE_A\nREAD_A", 2)
  assert.ok(program.ok)
  const steps = simulateBus(2, "11", "01", program.cycles)
  assert.deepEqual(steps.map((s) => s.bus), ["11", "01", "01"])
  assert.deepEqual(steps.map((s) => s.a), ["11", "01", "01"])
  assert.deepEqual(steps.map((s) => s.b), ["01", "01", "01"])
})

test("registros sobre un bus: cortocircuito y alta impedancia", () => {
  const program = parseBusProgram("READ_A READ_B\nWRITE_A\nIN=10 WRITE_B\nREAD_A READ_B", 2)
  assert.ok(program.ok)
  const steps = simulateBus(2, "11", "01", program.cycles)
  assert.ok(steps[0].problem?.includes("cortocircuito"))
  assert.ok(steps[1].problem?.includes("alta impedancia"))
  assert.equal(steps[2].b, "10")
  assert.ok(steps[3].problem)
  assert.equal(parseBusProgram("FOO", 2).ok, false)
})

// ── Datagrama IPv4 y TCP ────────────────────────────────────────────────────

test("cabecera IPv4 de referencia con su suma de comprobación", () => {
  const { bytes, checksum } = buildHeader({ tos: 0, totalLength: 0x73, id: 0, df: true, mf: false, offset: 0, ttl: 0x40, protocol: 0x11, source: 0xc0a80001, destination: 0xc0a800c7 })
  assert.equal(checksum, 0xb861)
  assert.ok(checksumVerifies(bytes))
  assert.equal(bytes[6], 0x40)
})

test("fragmentación: 4000 bytes por un enlace de 1500", () => {
  const result = fragment(4000, 5, 1500)
  assert.ok(result.ok && result.needed)
  assert.deepEqual(result.fragments.map((f) => [f.dataLength, f.offsetUnits, f.mf, f.totalLength]), [
    [1480, 0, true, 1500],
    [1480, 185, true, 1500],
    [1020, 370, false, 1040],
  ])
  assert.equal(fragment(4000, 5, 1500, { df: true }).ok, false)
  assert.equal(fragment(1000, 5, 1500).ok && (fragment(1000, 5, 1500) as { needed: boolean }).needed, false)
  // Con MTU 1000: por fragmento caben floor(980/8)*8 = 976 bytes.
  const small = fragment(2000, 5, 1000)
  assert.ok(small.ok && small.perFragment === 976)
  // Todos los fragmentos suman los datos originales.
  assert.ok(small.ok && small.fragments.reduce((sum, f) => sum + f.dataLength, 0) === 1980)
})

test("TCP: apretón de manos y cierre", () => {
  const segments = connection(2000, 5000, 10, 0)
  assert.deepEqual(segments.slice(0, 3).map((s) => [s.flags.join("+"), s.seq, s.ack]), [["SYN", 2000, null], ["SYN+ACK", 5000, 2001], ["ACK", 2001, 5001]])
  assert.deepEqual([segments[3].seq, segments[3].length, segments[4].ack], [2001, 10, 2011])
  assert.equal(connection(2 ** 32 - 1, 0, 0, 0)[1].ack, 0)
})

test("TCP: ventana deslizante con una pérdida (retransmite el segmento y los siguientes)", () => {
  const result = slidingWindow({ total: 10, mss: 2, window: 6, lost: [2] })
  assert.ok(result.ok)
  assert.equal(result.segments, 5)
  assert.deepEqual(result.rounds.map((r) => [r.base, r.ack, r.timeout, r.sent.map((s) => s.status[0] + (s.retransmission ? "'" : ""))]), [
    [0, 2, true, ["r", "p", "d"]],
    [2, 8, false, ["r'", "r'", "r"]],
    [8, 10, false, ["r"]],
  ])
})

test("TCP: ventana sin pérdidas y validaciones", () => {
  const result = slidingWindow({ total: 1000, mss: 100, window: 300, lost: [] })
  assert.ok(result.ok)
  assert.equal(result.rounds.length, 4)
  assert.equal(result.rounds[result.rounds.length - 1].ack, 1000)
  assert.equal(slidingWindow({ total: 10, mss: 20, window: 10, lost: [] }).ok, false)
  assert.equal(slidingWindow({ total: 1e6, mss: 1, window: 10, lost: [] }).ok, false)
})

// ── Modulación ──────────────────────────────────────────────────────────────

test("modulación: ejemplos de los apuntes", () => {
  assert.deepEqual(modulate("0011", "qpsk").map((s) => s.value), [225, 45])
  assert.deepEqual(modulate("00011011", "pam5").map((s) => s.value), [-2, -1, 1, 2])
  assert.equal(demodulate([225, 45], "qpsk"), "0011")
  assert.equal(demodulate([-2, 1, 2, -1], "pam5"), "00101101")
  assert.equal(demodulate([50, 350], "qpsk"), "1110") // cae al más cercano: 45° y 315°
  assert.equal(bitRate(125e6, 2, 4), 1e9)
})
