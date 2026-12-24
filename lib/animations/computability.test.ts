import assert from "node:assert/strict"
import test from "node:test"
import { BEAVER_ROWS, contrary, copyInto, encode, FIRST_TRY, INPUTS, LONGEST, MACHINES, ones, RECORD, runBeaver, runSum, runTape, SLOTS, SUM_LINES, TABLE, turns, WAITING, type Choice } from "./computability.ts"
import { parseTm, simulateTm } from "../tools/automata/turing.ts"

const [sum, double, endless] = MACHINES
const tape = { width: 13, origin: 1, limit: 200 }

test("la suma y el doble dan lo que deben, y paran en su estado final", () => {
  for (let x = 0; x <= 3; x++) {
    for (let y = 0; y <= 3; y++) {
      const { frames, halted } = runTape(sum.rules, encode([x, y]), tape)
      const last = frames[frames.length - 1]
      assert.ok(halted)
      assert.equal(last.state, sum.final)
      assert.equal(ones(last.tape), x + y)
      assert.equal(frames.length - 1, x + 3)
    }
    const { frames, halted } = runTape(double.rules, encode([x]), tape)
    const last = frames[frames.length - 1]
    assert.ok(halted, `2·${x}`)
    assert.equal(last.state, double.final)
    assert.equal(ones(last.tape), 2 * x)
    assert.equal(runTape(endless.rules, encode([x]), tape).halted, false)
  }
})

test("coincide con el simulador de máquinas de Turing de las herramientas", () => {
  for (const machine of [sum, double]) {
    const text = machine.rules.map(({ from, read, to, write, act }) => `${from}, ${read} -> ${act === "H" ? "fin" : to}, ${write}, ${act === "I" ? "L" : act === "D" ? "R" : "S"}`).join("\n")
    const parsed = parseTm(text, "q0", "fin", "0")
    assert.ok(parsed.ok, parsed.ok ? "" : parsed.error)
    const input = machine.inputs === 2 ? encode([2, 1]) : encode([3])
    const theirs = simulateTm(parsed.value, input).steps.map(({ config }) => config.tape.filter((cell) => cell === "1").length)
    assert.deepEqual(runTape(machine.rules, input, tape).frames.map((frame) => ones(frame.tape)), theirs)
  }
})

test("el programa While suma lo mismo que la máquina", () => {
  for (let x = 0; x <= 3; x++)
    for (let y = 0; y <= 3; y++) {
      const states = runSum(x, y)
      assert.equal(states[states.length - 1].values[0], x + y)
      assert.equal(states.length - 1, 3 * y + 2)
      assert.ok(states.every(({ line }) => line === null || (line >= 0 && line < SUM_LINES.length - 1)))
    }
})

test("con dos estados, nadie pasa de 4 unos ni de 6 pasos", () => {
  const options: Choice[] = ([0, 1] as const).flatMap((write) => (["I", "D", "H"] as const).flatMap((act) => (["q0", "q1"] as const).map((to) => ({ write, act, to }))))
  let [most, longest] = [0, 0]
  for (const a of options) for (const b of options) for (const c of options) for (const d of options) {
    const { frames, halted } = runBeaver([a, b, c, d])
    if (!halted) continue
    most = Math.max(most, ones(frames[frames.length - 1].tape))
    longest = Math.max(longest, frames.length - 1)
  }
  assert.deepEqual([most, longest], [4, LONGEST])
  assert.ok(LONGEST < BEAVER_ROWS - 1)
  const record = runBeaver(RECORD)
  assert.deepEqual([record.halted, ones(record.frames[record.frames.length - 1].tape), record.frames.length - 1], [true, 4, 6])
  const first = runBeaver(FIRST_TRY)
  assert.deepEqual([first.halted, ones(first.frames[first.frames.length - 1].tape)], [true, 2])
  assert.equal(SLOTS.length, 4)
})

test("quién para y cuánto tarda", () => {
  const [one, two, collatz] = WAITING.map((program) => INPUTS.map((x) => turns(program, x)))
  assert.deepEqual(one, INPUTS)
  assert.deepEqual(two, INPUTS.map((x) => (x % 2 ? (x - 1) / 2 : null)))
  assert.equal(collatz[26], 111)
  assert.ok(collatz.every((count) => count !== null && count <= 111))
})

test("el contrario de la diagonal no está en la tabla, ni copiándolo dentro", () => {
  const same = (a: boolean[], b: boolean[]) => a.every((cell, i) => cell === b[i])
  assert.ok(TABLE.every((row) => row.length === TABLE.length && !same(row, contrary(TABLE))))
  for (let i = 0; i < TABLE.length; i++) {
    const copied = copyInto(TABLE, i)
    assert.deepEqual(copied[i].map((cell, j) => cell === contrary(copied)[j]), TABLE.map((_, j) => j !== i))
  }
})
