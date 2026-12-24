import { hickEqual, fittsIndex } from "../tools/hci/laws.ts"
import { linearRegression } from "../tools/stats/regression.ts"

// Las cuentas de las tres pruebas de Persona-Máquina. Las constantes son las de los apuntes, en ms por bit.
export const FITTS_MS = 100
export const HICK_MS = 150

export type Point = { x: number; y: number }
export type Line = { slope: number; intercept: number }

// La recta que mejor pasa por los puntos. Hacen falta dos abscisas distintas.
export function fitLine(points: Point[]): Line | null {
  if (new Set(points.map((point) => point.x)).size < 2) return null
  const fit = linearRegression(points)
  return fit && { slope: fit.slope, intercept: fit.intercept }
}

// ───────────── Hick ─────────────

export const RING_SIZES = [2, 4, 8]
export type Choice = { n: number; ms: number }

// Los n botones van en un círculo alrededor del centro: todos a la misma distancia y del mismo tamaño, para que lo
// único que cambie sea cuántos hay.
export const ringPositions = (n: number, radius: number): Point[] =>
  Array.from({ length: n }, (_, i) => {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2
    return { x: Math.round(radius * Math.cos(angle)), y: Math.round(radius * Math.sin(angle)) }
  })

export const choicePoints = (choices: Choice[]): Point[] =>
  RING_SIZES.flatMap((n) => {
    const own = choices.filter((choice) => choice.n === n)
    return own.length ? [{ x: hickEqual(n), y: own.reduce((sum, choice) => sum + choice.ms, 0) / own.length }] : []
  })

// ───────────── Memoria ─────────────

export type SpanMode = "letras" | "siglas"
export const SPAN: Record<SpanMode, { from: number; to: number; letters: number }> = {
  letras: { from: 4, to: 12, letters: 1 },
  siglas: { from: 2, to: 10, letters: 3 },
}
export const ACRONYMS = ["USB", "PDF", "DNI", "ESO", "ONU", "CSS", "SQL", "RAM", "CPU", "GPS", "LED", "ADN", "IVA", "DVD", "SMS", "NBA", "FBI", "BBC", "ITV", "UCI"]
const CONSONANTS = [..."BCDFGHJKLMNPQRSTVXZ"]

function draw<T>(items: T[], count: number, random: () => number): T[] {
  const rest = [...items]
  return Array.from({ length: count }, () => rest.splice(Math.floor(random() * rest.length), 1)[0])
}

// `length` elementos sin repetir: letras que no formen ninguna sigla, o siglas enteras.
export function spanItems(mode: SpanMode, length: number, random: () => number): string[] {
  if (mode === "siglas") return draw(ACRONYMS, length, random)
  for (;;) {
    const letters = draw(CONSONANTS, length, random)
    if (!ACRONYMS.some((word) => letters.join("").includes(word))) return letters
  }
}

export const sameAnswer = (typed: string, items: string[]) => typed.toUpperCase().replace(/[^A-Z]/g, "") === items.join("")

// Se sube de uno en uno. Con dos fallos en la misma longitud se acaba.
export type SpanState = { length: number; misses: number; best: number; over: boolean }
export const spanStart = (mode: SpanMode): SpanState => ({ length: SPAN[mode].from, misses: 0, best: SPAN[mode].from - 1, over: false })
export function spanNext(mode: SpanMode, state: SpanState, ok: boolean): SpanState {
  if (!ok) return { ...state, misses: state.misses + 1, over: state.misses + 1 >= 2 }
  const top = state.length === SPAN[mode].to
  return { length: top ? state.length : state.length + 1, misses: 0, best: state.length, over: top }
}

// ───────────── Un menú ─────────────

export const MENU = { height: 400, cursor: 385, gap: 10, top: 5 }
export type MenuPlace = "cursor" | "arriba"

// Un menú vertical de n opciones de alto `size`, abierto junto al cursor o pegado arriba. El movimiento es vertical,
// así que cuenta el alto. Da la media si se eligen todas por igual.
export function menuCost(n: number, size: number, place: MenuPlace) {
  const top = place === "arriba" ? MENU.top : MENU.cursor - MENU.gap - n * size
  const items = Array.from({ length: n }, (_, i) => {
    const y = top + i * size
    const distance = MENU.cursor - (y + size / 2)
    return { y, distance, move: FITTS_MS * fittsIndex(distance, size) }
  })
  const move = items.reduce((sum, item) => sum + item.move, 0) / n
  const decide = HICK_MS * hickEqual(n)
  return { items, move, decide, total: move + decide }
}
