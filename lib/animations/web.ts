// Cálculos de las animaciones de Software y Estándares para la Web (#682): la cascada y la herencia de CSS, lo que
// ocupa una caja, cómo se recoloca una página y en qué orden ejecuta JavaScript lo que se le encarga.
import { compareSpecificity, selectorSpecificity, type Specificity } from "../tools/web/specificity.ts"

// ───── La cascada ─────
export type Rule = { id: string; origin: "navegador" | "autor"; selector: string; color: string; css: string; important?: boolean }
export const LINK = '<a id="inicio" class="menu" href="/">Inicio</a>'
export const RULES: Rule[] = [
  { id: "ua", origin: "navegador", selector: "a:link", color: "azul", css: "blue" },
  { id: "tag", origin: "autor", selector: "a", color: "verde", css: "green" },
  { id: "nested", origin: "autor", selector: "nav a", color: "morado", css: "purple" },
  { id: "class", origin: "autor", selector: ".menu", color: "naranja", css: "darkorange" },
  { id: "again", origin: "autor", selector: ".menu", color: "rojo", css: "crimson" },
  { id: "id", origin: "autor", selector: "#inicio", color: "turquesa", css: "teal" },
  { id: "important", origin: "autor", selector: "a", color: "gris", css: "dimgray", important: true },
]
export const specificityOf = (selector: string): Specificity => {
  const result = selectorSpecificity(selector)
  if (!result.ok) throw new Error(result.error)
  return result.value.spec
}
const layerOf = (rule: Rule) => (rule.important ? 2 : rule.origin === "autor" ? 1 : 0)
export type Criterion = "origen" | "especificidad" | "orden"
// En qué criterio cae cada regla; la que no cae en ninguno es la que gana. Las reglas van en el orden de la hoja.
export function knockout(rules: Rule[]): { out: Record<string, Criterion>; winner: Rule } {
  const out: Record<string, Criterion> = {}
  const keep = (alive: Rule[], criterion: Criterion, test: (rule: Rule) => boolean) => alive.filter((rule) => test(rule) || void (out[rule.id] = criterion))
  const layer = Math.max(...rules.map(layerOf))
  let alive = keep(rules, "origen", (rule) => layerOf(rule) === layer)
  const best = alive.map((rule) => specificityOf(rule.selector)).sort(compareSpecificity).at(-1)!
  alive = keep(alive, "especificidad", (rule) => compareSpecificity(specificityOf(rule.selector), best) === 0)
  const winner = alive.at(-1)!
  keep(alive, "orden", (rule) => rule === winner)
  return { out, winner }
}

// Columna a columna, de izquierda a derecha: decide la primera distinta. `null` si empatan.
export const decidingColumn = (a: Specificity, b: Specificity) => { const at = a.findIndex((value, i) => value !== b[i]); return at < 0 ? null : at }
export const points = ([ids, classes, tags]: Specificity) => 100 * ids + 10 * classes + tags

// ───── La herencia ─────
export const ELEMENTS = ["body", "main", "article", "em"] as const
export type Property = "color" | "font-size" | "margin" | "border"
export const PROPERTIES: Record<Property, { inherited: boolean; body: string; own: string; initial: string }> = {
  color: { inherited: true, body: "blue", own: "crimson", initial: "black" },
  "font-size": { inherited: true, body: "20px", own: "14px", initial: "16px" },
  margin: { inherited: false, body: "14px", own: "6px", initial: "0" },
  border: { inherited: false, body: "2px solid", own: "4px dotted", initial: "none" },
}
export type Source = "propia" | "heredada" | "inicial"
// `body` lleva una regla y, si `own`, también `article`.
export function inherit(property: Property, own: boolean): { element: string; value: string; source: Source }[] {
  const { inherited, body, own: mine, initial } = PROPERTIES[property]
  let parent = initial
  return ELEMENTS.map((element) => {
    const declared = element === "body" ? body : element === "article" && own ? mine : null
    const value = declared ?? (inherited ? parent : initial)
    parent = value
    return { element, value, source: declared ? "propia" : inherited ? "heredada" : "inicial" }
  })
}

// ───── Las cajas ─────
export type Sizing = "content-box" | "border-box"
export type Box = { width: number; padding: number; border: number; margin: number; sizing: Sizing }
export function boxSizes({ width, padding, border, margin, sizing }: Box) {
  const frame = 2 * (padding + border)
  const content = sizing === "content-box" ? width : Math.max(0, width - frame)
  const visible = content + frame
  return { content, visible, total: visible + 2 * margin }
}
// Dos cajas al 50 % de un contenedor: ¿caben en la misma línea?
export const halvesFit = (container: number, padding: number, border: number, sizing: Sizing) => 2 * boxSizes({ width: container / 2, padding, border, margin: 0, sizing }).visible <= container

// ───── La página que se recoloca ─────
export type PageMode = "fijo" | "media" | "rejilla"
export type Block = { name: string; x: number; y: number; w: number; h: number }
export const BREAKPOINT = 600
const [FIXED, EDGE, GAP, SIDE, LEAST] = [960, 16, 16, 150, 200]
const STACKED = { Menú: 64, Contenido: 210, Noticias: 110 }
export function pageLayout(mode: PageMode, width: number): { blocks: Block[]; columns: number; width: number; height: number } {
  const page = mode === "fijo" ? FIXED : width
  const inner = page - 2 * EDGE
  const names = Object.keys(STACKED) as (keyof typeof STACKED)[]
  const columns = mode === "rejilla" ? Math.max(1, Math.min(3, Math.floor((inner + GAP) / (LEAST + GAP)))) : mode === "media" && width <= BREAKPOINT ? 1 : 3
  const blocks: Block[] = [{ name: "Cabecera", x: EDGE, y: EDGE, w: inner, h: 56 }]
  let y = EDGE + 56 + GAP
  for (let row = 0; row < names.length; row += columns) {
    const inRow = names.slice(row, row + columns)
    const h = Math.max(...inRow.map((name) => STACKED[name]))
    const equal = (inner - (columns - 1) * GAP) / columns
    let x = EDGE
    for (const name of inRow) {
      const w = mode === "rejilla" || columns === 1 ? equal : name === "Contenido" ? inner - 2 * SIDE - 2 * GAP : SIDE
      blocks.push({ name, x, y, w, h })
      x += w + GAP
    }
    y += h + GAP
  }
  return { blocks, columns, width: page, height: y }
}

// ───── Recargar o pedir solo los datos ─────
export type LoadMode = "recarga" | "fetch"
export const LOAD = { click: 0.6, leaves: 1.4, answer: 3.2, painted: 4.4, end: 6 }
export function pageAt(mode: LoadMode, t: number) {
  const asked = t >= LOAD.click
  if (mode === "fetch") return { asked, blank: false, painting: false, loading: asked && t < LOAD.answer, comments: t >= LOAD.answer ? 5 : 3, draft: true }
  return { asked, blank: t >= LOAD.leaves && t < LOAD.answer, painting: t >= LOAD.answer && t < LOAD.painted, loading: asked && t < LOAD.leaves, comments: t >= LOAD.answer ? 5 : 3, draft: t < LOAD.leaves }
}

// ───── La pila y la cola ─────
type Callback = { line: number; text: string }
type Order = { line: number; name: string } & ({ kind: "log"; text: string } | { kind: "busy" } | { kind: "timer" | "promise" | "fetch"; then: Callback })
export type Program = { id: string; label: string; lines: string[]; orders: Order[] }
export const PROGRAMS: Program[] = [
  {
    id: "fetch",
    label: "Un fetch",
    lines: ['console.log("pido");', "fetch(url).then(() =>", '  console.log("ha llegado"));', 'console.log("sigo");'],
    orders: [
      { line: 0, name: "console.log", kind: "log", text: "pido" },
      { line: 1, name: "fetch", kind: "fetch", then: { line: 2, text: "ha llegado" } },
      { line: 3, name: "console.log", kind: "log", text: "sigo" },
    ],
  },
  {
    id: "zero",
    label: "Un temporizador a 0",
    lines: ['console.log("uno");', "setTimeout(() =>", '  console.log("dos"), 0);', 'console.log("tres");'],
    orders: [
      { line: 0, name: "console.log", kind: "log", text: "uno" },
      { line: 1, name: "setTimeout", kind: "timer", then: { line: 2, text: "dos" } },
      { line: 3, name: "console.log", kind: "log", text: "tres" },
    ],
  },
  {
    id: "both",
    label: "Quién va antes",
    lines: ["setTimeout(() =>", '  console.log("temporizador"), 0);', "Promise.resolve().then(() =>", '  console.log("promesa"));', 'console.log("fin");'],
    orders: [
      { line: 0, name: "setTimeout", kind: "timer", then: { line: 1, text: "temporizador" } },
      { line: 2, name: "then", kind: "promise", then: { line: 3, text: "promesa" } },
      { line: 4, name: "console.log", kind: "log", text: "fin" },
    ],
  },
  {
    id: "busy",
    label: "Un cálculo largo",
    lines: ["setTimeout(() =>", '  console.log("¡ya!"), 1000);', "calcularTresSegundos();", 'console.log("fin");'],
    orders: [
      { line: 0, name: "setTimeout", kind: "timer", then: { line: 1, text: "¡ya!" } },
      { line: 2, name: "calcular…", kind: "busy" },
      { line: 3, name: "console.log", kind: "log", text: "fin" },
    ],
  },
]
export type LoopMoment = "log" | "encarga" | "ocupada" | "vacía" | "llega" | "recoge" | "acaba"
export type LoopFrame = { moment: LoopMoment; line: number | null; stack: string[]; outside: string[]; queue: string[]; output: string[] }
const OUTSIDE = { timer: "temporizador", fetch: "petición", promise: "" }
export function loopFrames({ id, orders }: Program): LoopFrame[] {
  const frames: LoopFrame[] = []
  const output: string[] = []
  let outside: { name: string; then: Callback }[] = []
  // Lo de las promesas se atiende antes que los temporizadores.
  let [first, later]: [Callback[], Callback[]] = [[], []]
  const push = (moment: LoopMoment, line: number | null, stack: string[]) => frames.push({ moment, line, stack, outside: outside.map((item) => item.name), queue: [...first, ...later].map((item) => item.text), output: [...output] })
  const timers = () => {
    later.push(...outside.filter((item) => item.name === OUTSIDE.timer).map((item) => item.then))
    outside = outside.filter((item) => item.name !== OUTSIDE.timer)
  }
  for (const order of orders) {
    if (order.kind === "log") {
      // Un temporizador a 0 ya ha vencido en la línea siguiente.
      if (id !== "busy") timers()
      output.push(order.text)
    } else if (order.kind === "busy") timers()
    else if (order.kind === "promise") {
      timers()
      first.push(order.then)
    } else outside.push({ name: OUTSIDE[order.kind], then: order.then })
    push(order.kind === "log" ? "log" : order.kind === "busy" ? "ocupada" : "encarga", order.line, ["programa", order.name])
  }
  push("vacía", null, [])
  while (first.length + later.length + outside.length) {
    if (first.length + later.length === 0) {
      first = outside.map((item) => item.then)
      outside = []
      push("llega", null, [])
    }
    const next = first.length ? first.shift()! : later.shift()!
    output.push(next.text)
    push("recoge", next.line, ["función", "console.log"])
  }
  push("acaba", null, [])
  return frames
}
