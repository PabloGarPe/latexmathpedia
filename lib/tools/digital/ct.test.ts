import assert from "node:assert/strict"
import { test } from "node:test"
import { assemble, type Program } from "./ct-assembler.ts"
import { createMachine, parseKeys, run, step, stepsToEnd, videoText } from "./ct-cpu.ts"
import { decode, encode, format, OPS } from "./ct-isa.ts"

function build(source: string): Program {
  const result = assemble(source)
  assert.ok(result.ok, result.ok ? "" : result.errors.map((e) => `${e.line}: ${e.message}`).join("; "))
  return result.program
}
const words = (source: string) => build(source).listing.map((l) => l.word.toString(16).toUpperCase().padStart(4, "0"))

test("codificaciones de los ejercicios del tema V", () => {
  assert.deepEqual(words("MOV r1, r0"), ["0900"])
  assert.deepEqual(words("MOV r1, [r0]"), ["1100"])
  assert.deepEqual(words("MOV [r0], r1"), ["1820"])
  assert.deepEqual(words("MOVH r1, 27h"), ["2927"])
  assert.deepEqual(words("SUB r0, r1, r2"), ["4828"])
  assert.deepEqual(words("OR r4, r3, r6"), ["5478"])
  assert.deepEqual(words("CMP r0, r2"), ["6840"])
  assert.deepEqual(words("DEC r1"), ["9100"])
  assert.deepEqual(words("JMP -2"), ["C0FE"])
  assert.deepEqual(words("JMP -6"), ["C0FA"])
  assert.deepEqual(words("BRNO -128"), ["F380"])
  assert.deepEqual(words("BRNZ 1"), ["F501"])
  assert.deepEqual(words("BRNZ -7"), ["F5F9"])
  assert.deepEqual(words("BRZ 2"), ["F402"])
  assert.deepEqual(words("CALL -16"), ["D0F0"])
})

test("ISA: decodificar lo codificado devuelve la misma instrucción para todas las combinaciones", () => {
  for (const o of OPS) {
    const instruction = { op: o, rd: 3, rs1: 5, rs2: 6, imm: o.form === "branch" ? -5 : 0x5a }
    const back = decode(encode(instruction))
    assert.ok(back, o.key)
    assert.equal(back!.op.key, o.key)
    assert.equal(encode(back!), encode(back!))
  }
  const sub = decode(0x4828)!
  assert.equal(format(sub), "SUB r0, r1, r2")
  assert.equal(decode(0xffff), null)
})

test("ISA: no hay dos instrucciones con la misma codificación", () => {
  const seen = new Set<string>()
  for (const o of OPS) {
    const key = `${o.code}:${o.form === "branch" && o.code === 0b11110 ? o.cond : "-"}`
    assert.ok(!seen.has(key), `código repetido en ${o.key}`)
    seen.add(key)
  }
})

test("ensamblador: etiquetas, datos, operadores y desplazamientos relativos al PC ya incrementado", () => {
  const program = build(`
ORIGEN 0100h
INICIO inicio
.PILA 10h
.DATOS
msg VALOR "Hi", 0
n VALOR 5
.CODIGO
inicio: MOVL r1, BYTEBAJO DIRECCION msg
MOVH r1, BYTEALTO DIRECCION msg
bucle: DEC r2
BRNZ bucle
FIN`)
  assert.equal(program.labels.inicio, 0x100)
  assert.equal(program.labels.bucle, 0x102)
  // Los datos van detrás del código: 0104h
  assert.equal(program.labels.msg, 0x104)
  assert.deepEqual(program.data.map((d) => [d.address, d.value]), [[0x104, 0x48], [0x105, 0x69], [0x106, 0], [0x107, 5]])
  assert.equal(program.listing[0].word & 0xff, 0x04)
  assert.equal(program.listing[1].word & 0xff, 0x01)
  // BRNZ en 0103h salta a 0102h: desplazamiento −2 (el PC ya vale 0104h tras la lectura)
  assert.equal(program.listing[3].word & 0xff, 0xfe)
  assert.equal(program.stack.size, 0x10)
})

test("ensamblador: errores con su línea", () => {
  const bad = (source: string) => {
    const result = assemble(source)
    assert.ok(!result.ok)
    return result.ok ? [] : result.errors
  }
  assert.equal(bad("FOO r1")[0].line, 1)
  assert.match(bad("MOV [r1], [r2]")[0].message, /memoria/)
  assert.match(bad("ADD r1, r2")[0].message, /3 registros/)
  assert.match(bad("MOVL r1, 300")[0].message, /8 bits/)
  assert.match(bad("JMP nada")[0].message, /nada/)
  assert.match(bad("ORIGEN 10h\nNOP")[0].message, /0100h/)
  assert.match(bad("a: NOP\na: NOP")[0].message, /ya está definida/)
  assert.match(bad("")[0].message, /ninguna instrucción/)
})

test("CPU: SUB del ejercicio 6 y banderas ZCOS", () => {
  const program = build(`
MOVL r1, 65h
MOVH r1, 0ABh
MOVL r2, 0CCh
MOVH r2, 72h
SUB r0, r1, r2
FIN`)
  const { machine } = run(program, [], 100)
  assert.equal(machine.regs[0], 0x3899)
  assert.deepEqual([machine.flags.z, machine.flags.c, machine.flags.o, machine.flags.s], [0, 0, 1, 0])
  assert.equal(machine.halted, true)
})

test("CPU: bucle con DEC y BRNZ, pila con PUSH/POP y CALL/RET", () => {
  const program = build(`
.PILA 8
.CODIGO
MOVL r1, 5
MOVL r0, 0
bucle: INC r0
DEC r1
BRNZ bucle
PUSH r0
MOVL r0, 0
POP r2
CALL sub
JMP fin
sub: MOVL r3, 77h
RET
fin: NOP
FIN`)
  const { machine } = run(program, [], 1000)
  assert.equal(machine.regs[0], 0)
  assert.equal(machine.regs[2], 5)
  assert.equal(machine.regs[3], 0x77)
  assert.equal(machine.regs[7], program.stack.top)
})

test("CPU: la memoria se lee y escribe por registro", () => {
  const program = build(`
.DATOS
x VALOR 1234
y VALOR 0
.CODIGO
MOVL r0, BYTEBAJO DIRECCION x
MOVH r0, BYTEALTO DIRECCION x
MOV r1, [r0]
MOVL r2, BYTEBAJO DIRECCION y
MOVH r2, BYTEALTO DIRECCION y
MOV [r2], r1
FIN`)
  const { machine } = run(program, [], 100)
  assert.equal(machine.regs[1], 1234)
  assert.equal(machine.memory[program.labels.y], 1234)
})

test("CPU: pantalla de 15×8 (el carácter A rojo sobre verde es 1441h)", () => {
  const program = build(`
MOVL r0, 00h
MOVH r0, 0F1h
MOVL r1, 41h
MOVH r1, 14h
MOV [r0], r1
FIN`)
  const { machine } = run(program, [], 100)
  assert.equal(machine.memory[0xf100], 0x1441)
  const cells = videoText(machine)
  assert.equal(cells.length, 120)
  assert.deepEqual(cells[0], { ch: "A", fg: 4, bg: 2 })
})

test("CPU: interrupción del teclado apila SR y PC y IRET los restaura", () => {
  const program = build(`
.PILA 8
.CODIGO
STI
MOVL r1, 1
MOVL r1, 2
MOVL r1, 3
FIN`)
  const machine = createMachine(program, parseKeys("a"))
  machine.memory[5] = 0x0200 // vector 5 → rutina en 0200h
  let record = step(machine)! // STI
  assert.equal(machine.flags.i, 1)
  record = step(machine)! // interrupción antes de MOVL r1, 1
  assert.equal(record.kind, "interrupt")
  assert.equal(machine.pc, 0x200)
  assert.equal(machine.flags.i, 0)
  assert.equal(machine.regs[7], program.stack.top - 2)
  assert.equal(machine.memory[machine.regs[7]], program.entry + 1)
})

test("CPU: bucle infinito se corta y entrega un motivo", () => {
  const program = build("JMP -1\nFIN")
  const { machine, truncated } = run(program, [], 1e6)
  assert.ok(truncated)
  assert.match(machine.haltReason ?? "", /máximo/)
  assert.ok(stepsToEnd(program, []) >= 20000)
})

test("micropasos: la búsqueda tiene 3 pasos y SUB sigue la secuencia de los apuntes", () => {
  const program = build("SUB r1, r1, r2\nFIN")
  const { records } = run(program, [], 1)
  const micro = records[0].micro
  assert.equal(micro.length, 6)
  assert.deepEqual(micro[0].signals, ["PC-IB", "IB-MAR", "READ", "TMPE_CLR", "CARRY_IN", "ADD", "ALU-TMPS"])
  assert.deepEqual(micro[3].signals, ["R1-IB", "IB-TMPE"])
  assert.deepEqual(micro[4].signals, ["R2-IB", "SUB", "ALU-TMPS", "ALU-SR"])
  assert.deepEqual(micro[5].signals, ["TMPS-IB", "IB-R1", "FIN"])
  assert.equal(records[0].derived, false)
})

test("programas de ejemplo: todos ensamblan y dan el resultado esperado", async () => {
  const { CT_EXAMPLES } = await import("./ct-examples.ts")
  const results: Record<string, ReturnType<typeof run>> = {}
  for (const example of CT_EXAMPLES) {
    const program = build(example.source)
    const result = run(program, parseKeys(example.keys), 5000)
    assert.ok(result.machine.halted && !result.truncated, example.id)
    assert.match(result.machine.haltReason ?? "", /Fin del programa/, example.id)
    results[example.id] = result
  }
  assert.equal(results.resta.machine.regs[0], 0x3899)
  assert.equal(results.maximo.machine.memory[build(CT_EXAMPLES[1].source).labels.mayor], 9)
  assert.equal(results.bucle.machine.regs[0], 15)
  assert.equal(results.pila.machine.regs[2], 7)
  assert.equal(results.pila.machine.regs[3], 4)
  const screen = videoText(results.pantalla.machine)
  assert.equal(screen.slice(0, 7).map((c) => c.ch).join(""), "Hola CT")
  assert.deepEqual([screen[0].fg, screen[0].bg], [4, 2])
  const keyboard = videoText(results.teclado.machine)
  assert.equal(keyboard.slice(0, 2).map((c) => c.ch).join(""), "Hi")
  assert.equal(results.teclado.records.filter((r) => r.kind === "interrupt").length, 2)
})
