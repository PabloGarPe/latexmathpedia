import { test } from "node:test"
import assert from "node:assert/strict"
import { parseProgram, type Instr } from "./mips.ts"
import { BASE_CONFIG, simulate, timingCells, type PipelineConfig } from "./pipeline.ts"

const load = (source: string): Instr[] => {
  const result = parseProgram(source)
  assert.ok(result.ok, JSON.stringify(result))
  return result.program
}
const run = (source: string, patch: Partial<PipelineConfig> = {}) => simulate(load(source), { ...BASE_CONFIG, ...patch })
const row = (source: string, patch: Partial<PipelineConfig>, seq: number) => {
  const r = run(source, patch)
  return timingCells(r.timings[seq], r.usesMulti, { ...BASE_CONFIG, ...patch }).map((c) => `${c.cycle}:${c.label}`).join(" ")
}

const EJ16 = `dmul r2, r5, r6
xor r1, r10, r3
dmul r4, r6, r8
ld r3, 100(r2)`
const EJ16_CFG = { mulLatency: 4 }

test("ej. 16.1: unidad no segmentada y terminación fuera de orden = 12 ciclos", () => {
  const r = run(EJ16, EJ16_CFG)
  assert.equal(r.cycles, 12)
  assert.equal((r.cycles - 4) / r.count, 2)
  assert.equal(row(EJ16, EJ16_CFG, 0), "1:IF 2:ID 3:EXB 4:EXB 5:EXB 6:EXB 7:MEM 8:WB")
  assert.equal(row(EJ16, EJ16_CFG, 1), "2:IF 3:ID 4:EXA 5:MEM 6:WB")
  assert.equal(row(EJ16, EJ16_CFG, 2), "3:IF 4:ID 5:ID 6:ID 7:EXB 8:EXB 9:EXB 10:EXB 11:MEM 12:WB")
  assert.equal(row(EJ16, EJ16_CFG, 3), "4:IF 5:IF 6:IF 7:ID 8:ID 9:EXA 10:MEM 11:WB")
})

test("ej. 16.3: excepciones precisas = 13 ciclos; 16.4 con multiplicador segmentado = 11", () => {
  assert.equal(run(EJ16, { ...EJ16_CFG, precise: true }).cycles, 13)
  const r = run(EJ16, { ...EJ16_CFG, precise: true, mulPipelined: true })
  assert.equal(r.cycles, 11)
  assert.equal((r.cycles - 4) / r.count, 1.75)
})

test("ej. 17: una detención por RAW (9 ciclos) y reordenado sin ella (8)", () => {
  const a = run(`dadd r9, r5, r7
xor r4, r6, r7
ori r9, r6, 1
ld r3, 100(r4)`)
  assert.equal(a.cycles, 9)
  const b = run(`xor r4, r6, r7
dadd r9, r5, r7
ori r9, r6, 1
ld r3, 100(r4)`)
  assert.equal(b.cycles, 8)
})

test("ej. 18: las rutas EX→EX y MEM→EX ahorran 2 ciclos", () => {
  const code = `dadd r9, r5, r7
xor r2, r6, r7
ld r4, 100(r9)
dsub r2, r4, r9`
  const none = run(code)
  const basic = run(code, { forwarding: "basic" })
  assert.equal(none.cycles - basic.cycles, 2)
  const uses = basic.routes.map((u) => `${u.route}:${u.register}`)
  assert.ok(uses.includes("MEM→EX:r4"))
})

const EJ19 = `ori r1, r0, 2
startf: beqz r1, endf
daddi r1, r1, -1
j startf
endf: ld r5, 100(r3)`
test("ej. 19: evaluación en ID con todas las rutas = 19 ciclos; siempre no tomado 17; 2 bits 16", () => {
  const all = { forwarding: "all", branchEval: "id" } as const
  assert.equal(run(EJ19, all).cycles, 19)
  assert.equal(run(EJ19, { ...all, prediction: "nt" }).cycles, 17)
  const bht = run(EJ19, { ...all, prediction: "bht", bhtInit: 1 })
  assert.equal(bht.cycles, 16)
})

const EJ21 = `daddi r3, r0, 5
ddiv r2, r4, r5
xor r3, r6, r8
dsub r2, r9, r10`
test("ej. 21: sin renombrado 10 ciclos, con renombrado 9", () => {
  const cfg = { forwarding: "all", mulLatency: 4 } as const
  const plain = run(EJ21, cfg)
  const renamed = run(EJ21, { ...cfg, rename: true })
  assert.equal(plain.cycles, 10)
  assert.equal(renamed.cycles, 9)
  assert.deepEqual(renamed.rename?.changed.map((c) => `${c.arch}->${c.phys}`), ["r2->rr35", "r3->rr34"])
})

test("examen 23-10-2020, ej. 3: 17 ciclos, 13 sin el transitorio", () => {
  const code = `bne r4, r4, labdst
ori r2, r4, -70
labdst: dmul r5, r8, r2
ld r8, 8(r7)
xori r5, r8, -2`
  const r = run(code, { mulLatency: 2 })
  assert.equal(r.cycles, 17)
  assert.equal(r.cycles - 4, 13)
  const sum = Object.fromEntries(r.stalls.map((s) => [s.kind, s.cycles]))
  assert.equal(sum.control, 3)
})

test("examen, ej. 4: siempre no tomado y 2 bits (BHT final)", () => {
  const code = `ori r1, r0, 40
loop: beqz r1, endloop
daddi r1, r1, -4
dsub r3, r7, r6
j loop
endloop: sd r3, 100(r0)
xor r3, r3, r3`
  const nt = run(code, { prediction: "nt" })
  assert.equal(nt.predicted, 10)
  assert.equal(nt.mispredicted, 1)
  const bht = run(code, { prediction: "bht", bhtInit: 1 })
  assert.deepEqual(bht.bht.map((e) => `${e.index}:${e.state}`), ["1:1", "4:3"])
})
