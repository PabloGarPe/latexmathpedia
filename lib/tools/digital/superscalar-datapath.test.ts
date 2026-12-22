import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { compare, instructionTime, TYPES, type Mix } from "./datapath.ts"
import { parseProgram } from "./mips.ts"
import { DEFAULT_LATENCIES, DEFAULT_RESOURCES, schedule } from "./superscalar.ts"

const prog = (text: string) => {
  const r = parseProgram(text)
  assert.ok(r.ok)
  return r.program
}
const run = (text: string, over: Partial<typeof DEFAULT_RESOURCES> = {}, lat = DEFAULT_LATENCIES) => schedule(prog(text), { ...DEFAULT_RESOURCES, ...over }, lat)

suite("superescalar en orden", () => {
  test("dos independientes salen juntas, la dependiente espera", () => {
    const r = run("dadd r1, r2, r3\ndadd r4, r5, r6\ndadd r7, r1, r4")
    assert.deepEqual(r.issued.map((i) => i.cycle), [1, 1, 2])
    assert.equal(r.cycles, 2)
    assert.equal(r.ipc, 1.5)
  })
  test("RAW con carga: latencia 2", () => {
    const r = run("ld r1, 0(r2)\ndadd r3, r1, r4")
    assert.deepEqual(r.issued.map((i) => i.cycle), [1, 3])
    assert.equal(r.issued[1].why.reason, "RAW")
  })
  test("escalar (W = 1) emite una por ciclo", () => {
    const r = run("dadd r1, r2, r3\ndadd r4, r5, r6\ndadd r7, r8, r9", { width: 1 })
    assert.deepEqual(r.issued.map((i) => i.cycle), [1, 2, 3])
  })
  test("un puerto de memoria", () => {
    const r = run("ld r1, 0(r2)\nld r3, 8(r2)")
    assert.deepEqual(r.issued.map((i) => i.cycle), [1, 2])
    assert.equal(r.issued[1].why.reason, "recurso")
  })
  test("emisión en orden: una detenida frena a las siguientes", () => {
    const r = run("ld r1, 0(r2)\ndadd r3, r1, r4\ndadd r5, r6, r7")
    assert.deepEqual(r.issued.map((i) => i.cycle), [1, 3, 3])
  })
  test("un lazo se sigue de verdad", () => {
    const r = run("daddi r1, r0, 3\nloop: daddi r1, r1, -1\nbnez r1, loop")
    assert.equal(r.issued.length, 1 + 3 * 2)
    assert.ok(r.cycles >= 4)
  })
  test("W mayor nunca empeora", () => {
    const text = "ld r1, 0(r2)\ndadd r3, r1, r4\ndadd r5, r6, r7\ndadd r8, r3, r5\nsd r8, 0(r9)"
    const cycles = [1, 2, 3, 4].map((width) => run(text, { width, integerUnits: 4, memoryPorts: 2 }).cycles)
    for (let i = 1; i < cycles.length; i++) assert.ok(cycles[i] <= cycles[i - 1])
  })
})

suite("camino de datos", () => {
  const times = { im: 200, regRead: 100, alu: 200, dm: 200, regWrite: 100 }
  const mix: Mix = { R: 52, lw: 25, sw: 10, beq: 11, j: 2 }
  test("tiempos clásicos de Patterson–Hennessy: lw 800 ps, R 600 ps, sw 700 ps, beq 500 ps, j 200 ps", () => {
    const t = Object.fromEntries(TYPES.map((x) => [x.id, instructionTime(x, times)]))
    assert.deepEqual(t, { R: 600, lw: 800, sw: 700, beq: 500, j: 200 })
  })
  test("monociclo 800 ps, segmentada 200 ps + registros", () => {
    const c = compare(times, mix, 0, 0, 1000)
    assert.equal(c.singleCycle, 800)
    assert.equal(c.pipelineCycle, 200)
    assert.equal(c.criticalType.id, "lw")
    assert.equal(c.speedupPipelineOverSingle, 4)
  })
  test("CPI multiciclo ponderado", () => {
    const c = compare(times, mix, 0, 0, 1)
    assert.ok(Math.abs(c.multiCpi - (0.52 * 4 + 0.25 * 5 + 0.1 * 4 + 0.11 * 3 + 0.02 * 3)) < 1e-9)
  })
  test("las detenciones y el desbalanceo reducen la aceleración", () => {
    assert.ok(compare(times, mix, 20, 0.3, 1000).speedupPipelineOverSingle < 4)
  })
})
