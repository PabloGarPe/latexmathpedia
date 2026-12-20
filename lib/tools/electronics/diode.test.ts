import assert from "node:assert/strict"
import { test } from "node:test"
import { curvePoints, E12, E24, ledResistor, neighbours, seriesCircuit, thermalVoltage, zenerDesign, zenerPoint } from "./diode.ts"

const close = (actual: number, expected: number, relative = 1e-9, message = "") =>
  assert.ok(Math.abs(actual - expected) <= relative * Math.max(Math.abs(expected), 1e-300), `${message} ${actual} vs ${expected}`)

test("los tres modelos de la tabla de los apuntes: 10 V, 100 Ω → 10 V, 9,3 V y 9,28 V", () => {
  const out = (model: Parameters<typeof seriesCircuit>[2]) => {
    const r = seriesCircuit(10, 100, model)
    return r.vr // tensión en la carga = V_out
  }
  close(out({ kind: "ideal" }), 10)
  close(out({ kind: "cvd", vf: 0.7, rb: 0 }), 9.3)
  const third = seriesCircuit(10, 100, { kind: "cvd", vf: 0.7, rb: 0.23 })
  close(third.vr, (9.3 * 100) / 100.23)
  assert.equal(third.vr.toFixed(2), "9.28")
})

test("diodo ideal y de tensión constante en inversa: no conducen y soportan toda la tensión", () => {
  for (const model of [{ kind: "ideal" } as const, { kind: "cvd", vf: 0.7, rb: 0.2 } as const]) {
    const r = seriesCircuit(-5, 1000, model)
    assert.equal(r.conducts, false)
    assert.equal(r.id, 0)
    assert.equal(r.vd, -5)
  }
  // Por debajo de V_γ tampoco conduce.
  assert.equal(seriesCircuit(0.5, 1000, { kind: "cvd", vf: 0.7, rb: 0 }).id, 0)
})

// Valores de referencia: bisección de 300 pasos de (V_S − v)/R = I_S(e^{v/nV_T} − 1) en Python.
test("modelo exponencial (Newton) contra la bisección independiente", () => {
  const cases: [number, number, number, number, number, number, number][] = [
    [5, 1000, 1e-12, 1, 300, 0.5741914979654434, 0.004425808502034556],
    [5, 1000, 1e-14, 2, 300, 1.3761522258753485, 0.0036238477741246515],
    [10, 100, 1e-9, 1.5, 350, 0.8294526779351319, 0.09170547322064868],
    [1, 10000, 1e-12, 1, 300, 0.4602689139785985, 5.397310860214015e-5],
    [0.3, 1000, 1e-12, 1, 300, 0.2998908708139275, 1.0912918607247634e-7],
  ]
  for (const [vs, r, is, n, temperature, vd, id] of cases) {
    const result = seriesCircuit(vs, r, { kind: "exp", is, n, temperature })
    close(result.vd, vd, 1e-9, `V_D con V_S=${vs}`)
    close(result.id, id, 1e-8, `I_D con V_S=${vs}`)
    assert.ok(result.iterations!.length < 40, "Newton converge en pocas iteraciones")
  }
})

test("modelo exponencial: inversa (−I_S), tensión enorme sin desbordar y V_T a 300 K", () => {
  const reverse = seriesCircuit(-3, 1000, { kind: "exp", is: 1e-12, n: 1, temperature: 300 })
  close(reverse.id, -1e-12, 1e-6)
  assert.equal(reverse.conducts, false)
  const big = seriesCircuit(100, 1000, { kind: "exp", is: 1e-12, n: 1, temperature: 300 })
  assert.ok(Number.isFinite(big.vd) && big.vd > 0.6 && big.vd < 1)
  close(big.id, (100 - big.vd) / 1000, 1e-12)
  close(thermalVoltage(300), 0.025852, 1e-4)
  // Resistencia dinámica r_d = nV_T / I_D.
  const point = seriesCircuit(5, 1000, { kind: "exp", is: 1e-12, n: 1, temperature: 300 })
  close(point.rd!, thermalVoltage(300) / point.id, 1e-6)
})

test("regulador Zener: ruptura, corte y corrientes", () => {
  // 12 V, 100 Ω, Zener de 5,1 V y carga de 200 Ω: I_S = 69 mA, I_L = 25,5 mA, I_Z = 43,5 mA.
  const on = zenerPoint(12, 100, 5.1, 200)
  assert.equal(on.state, "regula")
  close(on.is, 0.069)
  close(on.il, 0.0255)
  close(on.iz, 0.0435)
  close(on.pz, 5.1 * 0.0435)
  // Carga tan pequeña que el divisor no llega a V_Z: el Zener no conduce.
  const off = zenerPoint(12, 100, 10, 50)
  assert.equal(off.state, "corte")
  close(off.vo, 4)
  assert.equal(off.iz, 0)
  // En vacío toda la corriente pasa por el Zener.
  close(zenerPoint(12, 100, 5.1, Infinity).iz, 0.069)
})

test("margen de R_S del regulador Zener", () => {
  const spec = { vinMin: 10, vinMax: 14, rs: 84, vz: 5.1, rlMin: 100, rlMax: 400, izMin: 0.005, pzMax: 0.5 }
  const design = zenerDesign(spec)
  close(design.izMax, 0.5 / 5.1)
  close(design.rsMax, 4.9 / (0.005 + 0.051), 1e-9)
  close(design.rsMin, 8.9 / (0.5 / 5.1 + 5.1 / 400), 1e-9)
  assert.ok(design.feasible && design.ok)
  // En los dos extremos del margen sale justo I_Zmín e I_Zmáx.
  close(zenerDesign({ ...spec, rs: design.rsMax }).worstLow.iz, 0.005, 1e-9)
  close(zenerDesign({ ...spec, rs: design.rsMin }).worstHigh.iz, design.izMax, 1e-9)
  // Fuera del margen falla una de las dos condiciones.
  assert.equal(zenerDesign({ ...spec, rs: design.rsMax * 1.1 }).holdsMinimum, false)
  assert.equal(zenerDesign({ ...spec, rs: design.rsMin * 0.9 }).holdsMaximum, false)
  // Si V_in mínima no supera V_Z no hay diseño.
  assert.equal(zenerDesign({ ...spec, vinMin: 5 }).feasible, false)
})

test("resistencia del LED y valores normalizados", () => {
  // 5 V, LED rojo de 2 V a 20 mA: 150 Ω (justo de la serie E12).
  const led = ledResistor(5, 2, 0.02)!
  close(led.resistance, 150)
  close(led.power, 0.06)
  assert.equal(led.standard[0].value, 150)
  // 9 V, LED de 2 V, 20 mA: 350 Ω → E12: 390 Ω (corriente algo menor), E24: 360 Ω.
  const nine = ledResistor(9, 2, 0.02)!
  assert.equal(nine.standard[0].value, 390)
  assert.equal(nine.standard[1].value, 360)
  assert.ok(nine.standard.every((s) => s.current <= 0.02 + 1e-12))
  // Tres LED en serie con 5 V no alcanzan.
  assert.equal(ledResistor(5, 2, 0.02, 3), null)
  assert.equal(ledResistor(12, 2, 0.02, 3)!.resistance, 300)
  assert.deepEqual(neighbours(4700, E12), { below: 4700, above: 4700 })
  assert.deepEqual(neighbours(95, E24), { below: 91, above: 100 })
})

test("curvas para dibujar: codo en V_γ y recta con R_B", () => {
  assert.deepEqual(curvePoints({ kind: "ideal" }, 1, 100), [{ x: 0, y: 0 }, { x: 0, y: 100 }])
  const cvd = curvePoints({ kind: "cvd", vf: 0.7, rb: 5 }, 1, 100)
  assert.deepEqual(cvd[1], { x: 0.7, y: 0 })
  close(cvd[2].x, 0.7 + 0.1 * 5)
  const exp = curvePoints({ kind: "exp", is: 1e-12, n: 1, temperature: 300 }, 1, 50)
  assert.ok(exp.every((p, i) => i === 0 || p.y >= exp[i - 1].y), "creciente")
  assert.ok(exp[exp.length - 1].y >= 50)
})
