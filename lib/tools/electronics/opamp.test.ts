import assert from "node:assert/strict"
import { test } from "node:test"
import { ampModel, bode, closedLoopBandwidth, closedLoopMagnitude, comparator, integratorOutput, isBalanced, openLoopMagnitude, output, saturationLevels, schmittResponse, schmittThresholds, timeToSaturation, toDecibels, virtualNode, type Amp } from "./opamp.ts"

const close = (a: number, b: number, tolerance = 1e-9, message = "") => assert.ok(Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(b)), `${message} ${a} vs ${b}`)

// Referencia independiente: el amplificador operacional como fuente controlada v_o = A·(v⁺ − v⁻) y el resto
// resuelto con las ecuaciones de nudos en coma flotante (eliminación de Gauss), sin las fórmulas cerradas.
function solveDense(matrix: number[][], rhs: number[]) {
  const n = rhs.length
  const a = matrix.map((row, i) => [...row, rhs[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r
    ;[a[c], a[p]] = [a[p], a[c]]
    for (let r = 0; r < n; r++) {
      if (r === c) continue
      const f = a[r][c] / a[c][c]
      for (let k = c; k <= n; k++) a[r][k] -= f * a[c][k]
    }
  }
  return a.map((row, i) => row[n] / row[i])
}

// Incógnitas: v⁻, v⁺, v_o. Una entrada del amplificador no consume corriente.
function nodal(amp: Amp, vin: number[], a: number): number {
  const g = (r: number) => 1 / r
  switch (amp.kind) {
    case "inversor": {
      // (v⁻ − vin)/R1 + (v⁻ − vo)/Rf = 0; v⁺ = 0; vo = A(v⁺ − v⁻)
      const m = [[g(amp.r1) + g(amp.rf), 0, -g(amp.rf)], [0, 1, 0], [a, -a, 1]]
      return solveDense(m, [vin[0] * g(amp.r1), 0, 0])[2]
    }
    case "no-inversor": {
      // (v⁻ − 0)/R1 + (v⁻ − vo)/Rf = 0; v⁺ = vin
      const m = [[g(amp.r1) + g(amp.rf), 0, -g(amp.rf)], [0, 1, 0], [a, -a, 1]]
      return solveDense(m, [0, vin[0], 0])[2]
    }
    case "seguidor":
      return solveDense([[1, 0, -1], [0, 1, 0], [a, -a, 1]], [0, vin[0], 0])[2]
    case "sumador": {
      const total = amp.rs.reduce((sum, r) => sum + g(r), 0) + g(amp.rf)
      const m = [[total, 0, -g(amp.rf)], [0, 1, 0], [a, -a, 1]]
      return solveDense(m, [amp.rs.reduce((sum, r, i) => sum + vin[i] * g(r), 0), 0, 0])[2]
    }
    case "diferencial": {
      const m = [[g(amp.r1) + g(amp.r3), 0, -g(amp.r3)], [0, g(amp.r2) + g(amp.r4), 0], [a, -a, 1]]
      return solveDense(m, [vin[0] * g(amp.r1), vin[1] * g(amp.r2), 0])[2]
    }
  }
}

const amps: [Amp, number[]][] = [
  [{ kind: "inversor", r1: 1000, rf: 10000 }, [0.3]],
  [{ kind: "no-inversor", r1: 2200, rf: 47000 }, [0.2]],
  [{ kind: "seguidor" }, [1.7]],
  [{ kind: "sumador", rf: 10000, rs: [1000, 2000, 5000] }, [0.1, -0.4, 0.7]],
  [{ kind: "diferencial", r1: 1000, r2: 1000, r3: 10000, r4: 10000 }, [0.5, 0.8]],
  [{ kind: "diferencial", r1: 1000, r2: 2200, r3: 15000, r4: 4700 }, [0.5, 0.8]],
]

test("la ganancia ideal y la de ganancia finita coinciden con el circuito resuelto por nudos", () => {
  for (const [amp, vin] of amps) {
    // A muy grande: la fórmula ideal.
    close(output(amp, vin, 15, 2).ideal, nodal(amp, vin, 1e12), 1e-7, amp.kind)
    for (const a of [200000, 1000, 50]) close(output(amp, vin, 1e9, 2, a).real, nodal(amp, vin, a), 1e-9, `${amp.kind} con A=${a}`)
  }
})

test("ejemplos de los apuntes: −Rf/R1, 1 + Rf/R1, seguidor, sumador y diferencial balanceado", () => {
  close(ampModel({ kind: "inversor", r1: 1000, rf: 10000 }).gains[0], -10)
  close(ampModel({ kind: "no-inversor", r1: 1000, rf: 9000 }).gains[0], 10)
  close(ampModel({ kind: "seguidor" }).gains[0], 1)
  // Sumador: −(Rf/R1·v1 + Rf/R2·v2) = −(10·0,1 + 5·0,2) = −2 V.
  close(output({ kind: "sumador", rf: 10000, rs: [1000, 2000] }, [0.1, 0.2], 15, 2).ideal, -2)
  const diff: Amp = { kind: "diferencial", r1: 1000, r2: 1000, r3: 10000, r4: 10000 }
  assert.ok(isBalanced(diff as Extract<Amp, { kind: "diferencial" }>))
  close(output(diff, [0.5, 0.8], 15, 2).ideal, 10 * (0.8 - 0.5))
  assert.ok(!isBalanced({ kind: "diferencial", r1: 1000, r2: 1000, r3: 10000, r4: 9000 }))
  // Cortocircuito virtual.
  assert.equal(virtualNode({ kind: "inversor", r1: 1, rf: 1 }, [3]), 0)
  assert.equal(virtualNode({ kind: "no-inversor", r1: 1, rf: 1 }, [3]), 3)
})

test("saturación a V_CC − 2 V (la fila de los apuntes) y ganancia de lazo abierto de 200 000", () => {
  assert.deepEqual(saturationLevels(15, 2), { positive: 13, negative: -13 })
  const out = output({ kind: "inversor", r1: 1000, rf: 10000 }, [2], 15, 2)
  assert.equal(out.ideal, -20)
  assert.equal(out.clipped, -13)
  assert.ok(out.saturated)
  assert.ok(!output({ kind: "inversor", r1: 1000, rf: 10000 }, [1], 15, 2).saturated)
  // 106 dB (la tabla del 741).
  close(toDecibels(200000), 106.02, 1e-4)
  // Error por ganancia finita: −NG/A relativo, con NG = 11 y A = 200 000.
  close(output({ kind: "inversor", r1: 1000, rf: 10000 }, [1], 1e9, 2, 200000).error, -1 / (1 + 200000 / 11), 1e-9)
})

test("producto ganancia–ancho de banda: manda la ganancia de ruido, no la de señal", () => {
  // Inversor de −10 con GBW = 1 MHz: NG = 11 → 90,9 kHz (no 100 kHz).
  const model = ampModel({ kind: "inversor", r1: 1000, rf: 10000 })
  close(closedLoopBandwidth(1e6, model.noiseGain), 1e6 / 11, 1e-12)
  close(closedLoopBandwidth(1e6, 1), 1e6)
  // En f = f_c la ganancia cae a 1/√2 (con A₀ finita, f_c lleva el factor 1 + NG/A₀).
  const a0 = 200000
  const fc = closedLoopBandwidth(1e6, 11, a0)
  close(closedLoopMagnitude(fc, -10, 11, a0, 1e6) / closedLoopMagnitude(0, -10, 11, a0, 1e6), Math.SQRT1_2, 1e-9)
  // A f = GBW la ganancia en lazo abierto vale 1 (polo dominante, −20 dB/dec).
  close(openLoopMagnitude(1e6, a0, 1e6), 1, 1e-4)
  close(openLoopMagnitude(1e-3, a0, 1e6), a0, 1e-6)
  const curves = bode(-10, 11, a0, 1e6)
  assert.equal(curves.open.length, curves.closed.length)
  assert.ok(curves.closed[0].y > 9.99 && curves.closed[curves.closed.length - 1].y < 0.01)
})

test("integrador: rampa, saturación y la resistencia en paralelo con C", () => {
  // −1 V durante 1 ms con RC = 1 ms: sube 1 V... v_o = −vin·t/RC.
  const ramp = { r: 10e3, c: 100e-9, vin: -1, vo0: 0, rf: null }
  close(integratorOutput(ramp, 1e-3), 1)
  close(integratorOutput(ramp, 5e-4), 0.5)
  // Con ±13 V de saturación: t = 13·RC/|vin| = 13 ms.
  close(timeToSaturation(ramp, 13, -13)!, 13e-3, 1e-12)
  close(timeToSaturation({ ...ramp, vin: 2 }, 13, -13)!, 6.5e-3, 1e-12)
  assert.equal(timeToSaturation({ ...ramp, vin: 0 }, 13, -13), null)
  // Con R_f: tiende a −(R_f/R)·vin y no satura si ese valor cabe.
  const leaky = { r: 10e3, c: 100e-9, vin: -1, vo0: 0, rf: 100e3 }
  close(integratorOutput(leaky, 1), 10, 1e-4)
  close(integratorOutput(leaky, 0), 0)
  assert.equal(timeToSaturation(leaky, 13, -13), null)
  // Si el valor final (−R_f/R·vin = 20 V) se pasa de 13 V, satura en t = −R_fC·ln((13−20)/(0−20)).
  const big = { ...leaky, vin: -2 }
  close(integratorOutput(big, timeToSaturation(big, 13, -13)!), 13, 1e-9)
})

test("Schmitt: umbrales, histéresis y respuesta ante una rampa", () => {
  // Inversor, R1 = 1k a tierra y R2 = 9k a la salida (β = 0,1) con ±13 V: ±1,3 V.
  const inverting = { kind: "inversor" as const, r1: 1000, r2: 9000, vsatPos: 13, vsatNeg: -13, vref: 0 }
  const t = schmittThresholds(inverting)
  close(t.high, 1.3)
  close(t.low, -1.3)
  // Con V_ref = 2 V: V = 2 + 0,1·(±13 − 2).
  close(schmittThresholds({ ...inverting, vref: 2 }).high, 2 + 0.1 * 11)
  close(schmittThresholds({ ...inverting, vref: 2 }).low, 2 + 0.1 * -15)
  // No inversor: R1 = 1k, R2 = 10k con ±13 V → ±1,3 V.
  const non = { ...inverting, kind: "no-inversor" as const, r2: 10000 }
  close(schmittThresholds(non).high, 1.3)
  close(schmittThresholds(non).low, -1.3)
  // Rampa de −3 a 3 y vuelta: el inversor (sale a +13 V) cambia al pasar 1,3 V y vuelve al bajar de −1,3 V.
  const ramp = [-3, -2, -1, 0, 1, 2, 3, 2, 1, 0, -1, -2]
  const states = schmittResponse(inverting, ramp, 1).map((r) => r.vo)
  assert.deepEqual(states, [13, 13, 13, 13, 13, -13, -13, -13, -13, -13, -13, 13])
  // El no inversor con salida inicial baja: sube al pasar +1,3 V.
  assert.deepEqual(schmittResponse(non, ramp, -1).map((r) => r.vo), [-13, -13, -13, -13, -13, 13, 13, 13, 13, 13, 13, -13])
  // Una señal con ruido de ±0,5 V alrededor de 0 no hace conmutar a un Schmitt, pero sí a un comparador simple.
  const noisy = [0.5, -0.5, 0.4, -0.4, 0.5, -0.5]
  assert.ok(schmittResponse(inverting, noisy, 1).every((r) => !r.switched))
  assert.notEqual(comparator(0.5, 0, 13, -13), comparator(-0.5, 0, 13, -13))
})
