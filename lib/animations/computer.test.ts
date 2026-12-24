import assert from "node:assert/strict"
import test from "node:test"
import { addition, bitsOf, count, doubling, firstData, firstKeys, INSTRUCTIONS, isEdge, ORIGIN, sampled, schedule, settle, SLOTS, TIME, trace, type Bit, type Latch } from "./computer.ts"
import { assemble } from "../tools/digital/ct-assembler.ts"
import { run } from "../tools/digital/ct-cpu.ts"
import { OPS } from "../tools/digital/ct-isa.ts"
import { simulateFlipFlop } from "../tools/digital/sequential.ts"

test("la suma de 4 bits y sus dos desbordamientos", () => {
  for (let a = 0; a < 16; a++)
    for (let b = 0; b < 16; b++) {
      const { result, flags, signed, stages } = addition(a, b)
      assert.equal(result, (a + b) % 16)
      assert.equal(flags.c, a + b > 15 ? 1 : 0)
      assert.equal(flags.o, signed[0] + signed[1] === signed[2] ? 0 : 1)
      assert.deepEqual(stages.map(({ sum }) => sum), bitsOf(result))
    }
})

test("el lazo de dos NOR recuerda", () => {
  let state: Latch = settle({ s: 0, r: 1, q: 0, nq: 1 })
  const go = (s: Bit, r: Bit) => (state = settle({ ...state, s, r }))
  assert.deepEqual(go(0, 0), { s: 0, r: 0, q: 0, nq: 1 })
  assert.deepEqual(go(1, 0), { s: 1, r: 0, q: 1, nq: 0 })
  assert.deepEqual(go(0, 0), { s: 0, r: 0, q: 1, nq: 0 })
  assert.deepEqual(go(1, 1), { s: 1, r: 1, q: 0, nq: 0 })
  assert.deepEqual(go(0, 1), { s: 0, r: 1, q: 0, nq: 1 })
})

test("el biestable D copia la entrada solo en los flancos", () => {
  assert.equal(firstData.length, SLOTS)
  const q = sampled(firstData)
  const inputs = firstData.filter((_, slot) => isEdge(slot))
  const theirs = simulateFlipFlop("D", 0, [inputs]).map(({ after }) => after)
  assert.deepEqual(q.filter((_, slot) => isEdge(slot)), theirs)
  for (let slot = 1; slot < SLOTS; slot++) if (!isEdge(slot)) assert.equal(q[slot], q[slot - 1])
})

test("el programa duplica, y todos sus códigos salen en los apuntes", () => {
  for (let n = 1; n <= 4; n++) {
    const { words, steps, result } = doubling(n)
    assert.equal(result, 2 * n)
    assert.equal(steps.length, 3 * (1 + 4 * n))
    assert.equal(words.length, 5)
    assert.equal(words[0].word, 0x2000 + n)
    assert.ok(words.every(({ word }) => OPS.find(({ code, cond }) => code === word >> 11 && (cond === undefined || cond === ((word >> 8) & 7)))?.confirmed))
    assert.deepEqual(steps[steps.length - 1].regs, [0, 2 * n])
    assert.ok(steps.every(({ phase, pc, at }) => (phase === 0 ? pc === at : phase === 1 ? pc === at + 1 : true)))
  }
})

test("las señales de control dejan lo mismo que el simulador", () => {
  const load = (name: string, value: number) => `MOVL ${name}, ${value & 255}\nMOVH ${name}, ${value >> 8}`
  for (const { value, text, r1, r2, address, data } of INSTRUCTIONS) {
    const { cycles, text: shown } = trace(value)
    assert.equal(shown, text)
    const program = assemble(`ORIGEN 0100h\nINICIO i\n.PILA 10h\n.CODIGO\ni: ${load("r3", address)}\n${load("r4", data)}\nMOV [r3], r4\n${load("r1", r1)}\n${load("r2", r2)}\n${text}\nFIN`)
    assert.ok(program.ok)
    const { machine } = run(program.program, [], 100)
    const last = cycles[cycles.length - 1]
    assert.deepEqual([last.parts.R1, last.parts.R2, last.data], [machine.regs[1], machine.regs[2], machine.memory[address]], text)
    assert.equal(last.parts.PC, ORIGIN + 1)
    assert.equal(cycles.length, 6)
    assert.equal(cycles[2].parts.IR, trace(value).word)
  }
})

test("con interrupciones casi todo el tiempo es trabajo; preguntando, nada", () => {
  const [asking, told] = [schedule(firstKeys, true), schedule(firstKeys, false)]
  assert.equal(asking.length, TIME)
  assert.deepEqual([count(asking, "trabajo"), count(asking, "lee")], [0, 2])
  assert.deepEqual([count(told, "trabajo"), count(told, "rutina")], [18, 2])
  assert.deepEqual(told.slice(6, 11), ["trabajo", "salva", "rutina", "vuelve", "trabajo"])
  // Dos pulsaciones seguidas: la segunda espera en el buffer a que acabe la rutina.
  assert.equal(count(schedule([6, 7], false), "rutina"), 2)
})
