import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { parseRequests, scheduleDisk, type DiskAlgorithm, type Direction } from "./disk.ts"

// Ejemplo de Silberschatz, «Operating System Concepts»: 200 cilindros (0–199), cabeza en 53 y la cola
// 98, 183, 37, 122, 14, 124, 65, 67.
const QUEUE = [98, 183, 37, 122, 14, 124, 65, 67]
const run = (algorithm: DiskAlgorithm, direction: Direction = "up") => scheduleDisk(QUEUE, 53, direction, algorithm, 200)

describe("planificación de disco", () => {
  test("FCFS recorre 640 cilindros", () => assert.equal(run("fcfs").movement, 640))
  test("SSTF recorre 236 cilindros, en el orden del libro", () => {
    const result = run("sstf")
    assert.equal(result.movement, 236)
    assert.deepEqual(result.order, [65, 67, 37, 14, 98, 122, 124, 183])
  })
  test("SCAN hacia abajo recorre 236 cilindros (baja hasta el 0)", () => {
    const result = run("scan", "down")
    assert.equal(result.movement, 236)
    assert.deepEqual(result.order, [37, 14, 65, 67, 98, 122, 124, 183])
    assert.deepEqual(result.path.map((p) => p.cylinder).slice(0, 5), [53, 37, 14, 0, 65])
  })
  test("SCAN hacia arriba: sube hasta el 199 y vuelve → 146 + 185 = 331", () => assert.equal(run("scan", "up").movement, (199 - 53) + (199 - 14)))
  test("LOOK hacia abajo recorre 208 cilindros", () => assert.equal(run("look", "down").movement, 208))
  test("LOOK hacia arriba: hasta 183 y de vuelta hasta 14 → 130 + 169", () => assert.equal(run("look", "up").movement, 130 + 169))
  test("C-SCAN hacia arriba: 146 + 199 (retorno) + 37 = 382; sin contar el retorno, 183", () => {
    const result = run("cscan", "up")
    assert.equal(result.movement, 146 + 199 + 37)
    assert.equal(result.movementWithoutReturn, 146 + 37)
    assert.deepEqual(result.order, [65, 67, 98, 122, 124, 183, 14, 37])
  })
  test("C-LOOK hacia arriba: 130 + 169 (retorno) + 23 = 322; sin contar el retorno, 153", () => {
    const result = run("clook", "up")
    assert.equal(result.movement, 130 + 169 + 23)
    assert.equal(result.movementWithoutReturn, 130 + 23)
    assert.deepEqual(result.order, [65, 67, 98, 122, 124, 183, 14, 37])
  })
  test("C-SCAN y C-LOOK hacia abajo son simétricos", () => {
    assert.deepEqual(run("cscan", "down").order, [37, 14, 183, 124, 122, 98, 67, 65])
    assert.deepEqual(run("clook", "down").order, [37, 14, 183, 124, 122, 98, 67, 65])
  })
  test("todas las peticiones se atienden una vez", () => {
    for (const alg of ["fcfs", "sstf", "scan", "cscan", "look", "clook"] as const)
      for (const dir of ["up", "down"] as const) assert.deepEqual([...run(alg, dir).order].sort((a, b) => a - b), [...QUEUE].sort((a, b) => a - b), `${alg} ${dir}`)
  })
  test("sin peticiones al otro lado no se va hasta el extremo", () => {
    assert.equal(scheduleDisk([60, 70], 53, "up", "scan", 200).movement, 17)
  })
  test("lectura de peticiones", () => {
    assert.deepEqual(parseRequests("98 183, 37", 200), { ok: true, value: [98, 183, 37] })
    for (const bad of ["", "200", "a", "-1"]) assert.equal(parseRequests(bad, 200).ok, false, bad)
  })
})
