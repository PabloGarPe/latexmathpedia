import { test } from "node:test"
import assert from "node:assert/strict"
import { parseProgram } from "./mips.ts"
import { decodeWord, encodeProgram, hex } from "./mips-encoding.ts"

// Palabras obtenidas con llvm-mc -triple=mips64 (dmul y ddiv con -mcpu=mips64r6).
const ORACLE: [string, string][] = [
  ["dadd r1, r2, r3", "0043082C"], ["dsub r4, r5, r6", "00A6202E"], ["and r1, r2, r3", "00430824"], ["or r1, r2, r3", "00430825"],
  ["xor r1, r2, r3", "00430826"], ["nor r1, r2, r3", "00430827"], ["slt r1, r2, r3", "0043082A"], ["sltu r1, r2, r3", "0043082B"],
  ["daddu r1, r2, r3", "0043082D"], ["dsubu r1, r2, r3", "0043082F"], ["dmul r1, r2, r3", "0043089C"], ["ddiv r1, r2, r3", "0043089E"],
  ["daddi r1, r0, 200", "600100C8"], ["daddiu r1, r2, -1", "6441FFFF"], ["addi r1, r2, 5", "20410005"], ["andi r1, r2, 255", "304100FF"],
  ["ori r1, r2, 255", "344100FF"], ["xori r1, r2, 255", "384100FF"], ["slti r1, r2, -3", "2841FFFD"], ["lui r1, 0x1234", "3C011234"],
  ["ld r2, 8(r3)", "DC620008"], ["sd r2, -8(r3)", "FC62FFF8"], ["lw r2, 4(r3)", "8C620004"], ["sw r2, 4(r3)", "AC620004"],
  ["lb r2, 1(r3)", "80620001"], ["lbu r2, 1(r3)", "90620001"], ["lh r2, 2(r3)", "84620002"], ["lhu r2, 2(r3)", "94620002"],
  ["lwu r2, 4(r3)", "9C620004"], ["sb r2, 1(r3)", "A0620001"], ["sh r2, 2(r3)", "A4620002"],
  ["dsll r1, r2, 4", "00020938"], ["dsrl r1, r2, 4", "0002093A"], ["dsra r1, r2, 4", "0002093B"],
  ["sll r1, r2, 4", "00020900"], ["srl r1, r2, 4", "00020902"], ["sra r1, r2, 4", "00020903"],
]

test("codificación contrastada con llvm-mc", () => {
  for (const [text, word] of ORACLE) {
    const parsed = parseProgram(text)
    assert.ok(parsed.ok, text)
    const encoded = encodeProgram(parsed.program, 0)
    assert.ok(encoded.ok, text)
    assert.equal(hex(encoded.items[0].word, 8), word, text)
  }
})

test("saltos: desplazamiento en instrucciones y destino de j", () => {
  const parsed = parseProgram("a: beq r1, r2, c\nbne r1, r2, a\nblez r1, c\nbgtz r1, c\nbltz r1, c\nbgez r1, c\nc: j c")
  assert.ok(parsed.ok)
  const encoded = encodeProgram(parsed.program, 0)
  assert.ok(encoded.ok)
  // beq a c: destino índice 6 → desplazamiento 5; bne a a: índice 0 → −2.
  assert.deepEqual(encoded.items.slice(0, 2).map((i) => hex(i.word, 8)), ["10220005", "1422FFFE"])
  // j al índice 6 con base 0xD0000000: 0xD0000018 → inmediato 0x0000006 + 0x34000000 (0xD0000018 >> 2).
  const high = encodeProgram(parsed.program, 0xd0000000)
  assert.ok(high.ok)
  assert.equal(hex(high.items[6].word, 8), hex(0x08000000 + (((0xd0000000 + 24) / 4) % 2 ** 26), 8))
  // llvm-mc: blez/bgtz/bltz/bgez $1, 4 → offset 1
  const short = parseProgram("blez r1, x\nx: nop")
  assert.ok(short.ok)
  const e = encodeProgram(short.program, 0)
  assert.ok(e.ok)
  assert.equal(hex(e.items[0].word, 8), "18200000")
})

test("desensamblado: ida y vuelta de las palabras de la tabla", () => {
  for (const [text, word] of ORACLE) {
    const decoded = decodeWord(parseInt(word, 16))
    assert.ok(decoded, word)
    const again = parseProgram(decoded.text)
    assert.ok(again.ok, decoded.text)
    const encoded = encodeProgram(again.program, 0)
    assert.ok(encoded.ok)
    assert.equal(hex(encoded.items[0].word, 8), word, `${text} → ${decoded.text}`)
  }
})
