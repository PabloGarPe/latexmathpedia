// Cálculos de las animaciones del problema de valor inicial (tema 2 de RNEDO).

export type FieldExample = { id: string; tex: string; f: (t: number, y: number) => number; levels: number[] }

export const FIELD_RANGE: [number, number] = [-2.2, 2.2]

export const FIELD_EXAMPLES: FieldExample[] = [
  { id: "suma", tex: "y'=t+y", f: (t, y) => t + y, levels: [-2, -1, 0, 1, 2] },
  { id: "circulos", tex: "y'=t^2+y^2", f: (t, y) => t * t + y * y, levels: [0.25, 1, 2.25, 4] },
  { id: "freno", tex: "y'=-y", f: (_, y) => -y, levels: [-1.5, -0.75, 0, 0.75, 1.5] },
]

export type Pendulum = { angle: number; speed: number }

// θ' = ω, ω' = −sen θ (g/ℓ = 1), un paso de Runge-Kutta 4.
export function pendulumStep({ angle, speed }: Pendulum, h: number): Pendulum {
  const slope = (a: number, s: number) => [s, -Math.sin(a)]
  const [a1, s1] = slope(angle, speed)
  const [a2, s2] = slope(angle + (h / 2) * a1, speed + (h / 2) * s1)
  const [a3, s3] = slope(angle + (h / 2) * a2, speed + (h / 2) * s2)
  const [a4, s4] = slope(angle + h * a3, speed + h * s3)
  return { angle: angle + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4), speed: speed + (h / 6) * (s1 + 2 * s2 + 2 * s3 + s4) }
}

export const pendulumEnergy = ({ angle, speed }: Pendulum) => (speed * speed) / 2 - Math.cos(angle)

// y' = 2 − y, y(0) = 0. El integrando es positivo, así que cada área es lo que sube la solución.
export type Rule = "izquierda" | "derecha" | "trapecio"
export const STEP_END = 3
export const stepField = (y: number) => 2 - y
export const stepSolution = (t: number) => 2 - 2 * Math.exp(-t)

export type Step = { t: number; h: number; from: number; to: number; left: number; right: number }

// Todos los pasos hasta STEP_END. `left` y `right` son las alturas del trapecio o rectángulo que sustituye a la integral.
export function methodSteps(rule: Rule, count: number): Step[] {
  const h = STEP_END / count
  const steps: Step[] = []
  let y = 0
  for (let n = 0; n < count; n++) {
    const next = rule === "izquierda" ? y + h * stepField(y) : rule === "derecha" ? (y + 2 * h) / (1 + h) : (y * (1 - h / 2) + 2 * h) / (1 + h / 2)
    const [start, end] = [stepField(y), stepField(next)]
    steps.push({ t: n * h, h, from: y, to: next, left: rule === "derecha" ? end : start, right: rule === "izquierda" ? start : end })
    y = next
  }
  return steps
}

export type ConeExample = { id: string; tex: string; f: (y: number) => number; y: [number, number]; range: [number, number]; start: number; maxSlope: number; verdict: string; note: string }

export const CONE_EXAMPLES: ConeExample[] = [
  { id: "seno", tex: "\\operatorname{sen}y", f: Math.sin, y: [-6, 6], range: [-3, 3], start: 1, maxSlope: 3, verdict: "sen y es lipschitziana", note: "Con L = 1 la gráfica no se sale del cono, lo pongas donde lo pongas: es lipschitziana." },
  { id: "cuadrado", tex: "y^2", f: (y) => y * y, y: [-6, 6], range: [-4, 36], start: 1, maxSlope: 10, verdict: "y² no lo es en toda la recta", note: "Elijas la L que elijas, llevando el punto bastante lejos la gráfica se sale. Solo vale si te quedas en una banda acotada: es localmente lipschitziana." },
  { id: "raiz", tex: "\\sqrt{|y|}", f: (y) => Math.sqrt(Math.abs(y)), y: [-1, 1], range: [-0.5, 1.2], start: 0, maxSlope: 4, verdict: "√|y| no lo es cerca de 0", note: "En y = 0 la gráfica sube en vertical y se sale de cualquier cono, por muy abierto que esté." },
]

// ¿Se sale la gráfica del cono de pendiente ±L con vértice en (at, f(at))?
export const outsideCone = (f: (y: number) => number, at: number, slope: number, y: number) => Math.abs(f(y) - f(at)) > slope * Math.abs(y - at) + 1e-12

// y' = √|y|, y(0) = 0: se queda en 0 hasta el instante c y entonces despega.
export const branch = (t: number, c: number) => (t > c ? (t - c) ** 2 / 4 : 0)

// y' = y², y(0) = η: η / (1 − ηt), que se va a infinito en t = 1/η.
export const blowUp = (t: number, eta: number) => (eta * t < 1 ? eta / (1 - eta * t) : Infinity)

// y' = sen y, y(0) = η: tan(y/2) = tan(η/2)·eᵗ.
export const sineFlow = (t: number, eta: number) => 2 * Math.atan(Math.tan(eta / 2) * Math.exp(t))
