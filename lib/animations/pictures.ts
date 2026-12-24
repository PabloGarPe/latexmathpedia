// Cuentas de «Se entiende con un dibujo» (#748): el hotel infinito, 0,999…, la raíz de 2 y el copo de Koch.

// Hotel: habitaciones 1, 2, 3… A cada huésped se le dice adónde ir.
export type Guest = { bus: number; seat: number }
export type Plan = "uno" | "autobus" | "todos"
// `bus` 0 son los que ya estaban; `seat` empieza en 1.
export const roomOf = (plan: Plan, { bus, seat }: Guest) => (plan === "uno" ? (bus ? 1 : seat + 1) : plan === "autobus" ? (bus ? 2 * seat - 1 : 2 * seat) : 2 ** bus * (2 * seat - 1))
export function guestIn(plan: Plan, room: number): Guest {
  if (plan === "uno") return room === 1 ? { bus: 1, seat: 1 } : { bus: 0, seat: room - 1 }
  if (plan === "autobus") return room % 2 ? { bus: 1, seat: (room + 1) / 2 } : { bus: 0, seat: room / 2 }
  let bus = 0
  while (room % 2 === 0) [room, bus] = [room / 2, bus + 1]
  return { bus, seat: (room + 1) / 2 }
}

// Cuántos nueves hacen falta para pasar de un número menor que 1, escrito con cifras decimales.
export const MAX_DIGITS = 10
export function ninesToBeat(digits: string): number {
  const first = [...digits].findIndex((digit) => digit !== "9")
  return first < 0 ? (digits ? digits.length + 1 : 1) : first + 1
}

// Dos cuadrados de lado b dentro de uno de lado a: se pisan en 2b − a y dejan dos huecos de a − b.
export type Pair = { a: number; b: number }
export const inner = ({ a, b }: Pair): Pair => ({ a: 2 * b - a, b: a - b })
export function descent(pair: Pair): Pair[] {
  const list = [pair]
  while (list[list.length - 1].b > 1 && list.length < 12) list.push(inner(list[list.length - 1]))
  return list
}
export const gap = ({ a, b }: Pair) => a * a - 2 * b * b
export const closest = (b: number): Pair => ({ a: Math.round(b * Math.SQRT2), b })

export type Spot = { x: number; y: number }
const TURN = Math.sqrt(3) / 6
// Cada lado se cambia por cuatro de un tercio, con un pico hacia fuera.
export function kochSide(from: Spot, to: Spot, level: number): Spot[] {
  if (level === 0) return [from]
  const at = (t: number, out = 0): Spot => ({ x: from.x + (to.x - from.x) * t + (to.y - from.y) * out, y: from.y + (to.y - from.y) * t - (to.x - from.x) * out })
  const corners = [from, at(1 / 3), at(1 / 2, -TURN), at(2 / 3), to]
  return corners.slice(1).flatMap((corner, i) => kochSide(corners[i], corner, level - 1))
}
export const coast = (level: number): Spot[] => [...kochSide({ x: 0, y: 0 }, { x: 1, y: 0 }, level), { x: 1, y: 0 }]
const ROOT = Math.sqrt(3)
const TRIANGLE: Spot[] = [{ x: 0, y: 1 / ROOT }, { x: -0.5, y: -ROOT / 6 }, { x: 0.5, y: -ROOT / 6 }]
// Los vértices en el sentido en que los picos salen hacia fuera.
export const snowflake = (level: number): Spot[] => [0, 1, 2].flatMap((i) => kochSide(TRIANGLE[(3 - i) % 3], TRIANGLE[(2 - i + 3) % 3], level))
export const flakeLength = (level: number) => 3 * (4 / 3) ** level
// Área comparada con la del triángulo de partida: tiende a 8/5.
export const flakeArea = (level: number) => 8 / 5 - (3 / 5) * (4 / 9) ** level
export const areaOf = (points: Spot[]) => Math.abs(points.reduce((sum, one, i) => { const next = points[(i + 1) % points.length]; return sum + one.x * next.y - next.x * one.y }, 0)) / 2
