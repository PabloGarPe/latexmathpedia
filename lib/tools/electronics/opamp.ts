// Amplificador operacional: configuraciones con realimentación negativa (cortocircuito virtual), saturación,
// ganancia finita y ancho de banda (producto ganancia–ancho de banda), integrador y comparadores con histéresis.
//
// Modelo de un solo polo: A(jf) = A₀ / (1 + jf/f_p), con f_p = GBW/A₀. Con realimentación negativa la ganancia
// ideal G_i pasa a G = G_i / (1 + NG/A), donde NG = 1/β es la **ganancia de ruido** (la de la entrada no
// inversora, 1 + R_f/R₁ en el inversor, el no inversor y el sumador con una sola entrada).

export type Amp =
  | { kind: "inversor"; r1: number; rf: number }
  | { kind: "no-inversor"; r1: number; rf: number }
  | { kind: "seguidor" }
  | { kind: "sumador"; rf: number; rs: number[] }
  // v⁻ entra por R₁ (R₃ de realimentación) y v⁺ por R₂ (R₄ a tierra).
  | { kind: "diferencial"; r1: number; r2: number; r3: number; r4: number }

export type AmpModel = {
  // Ganancia ideal de cada entrada (en el orden de `inputs`).
  inputs: string[]
  gains: number[]
  // Ganancia de ruido NG = 1 + R_f/R_1‖…: lo que fija el ancho de banda.
  noiseGain: number
  // Para la ecuación en TeX.
  equation: string
}

const parallel = (values: number[]) => 1 / values.reduce((sum, r) => sum + 1 / r, 0)

export function ampModel(amp: Amp): AmpModel {
  switch (amp.kind) {
    case "inversor":
      return { inputs: ["v_{in}"], gains: [-amp.rf / amp.r1], noiseGain: 1 + amp.rf / amp.r1, equation: "v_o=-\\frac{R_f}{R_1}\\,v_{in}" }
    case "no-inversor":
      return { inputs: ["v_{in}"], gains: [1 + amp.rf / amp.r1], noiseGain: 1 + amp.rf / amp.r1, equation: "v_o=\\left(1+\\frac{R_f}{R_1}\\right)v_{in}" }
    case "seguidor":
      return { inputs: ["v_{in}"], gains: [1], noiseGain: 1, equation: "v_o=v_{in}" }
    case "sumador":
      return {
        inputs: amp.rs.map((_, i) => `v_{${i + 1}}`),
        gains: amp.rs.map((r) => -amp.rf / r),
        noiseGain: 1 + amp.rf / parallel(amp.rs),
        equation: "v_o=-\\left(\\frac{R_f}{R_1}v_1+\\frac{R_f}{R_2}v_2+\\dots\\right)",
      }
    case "diferencial": {
      const ng = 1 + amp.r3 / amp.r1
      return {
        inputs: ["v_-", "v_+"],
        gains: [-amp.r3 / amp.r1, (amp.r4 / (amp.r2 + amp.r4)) * ng],
        noiseGain: ng,
        equation: "v_o=\\frac{R_4}{R_2+R_4}\\left(1+\\frac{R_3}{R_1}\\right)v_+-\\frac{R_3}{R_1}v_-",
      }
    }
  }
}

// Con las resistencias «balanceadas» (R₃/R₁ = R₄/R₂) la salida es R₃/R₁·(v⁺ − v⁻): las dos ganancias se igualan.
export const isBalanced = (amp: Extract<Amp, { kind: "diferencial" }>) => Math.abs(amp.r3 / amp.r1 - amp.r4 / amp.r2) <= 1e-9 * (amp.r3 / amp.r1)

// Tensión en las entradas (cortocircuito virtual: v⁺ = v⁻).
export function virtualNode(amp: Amp, vin: number[]): number {
  switch (amp.kind) {
    case "inversor":
    case "sumador":
      return 0
    case "no-inversor":
    case "seguidor":
      return vin[0]
    case "diferencial":
      return (vin[1] * amp.r4) / (amp.r2 + amp.r4)
  }
}

export const saturationLevels = (vcc: number, dropout: number) => ({ positive: vcc - dropout, negative: -(vcc - dropout) })

// Salida ideal, con ganancia finita A y recortada a la saturación.
export function output(amp: Amp, vin: number[], supply: number, dropout: number, openLoopGain: number = Infinity) {
  const model = ampModel(amp)
  const factor = Number.isFinite(openLoopGain) ? 1 / (1 + model.noiseGain / openLoopGain) : 1
  const ideal = model.gains.reduce((sum, gain, i) => sum + gain * (vin[i] ?? 0), 0)
  const real = ideal * factor
  const { positive, negative } = saturationLevels(supply, dropout)
  const clipped = Math.min(positive, Math.max(negative, real))
  return { ideal, real, clipped, saturated: clipped !== real, factor, error: ideal === 0 ? 0 : (real - ideal) / ideal }
}

// Ancho de banda a −3 dB en lazo cerrado: f_c = GBW·(1 + NG/A₀)/NG (≈ GBW/NG). Es la ganancia de ruido, no la de
// la señal, la que manda: un inversor de ganancia −10 tiene NG = 11.
export const closedLoopBandwidth = (gbw: number, noiseGain: number, a0: number = Infinity) => (gbw * (1 + (Number.isFinite(a0) ? noiseGain / a0 : 0))) / noiseGain

export function openLoopMagnitude(f: number, a0: number, gbw: number) {
  const fp = gbw / a0
  return a0 / Math.sqrt(1 + (f / fp) ** 2)
}

// |G(jf)| en lazo cerrado: |G_i| / √((1 + NG/A₀)² + (f·NG/GBW)²).
export function closedLoopMagnitude(f: number, idealGain: number, noiseGain: number, a0: number, gbw: number) {
  return Math.abs(idealGain) / Math.hypot(1 + noiseGain / a0, (f * noiseGain) / gbw)
}

export const toDecibels = (gain: number) => 20 * Math.log10(gain)

export function bode(idealGain: number, noiseGain: number, a0: number, gbw: number, points = 80) {
  const low = 0
  const high = 8
  const open: { x: number; y: number }[] = []
  const closed: { x: number; y: number }[] = []
  for (let i = 0; i <= points; i++) {
    const f = 10 ** (low + ((high - low) * i) / points)
    open.push({ x: f, y: openLoopMagnitude(f, a0, gbw) })
    closed.push({ x: f, y: closedLoopMagnitude(f, idealGain, noiseGain, a0, gbw) })
  }
  return { open, closed }
}

// --- Integrador --------------------------------------------------------------------------------------

export type Integrator = { r: number; c: number; vin: number; vo0: number; rf: number | null }

// Entrada constante. Sin R_f: rampa v_o = v_o(0) − v_in·t/(RC). Con R_f en paralelo con C (la que los apuntes
// recomiendan contra la deriva): v_o = −(R_f/R)·v_in + (v_o(0) + (R_f/R)·v_in)·e^{−t/(R_f·C)}.
export function integratorOutput(i: Integrator, t: number): number {
  if (i.rf == null) return i.vo0 - (i.vin * t) / (i.r * i.c)
  const final = -(i.rf / i.r) * i.vin
  return final + (i.vo0 - final) * Math.exp(-t / (i.rf * i.c))
}

// Instante en que la salida alcanza la saturación; `null` si no llega nunca.
export function timeToSaturation(i: Integrator, positive: number, negative: number): number | null {
  const target = (i.rf == null ? -Math.sign(i.vin) : -Math.sign(i.vin) || 1) > 0 ? positive : negative
  if (i.vin === 0) return null
  if (i.rf == null) return ((i.vo0 - target) * i.r * i.c) / i.vin
  const final = -(i.rf / i.r) * i.vin
  // Solo satura si el valor final se pasa del nivel de saturación.
  if (target > 0 ? final < target : final > target) return null
  return -i.rf * i.c * Math.log((target - final) / (i.vo0 - final))
}

// --- Comparador y disparador de Schmitt --------------------------------------------------------------

export type Schmitt = { kind: "inversor" | "no-inversor"; r1: number; r2: number; vsatPos: number; vsatNeg: number; vref: number }

// Umbrales: `high` (al subir) y `low` (al bajar). Inversor (entrada en −, realimentación de R₂ a +, R₁ de + a V_ref):
// V = V_ref + β(V_sat − V_ref), β = R₁/(R₁+R₂). No inversor (entrada por R₁ a +, R₂ de la salida a +, V_ref en −):
// la salida cambia cuando v⁺ = V_ref, es decir, v_in = V_ref − (R₁/R₂)(V_sat − V_ref).
export function schmittThresholds(s: Schmitt) {
  if (s.kind === "inversor") {
    const beta = s.r1 / (s.r1 + s.r2)
    return { high: s.vref + beta * (s.vsatPos - s.vref), low: s.vref + beta * (s.vsatNeg - s.vref) }
  }
  const k = s.r1 / s.r2
  return { high: s.vref - k * (s.vsatNeg - s.vref), low: s.vref - k * (s.vsatPos - s.vref) }
}

// Salida del Schmitt ante una secuencia de entradas, partiendo de un estado (+1 = V_sat⁺, −1 = V_sat⁻).
export function schmittResponse(s: Schmitt, inputs: number[], state: 1 | -1) {
  const { high, low } = schmittThresholds(s)
  const result: { vin: number; state: 1 | -1; vo: number; switched: boolean }[] = []
  let current = state
  for (const vin of inputs) {
    let next = current
    if (s.kind === "inversor") {
      if (current === 1 && vin > high) next = -1
      else if (current === -1 && vin < low) next = 1
    } else if (current === -1 && vin > high) next = 1
    else if (current === 1 && vin < low) next = -1
    result.push({ vin, state: next, vo: next === 1 ? s.vsatPos : s.vsatNeg, switched: next !== current })
    current = next
  }
  return result
}

// Ciclo de histéresis para dibujarlo: la rama de subida y la de bajada.
export function schmittLoop(s: Schmitt, vMin: number, vMax: number) {
  const { high, low } = schmittThresholds(s)
  const inverting = s.kind === "inversor"
  const start = inverting ? s.vsatPos : s.vsatNeg
  const end = inverting ? s.vsatNeg : s.vsatPos
  return {
    rising: [{ x: vMin, y: start }, { x: high, y: start }, { x: high, y: end }, { x: vMax, y: end }],
    falling: [{ x: vMax, y: end }, { x: low, y: end }, { x: low, y: start }, { x: vMin, y: start }],
    high,
    low,
  }
}

export const comparator = (vin: number, vref: number, vsatPos: number, vsatNeg: number) => (vin > vref ? vsatPos : vsatNeg)
