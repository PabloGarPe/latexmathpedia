import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { parseProcesses, schedule, type Algorithm, type Process } from "./scheduling.ts"

const proc = (name: string, arrival: number, burst: number, priority = 0): Process => ({ name, arrival, burst, priority })
const order = (processes: Process[], algorithm: Algorithm, quantum?: number) =>
  schedule(processes, algorithm, quantum).segments.map((s) => `${s.name ?? "-"}@${s.start}-${s.end}`).join(" ")

// Ejemplos de libro (Silberschatz, «Operating System Concepts»): las esperas medias están publicadas.
describe("planificación de procesos", () => {
  test("FCFS: 24, 3 y 3 → espera media 17", () => {
    const result = schedule([proc("P1", 0, 24), proc("P2", 0, 3), proc("P3", 0, 3)], "fcfs")
    assert.equal(result.averages.waiting, 17)
    assert.equal(result.total, 30)
  })

  test("Round Robin con quantum 4: 24, 3 y 3 → espera media 5,66…", () => {
    const result = schedule([proc("P1", 0, 24), proc("P2", 0, 3), proc("P3", 0, 3)], "rr", 4)
    assert.ok(Math.abs(result.averages.waiting - 17 / 3) < 1e-12)
    assert.equal(order([proc("P1", 0, 24), proc("P2", 0, 3), proc("P3", 0, 3)], "rr", 4), "P1@0-4 P2@4-7 P3@7-10 P1@10-30")
  })

  const mixed = [proc("P1", 0, 8), proc("P2", 1, 4), proc("P3", 2, 9), proc("P4", 3, 5)]
  test("SRTF con llegadas distintas → espera media 6,5", () => {
    const result = schedule(mixed, "srtf")
    assert.equal(result.averages.waiting, 6.5)
    assert.equal(order(mixed, "srtf"), "P1@0-1 P2@1-5 P4@5-10 P1@10-17 P3@17-26")
  })
  test("SJF sin expropiación → espera media 7,75", () => {
    assert.equal(schedule(mixed, "sjf").averages.waiting, 7.75)
  })
  test("FCFS con las mismas llegadas → espera media 8,75", () => {
    assert.equal(schedule(mixed, "fcfs").averages.waiting, 8.75)
  })

  test("prioridades sin expropiación: P2, P5, P1, P3, P4 → espera media 8,2", () => {
    const set = [proc("P1", 0, 10, 3), proc("P2", 0, 1, 1), proc("P3", 0, 2, 4), proc("P4", 0, 1, 5), proc("P5", 0, 5, 2)]
    const result = schedule(set, "prio")
    assert.equal(result.averages.waiting, 8.2)
    assert.deepEqual(result.segments.map((s) => s.name), ["P2", "P5", "P1", "P3", "P4"])
  })

  test("prioridades con expropiación: el que llega con más prioridad quita la CPU", () => {
    assert.equal(order([proc("A", 0, 4, 2), proc("B", 1, 2, 1)], "prio-p"), "A@0-1 B@1-3 A@3-6")
    assert.equal(order([proc("A", 0, 4, 2), proc("B", 1, 2, 1)], "prio"), "A@0-4 B@4-6")
  })

  test("CPU ociosa hasta la primera llegada y entre procesos", () => {
    const result = schedule([proc("A", 2, 2), proc("B", 7, 1)], "fcfs")
    assert.deepEqual(result.segments, [
      { name: null, start: 0, end: 2 },
      { name: "A", start: 2, end: 4 },
      { name: null, start: 4, end: 7 },
      { name: "B", start: 7, end: 8 },
    ])
    assert.equal(result.utilization, 3 / 8)
  })

  test("Round Robin: el que llega al agotarse el quantum entra antes que el expulsado", () => {
    assert.equal(order([proc("A", 0, 4), proc("B", 2, 1)], "rr", 2), "A@0-2 B@2-3 A@3-5")
  })

  test("tiempos de retorno, espera y respuesta", () => {
    const stats = schedule([proc("A", 0, 3), proc("B", 1, 2)], "fcfs").stats
    assert.deepEqual(stats.map((s) => [s.turnaround, s.waiting, s.response]), [[3, 0, 0], [4, 2, 2]])
  })

  test("cambios de contexto", () => {
    assert.equal(schedule([proc("A", 0, 4), proc("B", 2, 1)], "rr", 2).contextSwitches, 2)
  })

  test("lectura de la tabla", () => {
    const parsed = parseProcesses("P1 0 8 2\nP2, 1, 4  # comentario\n\n")
    assert.ok(parsed.ok)
    assert.deepEqual(parsed.value, [proc("P1", 0, 8, 2), proc("P2", 1, 4, 0)])
    for (const bad of ["", "P1 0", "P1 0 0", "P1 a 3", "P1 0 2\nP1 1 2", "P1 -1 2"]) assert.equal(parseProcesses(bad).ok, false, bad)
  })
})
