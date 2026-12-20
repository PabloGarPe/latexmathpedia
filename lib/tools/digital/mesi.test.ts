import { test } from "node:test"
import assert from "node:assert/strict"
import { parseOps, simulateMesi } from "./mesi.ts"

test("el ejemplo de cinco pasos de los apuntes", () => {
  const steps = simulateMesi(2, [
    { cpu: 0, write: false },
    { cpu: 1, write: false },
    { cpu: 0, write: true },
    { cpu: 1, write: false },
  ])
  assert.deepEqual(steps.map((s) => s.after.join("")), ["EI", "SS", "MI", "SS"])
  assert.equal(steps[3].writeBack, 0)
  assert.equal(steps[2].bus, "BusUpgr")
})

test("escritura sobre E sin tráfico, fallo de escritura invalida y aciertos no usan el bus", () => {
  const steps = simulateMesi(3, [
    { cpu: 0, write: false },
    { cpu: 0, write: true },
    { cpu: 0, write: false },
    { cpu: 1, write: true },
    { cpu: 2, write: true },
  ])
  assert.deepEqual(steps.map((s) => s.bus), ["BusRd", "—", "—", "BusRdX", "BusRdX"])
  assert.deepEqual(steps.map((s) => s.after.join("")), ["EII", "MII", "MII", "IMI", "IIM"])
  assert.equal(steps[3].writeBack, 0)
  assert.equal(steps[4].writeBack, 1)
})

test("entrada de accesos", () => {
  const ok = parseOps("P1L, P2E P1:L", 2)
  assert.ok(ok.ok)
  assert.deepEqual(ok.ops, [{ cpu: 0, write: false }, { cpu: 1, write: true }, { cpu: 0, write: false }])
  assert.ok(!parseOps("P3L", 2).ok)
  assert.ok(!parseOps("x", 2).ok)
})
