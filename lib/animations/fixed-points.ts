// Cuentas de «El punto que no se mueve» (#749): un mapa encima de sí mismo, una tecla que se repite y curvas de Picard.
export type Point = [number, number]
// El mapa encogido, girado y puesto encima: p ↦ centro + escala · giro(p).
export type Placing = { at: Point; scale: number; angle: number }
export const place = ({ at, scale, angle }: Placing, [x, y]: Point): Point => {
  const [c, s] = [scale * Math.cos((angle * Math.PI) / 180), scale * Math.sin((angle * Math.PI) / 180)]
  return [at[0] + c * x - s * y, at[1] + s * x + c * y]
}
// El punto que cae encima de sí mismo.
export function still({ at: [u, v], scale, angle }: Placing): Point {
  const [c, s] = [scale * Math.cos((angle * Math.PI) / 180), scale * Math.sin((angle * Math.PI) / 180)]
  const det = (1 - c) ** 2 + s ** 2
  return [((1 - c) * u - s * v) / det, (s * u + (1 - c) * v) / det]
}
export const MAP: Point = [10.7, 8.6]
// Hasta dónde se puede llevar el centro sin que el mapa pequeño se salga del grande.
export function room(scale: number, angle: number): Point {
  const [c, s] = [Math.abs(Math.cos((angle * Math.PI) / 180)), Math.abs(Math.sin((angle * Math.PI) / 180))]
  return [MAP[0] / 2 - (scale * (MAP[0] * c + MAP[1] * s)) / 2, MAP[1] / 2 - (scale * (MAP[0] * s + MAP[1] * c)) / 2]
}
// De longitud y latitud al papel, con España en el centro.
export const onPaper = ([lon, lat]: Point): Point => [(lon + 3) * 0.766, lat - 39.9]

export const KEYS = {
  cos: { text: "cos x", f: Math.cos, window: [0, 1.6], start: 0.2 },
  raiz: { text: "√(x + 2)", f: (x: number) => Math.sqrt(x + 2), window: [0, 4], start: 0.3 },
  tres: { text: "3 / x", f: (x: number) => 3 / x, window: [0, 4], start: 1.1 },
} as const satisfies Record<string, { text: string; f: (x: number) => number; window: [number, number]; start: number }>
export type KeyId = keyof typeof KEYS
export const PRESSES = 16
export function press(f: (x: number) => number, start: number, times = PRESSES): number[] {
  const list = [start]
  while (list.length <= times) list.push(f(list[list.length - 1]))
  return list
}

// Picard para x′ = x, x(0) = 1: de una curva cualquiera a 1 + ∫₀ᵗ x.
export const SPAN: [number, number] = [-2, 2]
const GRID = 200
export const times = Array.from({ length: GRID + 1 }, (_, i) => SPAN[0] + ((SPAN[1] - SPAN[0]) * i) / GRID)
export const GUESSES = { recta: () => 1, garabato: (t: number) => 3 + 2.2 * Math.sin(3.2 * t) + 0.4 * t } satisfies Record<string, (t: number) => number>
export type GuessId = keyof typeof GUESSES
export function improve(curve: number[]): number[] {
  const [dt, middle] = [(SPAN[1] - SPAN[0]) / GRID, GRID / 2]
  const sums = [0]
  for (let i = 1; i <= GRID; i++) sums.push(sums[i - 1] + (dt * (curve[i - 1] + curve[i])) / 2)
  return sums.map((sum) => 1 + sum - sums[middle])
}
export function picard(guess: GuessId, rounds: number): number[][] {
  const list = [times.map(GUESSES[guess])]
  while (list.length <= rounds) list.push(improve(list[list.length - 1]))
  return list
}
