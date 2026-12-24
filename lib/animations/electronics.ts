import { conducts, dual, type Net } from "../tools/electronics/cmos.ts"
import { seriesCircuit, zenerPoint, type DiodeModel } from "../tools/electronics/diode.ts"
import { seededRandom } from "../random.ts"

// Cálculos de las animaciones de Tecnología Electrónica (#683), sobre los de las herramientas.

// --- La barrera de la unión -----------------------------------------------------------------------------------------------

// Tensión de la barrera sin nada conectado, y energía media de los electrones. La segunda está exagerada (a temperatura
// ambiente son 0,026 eV) para que se vean a distintas alturas.
export const BARRIER = 0.8
const SPREAD = 0.1
export const ELECTRONS = 24
export const barrierAt = (voltage: number) => BARRIER - voltage
// Ancho de la zona de deplexión, como fracción del dibujo: crece con la raíz de la barrera.
export const depletionAt = (voltage: number) => 0.24 * Math.sqrt(barrierAt(voltage) / BARRIER)

export type Electron = { energy: number; x: number; direction: 1 | -1 }
// Las energías son los cuantiles de una exponencial: muchos con poca y pocos con mucha.
export const firstElectrons = (): Electron[] => {
  const random = seededRandom(683)
  return Array.from({ length: ELECTRONS }, (_, i) => ({
    energy: -SPREAD * Math.log(1 - (i + 0.5) / ELECTRONS),
    x: 0.66 + 0.32 * random(),
    direction: random() < 0.5 ? 1 : -1,
  }))
}
export const canJump = (electron: Electron, voltage: number) => electron.energy > barrierAt(voltage)
export const jumpers = (voltage: number) => firstElectrons().filter((electron) => canJump(electron, voltage)).length

// Altura del suelo en x: abajo en la zona N (a la derecha), arriba en la P y una rampa en medio.
export function floorAt(x: number, voltage: number) {
  const width = depletionAt(voltage)
  return barrierAt(voltage) * Math.min(Math.max((0.5 + width / 2 - x) / width, 0), 1)
}

// Mueve los electrones una distancia `step`. Los que no tienen energía para la rampa se dan la vuelta; los que cruzan
// salen por la izquierda y otro entra por la derecha.
export function drift(electrons: Electron[], voltage: number, step: number) {
  const [height, width] = [barrierAt(voltage), depletionAt(voltage)]
  const [left, right] = [0.5 - width / 2, 0.5 + width / 2]
  let crossed = 0
  const moved = electrons.map((electron): Electron => {
    let { x, direction } = electron
    x += direction * step
    const limit = canJump(electron, voltage) ? 0 : right - (width * electron.energy) / height
    if (x >= 0.99) [x, direction] = [0.99, -1]
    else if (x < limit && x > left) [x, direction] = [limit, 1]
    else if (x <= 0) {
      crossed++
      ;[x, direction] = [0.99, -1]
    }
    // Si la barrera sube cuando ya está en la zona P, sigue su camino.
    else if (x <= left) direction = -1
    return { ...electron, x, direction }
  })
  return { electrons: moved, crossed }
}

// --- La curva y sus modelos -----------------------------------------------------------------------------------------------

// Un diodo de silicio que da unos 93 mA a 0,7 V, como el del circuito de los apuntes (10 V y 100 Ω).
export const SILICON = { kind: "exp", is: 1.6e-13, n: 1, temperature: 300 } as const satisfies DiodeModel
export const MODELS = {
  ideal: { kind: "ideal" },
  practical: { kind: "cvd", vf: 0.7, rb: 0 },
  third: { kind: "cvd", vf: 0.7, rb: 0.23 },
} as const satisfies Record<string, DiodeModel>
export type ModelName = keyof typeof MODELS
export const outputOf = (source: number, model: DiodeModel) => seriesCircuit(source, 100, model).vr

// --- LED y Zener ----------------------------------------------------------------------------------------------------------

export const LED = { voltage: 2, resistance: 150, nominal: 0.02 }
export const ledCurrent = (source: number) => Math.max(0, (source - LED.voltage) / LED.resistance)

export const ZENER = { voltage: 5.1, series: 220, load: 1000, ripple: 1 }
export const wobble = (mean: number, t: number) => mean + ZENER.ripple * (0.7 * Math.sin(2 * t) + 0.3 * Math.sin(7 * t + 1))
export const regulated = (source: number) => zenerPoint(source, ZENER.series, ZENER.voltage, ZENER.load)
// Entrada a partir de la que el Zener empieza a regular con esa carga.
export const ZENER_FROM = (ZENER.voltage * (ZENER.series + ZENER.load)) / ZENER.load
export const zenerState = (mean: number) => {
  const states = Array.from({ length: 200 }, (_, i) => regulated(wobble(mean, (i / 199) * ZENER_TIME)).state === "regula")
  return states.every(Boolean) ? "regula" : states.some(Boolean) ? "a medias" : "corte"
}
export const ZENER_TIME = 6

// --- Las dos redes de una puerta CMOS -------------------------------------------------------------------------------------

const leaf = (signal: string): Net => ({ type: "leaf", signal })
const series = (...children: Net[]): Net => ({ type: "series", children })
const parallel = (...children: Net[]): Net => ({ type: "parallel", children })
// La red de abajo de cada puerta. La de arriba es su reflejo.
export const GATES = {
  inv: leaf("A"),
  nand: series(leaf("A"), leaf("B")),
  nor: parallel(leaf("A"), leaf("B")),
  andOr: series(leaf("A"), parallel(leaf("B"), leaf("C"))),
  orAnd: parallel(series(leaf("A"), leaf("B")), leaf("C")),
} satisfies Record<string, Net>
export type GateName = keyof typeof GATES
export const signalsOf = (net: Net): string[] => (net.type === "leaf" ? [net.signal] : [...new Set(net.children.flatMap(signalsOf))])

export const LEAF = { width: 88, height: 54 }
const RAIL = 10
export type Switch = { kind: "n" | "p"; signal: string; x: number; y: number; from: string; to: string }
export type Wire = { node: string; path: [number, number][] }
export type Circuit = { switches: Switch[]; wires: Wire[]; height: number }

const size = (net: Net): { width: number; height: number } => {
  if (net.type === "leaf") return LEAF
  const sizes = net.children.map(size)
  const [widths, heights] = [sizes.map((box) => box.width), sizes.map((box) => box.height)]
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
  return net.type === "series" ? { width: Math.max(...widths), height: sum(heights) } : { width: sum(widths), height: Math.max(...heights) + 2 * RAIL }
}

// Coloca una red con el centro en x = 0, entre los nudos `from` (arriba, en y) y `to` (abajo, en y + height).
function place(net: Net, kind: "n" | "p", from: string, to: string, y: number, height: number): Circuit {
  const circuit: Circuit = { switches: [], wires: [], height }
  const walk = (node: Net, x: number, top: number, bottom: number, a: string, b: string, id: string) => {
    const box = size(node)
    const slack = (bottom - top - box.height) / 2
    if (slack > 0) circuit.wires.push({ node: a, path: [[x, top], [x, top + slack]] }, { node: b, path: [[x, bottom - slack], [x, bottom]] })
    const start = top + slack
    if (node.type === "leaf") circuit.switches.push({ kind, signal: node.signal, x, y: start, from: a, to: b })
    else if (node.type === "series") {
      let at = start
      node.children.forEach((child, i) => {
        const next = at + size(child).height
        walk(child, x, at, next, i ? `${id}.${i}` : a, i === node.children.length - 1 ? b : `${id}.${i + 1}`, `${id}/${i}`)
        at = next
      })
    } else {
      const end = start + box.height
      let at = x - box.width / 2
      const centres = node.children.map((child) => {
        const centre = at + size(child).width / 2
        at += size(child).width
        return centre
      })
      const ends = [centres[0], centres[centres.length - 1]]
      circuit.wires.push({ node: a, path: ends.map((cx) => [cx, start]) }, { node: b, path: ends.map((cx) => [cx, end]) })
      node.children.forEach((child, i) => {
        circuit.wires.push({ node: a, path: [[centres[i], start], [centres[i], start + RAIL]] }, { node: b, path: [[centres[i], end - RAIL], [centres[i], end]] })
        walk(child, centres[i], start + RAIL, end - RAIL, a, b, `${id}/${i}`)
      })
    }
  }
  walk(net, 0, y, y + height, from, to, kind)
  return circuit
}

// La puerta entera: alimentación, red de los P, salida, red de los N y tierra. `slot` es el alto de cada red.
export function circuitOf(pdn: Net, pun: Net, slot: number) {
  const up = place(pun, "p", "vdd", "y", 0, slot)
  const down = place(pdn, "n", "y", "gnd", slot + OUTPUT, slot)
  return { switches: [...up.switches, ...down.switches], wires: [...up.wires, ...down.wires], height: 2 * slot + OUTPUT }
}
export const OUTPUT = 32

export type Level = "alto" | "bajo" | "corto" | "suelto"
export type Inputs = Record<string, boolean>
export const isOn = ({ kind, signal }: Pick<Switch, "kind" | "signal">, inputs: Inputs) => (kind === "n" ? inputs[signal] : !inputs[signal])

// A qué está conectado cada nudo a través de los interruptores cerrados.
export function levelsOf(switches: Switch[], inputs: Inputs): Record<string, Level> {
  const closed = switches.filter((item) => isOn(item, inputs))
  const reach = (start: string) => {
    const seen = new Set([start])
    for (let grown = true; grown; ) {
      grown = false
      for (const { from, to } of closed) if (seen.has(from) !== seen.has(to)) {
        seen.add(from).add(to)
        grown = true
      }
    }
    return seen
  }
  const [high, low] = [reach("vdd"), reach("gnd")]
  const nodes = new Set(["vdd", "gnd", "y", ...switches.flatMap(({ from, to }) => [from, to])])
  return Object.fromEntries([...nodes].map((node) => [node, high.has(node) ? (low.has(node) ? "corto" : "alto") : low.has(node) ? "bajo" : "suelto"]))
}

export const rowsOf = (names: string[]): Inputs[] =>
  Array.from({ length: 2 ** names.length }, (_, row) => Object.fromEntries(names.map((name, i) => [name, ((row >> (names.length - 1 - i)) & 1) === 1])))

// La red de arriba, reflejada (serie ↔ paralelo) o copiada tal cual de la de abajo.
export const topNet = (pdn: Net, mirrored: boolean) => (mirrored ? dual(pdn) : pdn)
export function outputLevel(pdn: Net, pun: Net, inputs: Inputs): Level {
  const [up, down] = [conducts(pun, inputs, "p"), conducts(pdn, inputs, "n")]
  return up ? (down ? "corto" : "alto") : down ? "bajo" : "suelto"
}

// --- La carga que sube y baja ---------------------------------------------------------------------------------------------

// Tiempos en µs, capacidad en nF y energías en nJ. La constante de tiempo está exagerada para ver la carga.
export const LOAD = 0.05
const TAU = 0.09
export const WINDOW = 8
export const RHYTHMS = { quieta: 0, lenta: 2, rápida: 8 } as const
export type Rhythm = keyof typeof RHYTHMS

// Instantes en que cambia la entrada: empieza a 1, así que el primer cambio carga la salida.
export const edgesOf = (rhythm: Rhythm) => {
  const cycles = RHYTHMS[rhythm]
  return cycles ? Array.from({ length: 2 * cycles }, (_, i) => ((i + 0.5) * WINDOW) / (2 * cycles)) : []
}
// Tensión en la carga, energía sacada de la fuente y valor de la entrada en el instante t.
export function chargeAt(rhythm: Rhythm, supply: number, t: number) {
  let [voltage, energy, input, last] = [0, 0, true, 0]
  const advance = (until: number) => {
    const target = input ? 0 : supply
    const next = target + (voltage - target) * Math.exp(-(until - last) / TAU)
    if (!input) energy += LOAD * supply * (next - voltage)
    ;[voltage, last] = [next, until]
  }
  for (const edge of edgesOf(rhythm)) {
    if (edge > t) break
    advance(edge)
    input = !input
  }
  advance(t)
  return { voltage, energy, input, moving: last > 0 && Math.abs(voltage - (input ? 0 : supply)) > 0.05 * supply }
}
