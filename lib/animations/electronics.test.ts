import assert from "node:assert/strict"
import test from "node:test"
import { BARRIER, barrierAt, canJump, chargeAt, circuitOf, depletionAt, drift, edgesOf, firstElectrons, floorAt, GATES, jumpers, LED, ledCurrent, levelsOf, LOAD, MODELS, outputLevel, outputOf, regulated, RHYTHMS, rowsOf, signalsOf, SILICON, topNet, WINDOW, ZENER, ZENER_FROM, zenerState, type Rhythm } from "./electronics.ts"
import { powerBreakdown, seriesDepth } from "../tools/electronics/cmos.ts"
import { shockley } from "../tools/electronics/diode.ts"

test("la tensión directa baja la barrera, la estrecha y deja pasar a más electrones", () => {
  const counts = [-0.5, 0, 0.4, 0.5, 0.6, 0.7].map(jumpers)
  assert.deepEqual(counts.slice(0, 3), [0, 0, 0])
  for (let i = 3; i < counts.length; i++) assert.ok(counts[i] > counts[i - 1])
  assert.ok(depletionAt(-0.5) > depletionAt(0) && depletionAt(0) > depletionAt(0.7))
  assert.equal(floorAt(1, 0), 0)
  assert.equal(floorAt(0, 0), BARRIER)
})

test("solo cruzan los que tienen energía, y ninguno queda por debajo del suelo", () => {
  for (const voltage of [-0.5, 0, 0.55, 0.7]) {
    let electrons = firstElectrons()
    let total = 0
    for (let i = 0; i < 4000; i++) {
      const next = drift(electrons, voltage, 0.004)
      total += next.crossed
      electrons = next.electrons
      for (const electron of electrons) {
        assert.ok(electron.x >= 0 && electron.x <= 1)
        assert.ok(electron.energy >= floorAt(electron.x, voltage) - 1e-9, `${voltage} ${electron.x}`)
        if (!canJump(electron, voltage)) assert.ok(electron.x > 0.5 - depletionAt(voltage) / 2)
      }
    }
    assert.equal(total > 0, jumpers(voltage) > 0)
  }
  assert.ok(Math.abs(barrierAt(0.7) - 0.1) < 1e-12)
})

test("el diodo de silicio y los modelos dan las salidas de los apuntes", () => {
  assert.equal(outputOf(10, MODELS.ideal), 10)
  assert.ok(Math.abs(outputOf(10, MODELS.practical) - 9.3) < 1e-9)
  assert.equal(outputOf(10, MODELS.third).toFixed(2), "9.28")
  assert.equal(outputOf(10, SILICON).toFixed(2), "9.30")
  assert.equal(outputOf(1, MODELS.practical).toFixed(2), "0.30")
  assert.equal(outputOf(1, SILICON).toFixed(2), "0.38")
  assert.ok(Math.abs(shockley(0.7, SILICON.is, 1, 300) - 0.093) < 0.002)
  // Diez veces más corriente cada 60 mV.
  assert.ok(Math.abs(shockley(0.6595, SILICON.is, 1, 300) / shockley(0.6, SILICON.is, 1, 300) - 10) < 0.05)
})

test("el LED de los apuntes y el Zener", () => {
  assert.ok(Math.abs(ledCurrent(5) - LED.nominal) < 1e-12)
  assert.equal(ledCurrent(-5), 0)
  assert.equal(regulated(ZENER_FROM - 0.01).state, "corte")
  assert.equal(regulated(ZENER_FROM + 0.01).vo, ZENER.voltage)
  assert.deepEqual([3, 6, 9].map(zenerState), ["corte", "a medias", "regula"])
})

test("con la red de arriba reflejada nunca hay corto ni salida suelta", () => {
  for (const pdn of Object.values(GATES))
    for (const mirrored of [true, false]) {
      const pun = topNet(pdn, mirrored)
      const { switches } = circuitOf(pdn, pun, 128)
      for (const inputs of rowsOf(signalsOf(pdn))) {
        const level = outputLevel(pdn, pun, inputs)
        assert.equal(levelsOf(switches, inputs).y, level)
        if (mirrored) assert.ok(level === "alto" || level === "bajo")
      }
    }
  const faults = (pdn: (typeof GATES)[keyof typeof GATES]) => rowsOf(signalsOf(pdn)).map((inputs) => outputLevel(pdn, topNet(pdn, false), inputs))
  assert.deepEqual([...new Set(faults(GATES.andOr))].sort(), ["alto", "bajo", "suelto"])
  assert.deepEqual([...new Set(faults(GATES.orAnd))].sort(), ["alto", "bajo", "corto"])
  assert.equal(seriesDepth(GATES.nand), 2)
})

test("las dos redes no se solapan y los hilos llegan a los interruptores", () => {
  for (const pdn of Object.values(GATES)) {
    const { switches, wires, height } = circuitOf(pdn, topNet(pdn, true), 148)
    assert.equal(height, 328)
    for (const { x, y } of switches) assert.ok(Math.abs(x) <= 44 && y >= 0 && y + 54 <= height)
    for (const { path } of wires) for (const [x, y] of path) assert.ok(Math.abs(x) <= 44 && y >= 0 && y <= height)
    const outputs = switches.filter(({ from, to }) => from === "y" || to === "y")
    assert.ok(outputs.some(({ kind }) => kind === "n") && outputs.some(({ kind }) => kind === "p"))
  }
})

test("cada ciclo saca C·V² de la fuente, y quieta no saca nada", () => {
  for (const rhythm of Object.keys(RHYTHMS) as Rhythm[])
    for (const supply of [5, 2.5]) {
      const { energy, voltage } = chargeAt(rhythm, supply, WINDOW)
      const cycles = RHYTHMS[rhythm]
      assert.equal(edgesOf(rhythm).length, 2 * cycles)
      assert.ok(Math.abs(energy - cycles * LOAD * supply ** 2) < 0.03 * cycles * LOAD * supply ** 2 + 1e-12)
      assert.ok(voltage < 0.1 * supply)
      // La potencia media es la fórmula de los apuntes: nF·V²·MHz = mW.
      const { total } = powerBreakdown({ alpha: 1, cInternal: 0, cLoad: LOAD * 1e-9, vdd: supply, frequency: (cycles / WINDOW) * 1e6, leakage: 0 })
      assert.ok(Math.abs((energy / WINDOW) * 1e-3 - total) < 0.03 * total + 1e-12)
    }
  let previous = 0
  for (let t = 0; t <= WINDOW; t += 0.01) {
    const { energy } = chargeAt("rápida", 5, t)
    assert.ok(energy >= previous - 1e-12)
    previous = energy
  }
})
