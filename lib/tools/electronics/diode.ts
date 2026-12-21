// Diodo de unión, regulador Zener y resistencia de un LED. Funciones puras en `number`.
//
// Modelos del diodo (los tres de los apuntes, de «ideal» a «tercera aproximación»):
//   ideal   interruptor: V_D = 0 en directa y circuito abierto en inversa.
//   cvd     tensión constante V_γ (0,7 V en el Si) más, si se quiere, una resistencia R_B en serie.
//   exp     ecuación de Shockley  I = I_S·(e^{V/(n·V_T)} − 1)  con  V_T = k·T/q.

export const BOLTZMANN = 1.380649e-23
export const CHARGE = 1.602176634e-19

export const thermalVoltage = (temperatureK: number) => (BOLTZMANN * temperatureK) / CHARGE

export type DiodeModel =
  | { kind: "ideal" }
  | { kind: "cvd"; vf: number; rb: number }
  | { kind: "exp"; is: number; n: number; temperature: number }

export type Iteration = { step: number; vd: number; id: number; residual: number }

export type SeriesResult = {
  // Tensión en el diodo (ánodo − cátodo) y corriente en el sentido directo.
  vd: number
  id: number
  vr: number
  conducts: boolean
  // Resistencia dinámica en el punto de trabajo, solo con el modelo exponencial.
  rd?: number
  iterations?: Iteration[]
}

// Corriente del diodo exponencial; con v/(nV_T) enorme, e^x se sale del rango y da ∞ (lo trata el solver).
export const shockley = (v: number, is: number, n: number, temperature: number) => is * (Math.exp(v / (n * thermalVoltage(temperature))) - 1)

// Circuito serie: fuente V_S, resistencia R y diodo (ánodo hacia el +).
export function seriesCircuit(vs: number, r: number, model: DiodeModel): SeriesResult {
  if (model.kind === "ideal") {
    if (vs > 0) return { vd: 0, id: vs / r, vr: vs, conducts: true }
    return { vd: vs, id: 0, vr: 0, conducts: false }
  }
  if (model.kind === "cvd") {
    if (vs > model.vf) {
      const id = (vs - model.vf) / (r + model.rb)
      return { vd: model.vf + id * model.rb, id, vr: id * r, conducts: true }
    }
    return { vd: vs, id: 0, vr: 0, conducts: false }
  }
  return exponentialSeries(vs, r, model.is, model.n, model.temperature)
}

// g(v) = (V_S − v)/R − I_S(e^{v/nV_T} − 1) es estrictamente decreciente: una sola raíz, entre 0 y V_S.
// Newton con salvaguarda: si el paso se sale del intervalo (o da NaN por el desbordamiento de e^x) se biseca.
function exponentialSeries(vs: number, r: number, is: number, n: number, temperature: number): SeriesResult {
  const nvt = n * thermalVoltage(temperature)
  if (vs === 0) return { vd: 0, id: 0, vr: 0, conducts: false, rd: nvt / is, iterations: [] }
  const g = (v: number) => (vs - v) / r - is * (Math.exp(v / nvt) - 1)
  const slope = (v: number) => -1 / r - (is / nvt) * Math.exp(v / nvt)
  let lo = Math.min(0, vs)
  let hi = Math.max(0, vs)
  // Primer valor: la tensión que daría la corriente V_S/R si el diodo no cayera nada en la resistencia
  // (nV_T·ln(1 + V_S/(R·I_S))), que ya está muy cerca de la raíz; en inversa, V_S.
  let v = vs > 0 ? Math.min(vs, nvt * Math.log1p(vs / (r * is))) : vs
  const iterations: Iteration[] = []
  for (let step = 1; step <= 200; step++) {
    const value = g(v)
    iterations.push({ step, vd: v, id: (vs - v) / r, residual: value })
    if (value > 0) lo = v
    else hi = v
    let next = v - value / slope(v)
    if (!Number.isFinite(next) || next <= lo || next >= hi) next = (lo + hi) / 2
    if (Math.abs(next - v) <= 1e-13 * Math.max(1, Math.abs(v)) || hi - lo <= 1e-15) {
      v = next
      iterations.push({ step: step + 1, vd: v, id: (vs - v) / r, residual: g(v) })
      break
    }
    v = next
  }
  // En inversa, (V_S − v)/R resta dos números casi iguales: la corriente sale mejor de la ecuación del diodo.
  const id = vs < 0 ? is * (Math.exp(v / nvt) - 1) : (vs - v) / r
  return { vd: v, id, vr: id * r, conducts: vs > 0, rd: id > 0 ? nvt / (id + is) : nvt / is, iterations }
}

// Polilínea de la característica I–V (V en voltios, I en mA) hasta `yMax` mA, con el codo exacto en los modelos lineales.
export function curvePoints(model: DiodeModel, xMax: number, yMax: number, count = 160): { x: number; y: number }[] {
  if (model.kind === "ideal") return [{ x: 0, y: 0 }, { x: 0, y: yMax }]
  if (model.kind === "cvd") {
    const end = model.rb > 0 ? model.vf + (yMax / 1000) * model.rb : model.vf
    return [{ x: 0, y: 0 }, { x: model.vf, y: 0 }, { x: end, y: yMax }]
  }
  const points: { x: number; y: number }[] = []
  for (let i = 0; i <= count; i++) {
    const v = (xMax * i) / count
    const y = shockley(v, model.is, model.n, model.temperature) * 1000
    points.push({ x: v, y: Math.min(y, yMax * 1.5) })
    if (y > yMax * 1.5) break
  }
  return points
}

// --- Regulador Zener -------------------------------------------------------------------------------

export type ZenerPoint = {
  // «regula» si el Zener está en ruptura (I_Z > 0) y «corte» si no llega a V_Z.
  state: "regula" | "corte"
  vo: number
  // Corriente por la resistencia serie, por la carga y por el Zener.
  is: number
  il: number
  iz: number
  pz: number
}

// Fuente V_in, resistencia serie R_S y, en paralelo, el Zener (cátodo al +) y la carga R_L (∞ = en vacío).
export function zenerPoint(vin: number, rs: number, vz: number, rl: number): ZenerPoint {
  const loaded = Number.isFinite(rl)
  // Tensión en vacío del divisor (el Zener abierto): si no pasa de V_Z, el Zener no conduce.
  const open = loaded ? (vin * rl) / (rs + rl) : vin
  if (open <= vz) {
    const is = loaded ? vin / (rs + rl) : 0
    return { state: "corte", vo: open, is, il: is, iz: 0, pz: 0 }
  }
  const is = (vin - vz) / rs
  const il = loaded ? vz / rl : 0
  const iz = is - il
  return { state: "regula", vo: vz, is, il, iz, pz: vz * iz }
}

export type ZenerDesign = {
  izMax: number
  // Peor caso de I_Z mínima (V_in mínima y carga máxima, es decir R_L mínima) y de I_Z máxima.
  worstLow: ZenerPoint
  worstHigh: ZenerPoint
  // Valores de R_S que cumplen las dos condiciones; `null` si no existe ninguno.
  rsMin: number
  rsMax: number
  feasible: boolean
  // ¿Cumple la R_S dada?
  ok: boolean
  holdsMinimum: boolean
  holdsMaximum: boolean
  // R_L mínima que aguanta la R_S dada con V_in mínima.
  rlMin: number | null
}

export type ZenerSpec = { vinMin: number; vinMax: number; rs: number; vz: number; rlMin: number; rlMax: number; izMin: number; pzMax: number }

export function zenerDesign(spec: ZenerSpec): ZenerDesign {
  const { vinMin, vinMax, rs, vz, rlMin, rlMax, izMin, pzMax } = spec
  const izMax = pzMax / vz
  const worstLow = zenerPoint(vinMin, rs, vz, rlMin)
  const worstHigh = zenerPoint(vinMax, rs, vz, rlMax)
  // Con V_in mínima y la mayor carga, I_Z ≥ I_Zmín  →  R_S ≤ (V_inmín − V_Z)/(I_Zmín + V_Z/R_Lmín).
  const rsMax = (vinMin - vz) / (izMin + vz / rlMin)
  // Con V_in máxima y la menor carga, I_Z ≤ I_Zmáx →  R_S ≥ (V_inmáx − V_Z)/(I_Zmáx + V_Z/R_Lmáx).
  const rsMin = (vinMax - vz) / (izMax + (Number.isFinite(rlMax) ? vz / rlMax : 0))
  const holdsMinimum = worstLow.state === "regula" && worstLow.iz >= izMin - 1e-12
  const holdsMaximum = worstHigh.iz <= izMax + 1e-12
  const spare = (vinMin - vz) / rs - izMin
  return {
    izMax,
    worstLow,
    worstHigh,
    rsMin,
    rsMax,
    feasible: vinMin > vz && rsMin <= rsMax,
    ok: holdsMinimum && holdsMaximum,
    holdsMinimum,
    holdsMaximum,
    rlMin: spare > 0 ? vz / spare : null,
  }
}

// --- LED -------------------------------------------------------------------------------------------

export const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2]
export const E24 = [1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1]

// Valores normalizados contiguos a `value`: el mayor o igual (corriente algo menor) y el menor o igual.
export function neighbours(value: number, series: number[]): { below: number; above: number } {
  const decade = Math.floor(Math.log10(value) + 1e-12)
  const candidates = [decade - 1, decade, decade + 1].flatMap((d) => series.map((m) => Number((m * 10 ** d).toPrecision(12))))
  candidates.sort((x, y) => x - y)
  const eps = value * 1e-9
  const below = [...candidates].reverse().find((c) => c <= value + eps) ?? candidates[0]
  const above = candidates.find((c) => c >= value - eps) ?? candidates[candidates.length - 1]
  return { below, above }
}

export type LedResult = { resistance: number; power: number; standard: { value: number; current: number; power: number; series: "E12" | "E24" }[] }

export function ledResistor(vs: number, vled: number, current: number, count = 1): LedResult | null {
  const drop = vs - count * vled
  if (!(drop > 0)) return null
  const resistance = drop / current
  const standard = ([["E12", E12], ["E24", E24]] as const).map(([series, values]) => {
    const { above } = neighbours(resistance, values)
    const i = drop / above
    return { value: above, current: i, power: i * i * above, series }
  })
  return { resistance, power: current * current * resistance, standard }
}
