// Puertas CMOS complementarias: a partir de una función lógica saca las redes PDN (NMOS, a tierra) y
// PUN (PMOS, a V_DD), las comprueba contra la tabla de verdad, las cuenta y las coloca para dibujarlas;
// y las fórmulas de potencia, retardo, fan-out y márgenes de ruido de los apuntes.
//
// Regla de los apuntes: AND → PDN en serie y PUN en paralelo; OR → PDN en paralelo y PUN en serie. Una puerta
// CMOS de una etapa es siempre **inversora** (F = ¬G con G la función de la PDN).

import { compileExpression, evaluateExpression, literalsOf, minimize, rowValues, type Expression } from "../digital/boolean.ts"

export type Net = { type: "leaf"; signal: string } | { type: "series" | "parallel"; children: Net[] }

export type Stage = {
  // Señal que sale de la etapa (la función, su negada o la de un inversor de entrada).
  output: string
  pdn: Net
  pun: Net
}

export type Strategy = "directa" | "inversor-salida" | "general"

export type CmosDesign = {
  strategy: Strategy
  output: string
  // Variables de entrada (en orden) y las que necesitan un inversor para disponer de A'.
  variables: string[]
  inverters: string[]
  stages: Stage[]
  transistors: number
}

export type DesignResult = { ok: true; design: CmosDesign; expression: Expression } | { ok: false; error: string }

const MAX_TRANSISTORS = 60

// Quita «F = » del principio (la herramienta lo pone ella).
export const stripAssignment = (text: string) => text.replace(/^\s*[A-Za-z][A-Za-z0-9]*\s*=\s*/, "")

// Árbol AND/OR de literales sin negar, aplanado (A·B·C es una serie de tres). `null` si hay otra cosa.
function positiveTree(node: Expression): Net | null {
  if (node.type === "var") return { type: "leaf", signal: node.name }
  if (node.type !== "and" && node.type !== "or") return null
  const type = node.type === "and" ? "series" : "parallel"
  const children: Net[] = []
  for (const side of [node.left, node.right]) {
    const child = positiveTree(side)
    if (!child) return null
    if (child.type === type) children.push(...child.children)
    else children.push(child)
  }
  return { type, children }
}

// La red dual: serie ↔ paralelo con las mismas señales de puerta (los PMOS conducen con la puerta a 0).
export function dual(net: Net): Net {
  if (net.type === "leaf") return net
  return { type: net.type === "series" ? "parallel" : "series", children: net.children.map(dual) }
}

export const countTransistors = (net: Net): number => (net.type === "leaf" ? 1 : net.children.reduce((sum, child) => sum + countTransistors(child), 0))

// Transistores en serie en el peor camino (resistencia equivalente = depth·R_on, sin redimensionar).
export const seriesDepth = (net: Net): number =>
  net.type === "leaf" ? 1 : net.type === "series" ? net.children.reduce((sum, c) => sum + seriesDepth(c), 0) : Math.max(...net.children.map(seriesDepth))

export const conducts = (net: Net, signals: Record<string, boolean>, kind: "n" | "p"): boolean => {
  if (net.type === "leaf") return kind === "n" ? signals[net.signal] : !signals[net.signal]
  return net.type === "series" ? net.children.every((c) => conducts(c, signals, kind)) : net.children.some((c) => conducts(c, signals, kind))
}

const inverterStage = (input: string, output: string): Stage => ({ output, pdn: { type: "leaf", signal: input }, pun: { type: "leaf", signal: input } })

export function designGate(text: string): DesignResult {
  const compiled = compileExpression(stripAssignment(text))
  if (!compiled.ok) return compiled
  const { node, variables } = compiled
  const F = "F"
  const Fbar = "F'"

  // 1) F = ¬(expresión AND/OR de variables): una etapa, la PDN es la propia expresión.
  if (node.type === "not") {
    const tree = positiveTree(node.arg)
    if (tree) return finish("directa", variables, [], [{ output: F, pdn: tree, pun: dual(tree) }], node)
  }
  // 2) F = expresión AND/OR de variables: la etapa da ¬F y un inversor la devuelve a F.
  const positive = positiveTree(node)
  if (positive) return finish("inversor-salida", variables, [], [{ output: Fbar, pdn: positive, pun: dual(positive) }, inverterStage(Fbar, F)], node)

  // 3) Caso general: la PDN conduce cuando F = 0, en suma de productos mínima de ¬F; los literales negados
  //    necesitan un inversor en la entrada.
  const rows = 2 ** variables.length
  const zeros: number[] = []
  let ones = 0
  for (let row = 0; row < rows; row++) {
    if (evaluateExpression(node, rowValues(variables, row))) ones++
    else zeros.push(row)
  }
  if (ones === 0 || zeros.length === 0) return { ok: false, error: `La función es constante (${ones === 0 ? "0" : "1"}): una puerta CMOS no la necesita, se conecta la salida a ${ones === 0 ? "tierra" : "V_DD"}.` }
  const { terms } = minimize(zeros, [], variables.length)
  const inverted = new Set<string>()
  const products: Net[] = terms.map((term) => {
    const leaves: Net[] = literalsOf(term, variables).map(({ name, negated }) => {
      if (negated) inverted.add(name)
      return { type: "leaf", signal: negated ? `${name}'` : name }
    })
    return leaves.length === 1 ? leaves[0] : { type: "series", children: leaves }
  })
  const pdn: Net = products.length === 1 ? products[0] : { type: "parallel", children: products }
  const usedInverters = variables.filter((name) => inverted.has(name))
  return finish(usedInverters.length === 0 ? "directa" : "general", variables, usedInverters, [{ output: F, pdn, pun: dual(pdn) }], node)
}

function finish(strategy: Strategy, variables: string[], inverters: string[], stages: Stage[], expression: Expression): DesignResult {
  const transistors = stages.reduce((sum, s) => sum + countTransistors(s.pdn) + countTransistors(s.pun), 0) + 2 * inverters.length
  if (transistors > MAX_TRANSISTORS) return { ok: false, error: `La puerta necesita ${transistors} transistores; el límite son ${MAX_TRANSISTORS}.` }
  return { ok: true, design: { strategy, output: "F", variables, inverters, stages, transistors }, expression }
}

export type StageTrace = { output: string; pdnOn: boolean; punOn: boolean; value: boolean | null; conflict: "cortocircuito" | "flotante" | null }

// Valor de la salida para unas entradas, con el estado de las dos redes de cada etapa.
export function simulateGate(design: CmosDesign, inputs: Record<string, boolean>) {
  const signals: Record<string, boolean> = { ...inputs }
  for (const name of design.inverters) signals[`${name}'`] = !inputs[name]
  const trace: StageTrace[] = []
  for (const stage of design.stages) {
    const pdnOn = conducts(stage.pdn, signals, "n")
    const punOn = conducts(stage.pun, signals, "p")
    const value = pdnOn === punOn ? null : punOn
    trace.push({ output: stage.output, pdnOn, punOn, value, conflict: pdnOn && punOn ? "cortocircuito" : !pdnOn && !punOn ? "flotante" : null })
    signals[stage.output] = value ?? false
  }
  return { value: signals[design.output], trace, signals }
}

// ¿Coincide el circuito con la función para todas las filas, sin cortocircuitos ni salidas flotantes?
export function verifyGate(design: CmosDesign, expression: Expression): boolean {
  for (let row = 0; row < 2 ** design.variables.length; row++) {
    const values = rowValues(design.variables, row)
    const result = simulateGate(design, values)
    if (result.trace.some((t) => t.conflict)) return false
    if (result.value !== evaluateExpression(expression, values)) return false
  }
  return true
}

export type Transistor = { name: string; kind: "NMOS" | "PMOS"; gate: string; stage: number; role: "PDN" | "PUN" | "inversor" }

// Lista de transistores con nombre (MN1…, MP1…), en el orden en que se recorren las redes.
export function netlist(design: CmosDesign): Transistor[] {
  const list: Transistor[] = []
  let n = 0
  let p = 0
  const walk = (net: Net, kind: "NMOS" | "PMOS", stage: number, role: Transistor["role"]) => {
    if (net.type === "leaf") list.push({ name: kind === "NMOS" ? `MN${++n}` : `MP${++p}`, kind, gate: net.signal, stage, role })
    else net.children.forEach((child) => walk(child, kind, stage, role))
  }
  for (const name of design.inverters) {
    list.push({ name: `MP${++p}`, kind: "PMOS", gate: name, stage: -1, role: "inversor" }, { name: `MN${++n}`, kind: "NMOS", gate: name, stage: -1, role: "inversor" })
  }
  design.stages.forEach((stage, index) => {
    walk(stage.pun, "PMOS", index, "PUN")
    walk(stage.pdn, "NMOS", index, "PDN")
  })
  return list
}

// --- Trazado -----------------------------------------------------------------------------------------
// Cada red mide un ancho y un alto y tiene sus dos terminales (arriba y abajo) en el centro de su caja.

export const LEAF_WIDTH = 104
export const LEAF_HEIGHT = 66
const RAIL = 14

export type Segment = [number, number, number, number]
export type Placed = { signal: string; x: number; y: number }
export type Layout = { width: number; height: number; segments: Segment[]; leaves: Placed[] }

function measure(net: Net): { width: number; height: number } {
  if (net.type === "leaf") return { width: LEAF_WIDTH, height: LEAF_HEIGHT }
  const sizes = net.children.map(measure)
  if (net.type === "series") return { width: Math.max(...sizes.map((s) => s.width)), height: sizes.reduce((sum, s) => sum + s.height, 0) }
  return { width: sizes.reduce((sum, s) => sum + s.width, 0), height: Math.max(...sizes.map((s) => s.height)) + 2 * RAIL }
}

export function layoutNet(net: Net): Layout {
  const { width, height } = measure(net)
  const segments: Segment[] = []
  const leaves: Placed[] = []
  const place = (node: Net, x: number, y: number, boxHeight: number) => {
    const size = measure(node)
    const cx = x + size.width / 2
    if (node.type === "leaf") {
      leaves.push({ signal: node.signal, x: cx, y })
      return
    }
    if (node.type === "series") {
      let top = y
      for (const child of node.children) {
        const childSize = measure(child)
        place(child, x + (size.width - childSize.width) / 2, top, childSize.height)
        top += childSize.height
      }
      return
    }
    // Paralelo: dos carriles horizontales y cada rama colgando de ellos.
    const bottom = y + boxHeight
    const inner = boxHeight - 2 * RAIL
    let left = x
    const centres: number[] = []
    for (const child of node.children) {
      const childSize = measure(child)
      const childCx = left + childSize.width / 2
      centres.push(childCx)
      place(child, left, y + RAIL, inner)
      // Cable de la rama hasta los carriles (si es más baja que la más alta).
      segments.push([childCx, y, childCx, y + RAIL], [childCx, y + RAIL + childSize.height, childCx, bottom])
      left += childSize.width
    }
    segments.push([centres[0], y, centres[centres.length - 1], y], [centres[0], bottom, centres[centres.length - 1], bottom])
  }
  place(net, 0, 0, height)
  return { width, height, segments, leaves }
}

// --- Parte eléctrica ---------------------------------------------------------------------------------

export type PowerInput = { alpha: number; cInternal: number; cLoad: number; vdd: number; frequency: number; leakage: number }

export function powerBreakdown({ alpha, cInternal, cLoad, vdd, frequency, leakage }: PowerInput) {
  const capacitance = cInternal + cLoad
  const dynamic = alpha * capacitance * vdd * vdd * frequency
  const staticPower = leakage * vdd
  return { capacitance, dynamic, staticPower, total: dynamic + staticPower, energyPerCycle: alpha * capacitance * vdd * vdd }
}

// C_L = N·C_in + C_cable: cada puerta que se cuelga de la salida suma su capacidad de entrada.
export const loadCapacitance = (fanout: number, cIn: number, cWire: number) => fanout * cIn + cWire

export const averageDelay = (tphl: number, tplh: number) => (tphl + tplh) / 2

// Constante de tiempo de un RC y retardo al 50 %: t ≈ ln 2 · R · C = 0,69·R·C.
export const rcDelay = (resistance: number, capacitance: number) => Math.LN2 * resistance * capacitance

export function estimateDelays(design: CmosDesign, rn: number, rp: number, cLoad: number) {
  // Etapa de salida: la que da F (la última).
  const last = design.stages[design.stages.length - 1]
  const tphl = rcDelay(seriesDepth(last.pdn) * rn, cLoad)
  const tplh = rcDelay(seriesDepth(last.pun) * rp, cLoad)
  return { tphl, tplh, tp: averageDelay(tphl, tplh), depthPdn: seriesDepth(last.pdn), depthPun: seriesDepth(last.pun) }
}

// Nº máximo de puertas que se pueden colgar de la salida sin pasar de un retardo dado, con t_p = 0,69·R·C.
export const maxFanoutForDelay = (budget: number, rEquivalent: number, cIn: number, cWire: number, cInternal = 0) =>
  Math.max(0, Math.floor((budget / (Math.LN2 * rEquivalent) - cWire - cInternal) / cIn + 1e-9))

export type NoiseMargins = { low: number; high: number; consistent: boolean }

// NM_L = V_IL − V_OL, NM_H = V_OH − V_IH. Coherentes si V_OL < V_IL < V_IH < V_OH.
export function noiseMargins(vol: number, vil: number, vih: number, voh: number): NoiseMargins {
  return { low: vil - vol, high: voh - vih, consistent: vol < vil && vil < vih && vih < voh }
}

// Fan-out por corriente (TTL): min(I_OH/I_IH, I_OL/I_IL), en puertas enteras.
export function currentFanout(ioh: number, iih: number, iol: number, iil: number) {
  const high = ioh / iih
  const low = iol / iil
  return { high, low, fanout: Math.floor(Math.min(high, low) + 1e-9) }
}
