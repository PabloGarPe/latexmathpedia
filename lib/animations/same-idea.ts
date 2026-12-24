// Cuentas de «Una idea, muchas asignaturas» (#749): mirar de cerca, la sombra más corta y el truco de la diagonal.
export type Point = { x: number; y: number }

const jag = (x: number) => { let sum = 0; for (let k = 0; k < 22; k++) sum += 0.6 ** k * Math.cos(3 ** k * Math.PI * x); return sum }
export const CURVES = {
  suave: { text: "Una curva suave", f: (x: number) => Math.sin(2 * x) + 0.3 * x * x, at: 0.6, slope: 2 * Math.cos(1.2) + 0.36 },
  pico: { text: "Con un pico", f: (x: number) => Math.abs(x - 0.6) * (1 + 0.5 * Math.sin(3 * x)) - 0.3, at: 0.6, slope: null },
  rugosa: { text: "Arrugada del todo", f: (x: number) => jag(x) / 1.6, at: 0.6, slope: null },
} as const
export type CurveKey = keyof typeof CURVES
const LOOK = 200
export const look = (key: CurveKey, half: number): Point[] => Array.from({ length: 2 * LOOK + 1 }, (_, i) => { const d = (half * (i - LOOK)) / LOOK; return { x: d / half, y: CURVES[key].f(CURVES[key].at + d) } })
// Lo que se separa del segmento que une sus extremos, respecto a la altura de lo que se ve.
export function bend(points: Point[]): number {
  const [first, last] = [points[0], points[points.length - 1]]
  const heights = points.map(({ y }) => y)
  const off = points.map(({ x, y }) => Math.abs(y - first.y - ((last.y - first.y) * (x - first.x)) / (last.x - first.x)))
  return Math.max(...off) / (Math.max(...heights) - Math.min(...heights))
}

// Una hoja que se deforma y su versión recta (la jacobiana) en un punto.
export const CENTER: Point = { x: 0.5, y: 0.3 }
export const deform = ({ x, y }: Point): Point => ({ x: x + 0.35 * Math.sin(2 * y) + 0.2 * x * y, y: y + 0.3 * Math.sin(2.2 * x) - 0.25 * y * y })
export const jacobian = ({ x, y }: Point) => [[1 + 0.2 * y, 0.7 * Math.cos(2 * y) + 0.2 * x], [0.66 * Math.cos(2.2 * x), 1 - 0.5 * y]]

// Un péndulo con rozamiento cerca de su reposo.
export const field = ({ x, y }: Point): Point => ({ x: y, y: -Math.sin(x) - 0.4 * y })
export const straightField = ({ x, y }: Point): Point => ({ x: y, y: -x - 0.4 * y })

// La sombra: el pie de la perpendicular sobre la recta que pasa por el origen con esa dirección.
export const DIRECTION: Point = { x: 0.9, y: 0.4358898943540674 }
export const shadow = ({ x, y }: Point) => x * DIRECTION.x + y * DIRECTION.y

// La montaña que se copia con ondas y la mejor cantidad de cada una.
export const target = (x: number) => (x < 0.35 ? x / 0.35 : (1 - x) / 0.65)
const STEPS = 400
export const WAVES = 3
const average = (g: (x: number) => number) => { let sum = 0; for (let k = 0; k < STEPS; k++) sum += g((k + 0.5) / STEPS); return sum / STEPS }
export const bestAmount = (n: number) => 2 * average((x) => target(x) * Math.sin(Math.PI * n * x))
export const copyOf = (amounts: number[], x: number) => amounts.reduce((sum, amount, i) => sum + amount * Math.sin(Math.PI * (i + 1) * x), 0)
export const missOf = (amounts: number[]) => Math.sqrt(average((x) => (target(x) - copyOf(amounts, x)) ** 2))

// Dos tablas y la misma jugada: cambiar la diagonal.
export const SIZE = 7
export const DIGITS = ["3141592", "7182818", "4142135", "6180339", "3333333", "5772156", "1010010"].map((row) => [...row].map(Number))
export const HALTS = ["1101001", "0110100", "1011011", "0010110", "1110010", "0101101", "1001010"].map((row) => [...row].map((bit) => bit === "1"))
export const otherDigit = (digit: number) => (digit === 5 ? 4 : 5)
export const newNumber = DIGITS.map((row, i) => otherDigit(row[i]))
export const newProgram = HALTS.map((row, i) => !row[i])
