// Cálculos de las animaciones de Ecuaciones Diferenciales I (#666).

import { classifyLinear, linearFlow } from "../tools/ode/planar.ts"

export type Vec = [number, number]
export type Field = (x: number, y: number) => Vec

// ψ(t, x*): dónde está en el instante t la solución de x′ = f(x) que en 0 pasa por x* (Runge-Kutta 4). Si se escapa a
// infinito antes de t, NaN.
export function flow(field: Field, [x0, y0]: Vec, t: number, maxStep = 0.02): Vec {
  const steps = Math.max(1, Math.ceil(Math.abs(t) / maxStep))
  const h = t / steps
  let [x, y] = [x0, y0]
  for (let i = 0; i < steps; i++) {
    const [a1, b1] = field(x, y)
    const [a2, b2] = field(x + (h / 2) * a1, y + (h / 2) * b1)
    const [a3, b3] = field(x + (h / 2) * a2, y + (h / 2) * b2)
    const [a4, b4] = field(x + h * a3, y + h * b3)
    x += (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4)
    y += (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4)
    if (!(Math.abs(x) + Math.abs(y) < 60)) return [NaN, NaN]
  }
  return [x, y]
}

// Camino de un punto por el flujo entre dos instantes.
export const flowPath = (move: (t: number) => Vec, from: number, to: number, count = 120) =>
  Array.from({ length: count + 1 }, (_, i) => {
    const [x, y] = move(from + ((to - from) * i) / count)
    return { x, y }
  })

export const area = (points: { x: number; y: number }[]) =>
  Math.abs(points.reduce((sum, p, i) => { const q = points[(i + 1) % points.length]; return sum + p.x * q.y - q.x * p.y }, 0)) / 2

// x′ = x², x(t0) = x0: x0 / (1 − x0·(t − t0)), y el intervalo en el que vive.
export const square = (t: number, t0: number, x0: number) => x0 / (1 - x0 * (t - t0))
export const squareInterval = (t0: number, x0: number): [number, number] => (x0 === 0 ? [-Infinity, Infinity] : x0 > 0 ? [-Infinity, t0 + 1 / x0] : [t0 + 1 / x0, Infinity])

// Soluciones que acaban saliendo de cualquier compacto, cada una por un lado. `end`: hasta dónde viven.
export type Escape = { id: string; text: string; tex: string; solution: (t: number) => number; end: number }
export const ESCAPES: Escape[] = [
  { id: "borde", text: "Choca con el borde", tex: "x'=-t/x", solution: (t) => Math.sqrt(Math.max(0, 4 - t * t)), end: 2 },
  { id: "infinito", text: "Se va a infinito", tex: "x'=x^2", solution: (t) => square(t, 0, 0.5), end: 2 },
  { id: "siempre", text: "Vive siempre", tex: "x'=-x/2", solution: (t) => 2 * Math.exp(-t / 2), end: Infinity },
]
// El compacto [0, a] × [b, c] que crece con `size` entre 0 y 1, sin tocar nunca el borde x = 0.
export const compact = (size: number) => ({ t: 3.95 * size, low: 0.6 * (1 - size), high: 1.2 + 4.5 * size })
export function exitOf({ solution, end }: Escape, size: number): { t: number; x: number; side: "derecha" | "arriba" | "abajo" } {
  const box = compact(size)
  const inside = (t: number) => t < end && solution(t) >= box.low && solution(t) <= box.high
  if (box.t < end && inside(box.t)) return { t: box.t, x: solution(box.t), side: "derecha" }
  let [a, b] = [0, Math.min(box.t, end)]
  for (let i = 0; i < 60; i++) {
    const middle = (a + b) / 2
    if (inside(middle)) a = middle
    else b = middle
  }
  const up = solution(a) > (box.low + box.high) / 2
  return { t: a, x: up ? box.high : box.low, side: up ? "arriba" : "abajo" }
}

// Prolongar: x′ = x(3 − x)/2 tiene una sola forma de seguir; x′ = x^{2/3} desde 0, una por cada instante C de despegue.
export const logistic = (t: number) => 3 / (1 + 9 * Math.exp(-1.5 * t))
export const takeOff = (t: number, c: number) => (t > c ? (t - c) ** 3 / 27 : 0)

// Desigualdad fundamental con λ = 1 y soluciones exactas: |φ₁(0) − φ₂(0)|·eᵗ + δ·(eᵗ − 1).
export const separationBound = (start: number, delta: number, t: number) => Math.abs(start) * Math.exp(t) + delta * (Math.exp(t) - 1)

// Tipo de campo lineal según la traza y el determinante, con los nombres de los apuntes, y una matriz que lo tiene.
export function planarType(trace: number, det: number) {
  const { kind, behaviour } = classifyLinear({ trace, det, disc: trace * trace - 4 * det, scalar: false }, 1e-9)
  const names: Partial<Record<typeof kind, string>> = { node: "Nodo", saddle: "Silla", improper: "Nodo de transición", focus: "Foco", center: "Centro", line: "Recta de puntos singulares", nilpotent: "Rectas paralelas" }
  return { kind, name: `${names[kind]}${behaviour === "attractor" ? " atractor" : behaviour === "repeller" ? " repulsor" : ""}` }
}
export const matrixWith = (trace: number, det: number) => [[trace / 2, (trace * trace) / 4 - det], [1, trace / 2]]
export function snapToBorder(trace: number, det: number): Vec {
  const t = Math.abs(trace) < 0.2 ? 0 : trace
  const parabola = (t * t) / 4
  return [t, Math.abs(det) < 0.13 ? 0 : Math.abs(det - parabola) < 0.13 ? parabola : det]
}

// Raíces del polinomio característico de x″ + αx′ + ω²x = 0.
export function springRoots(alpha: number, omega: number): { re: number; im: number }[] {
  const disc = alpha * alpha - 4 * omega * omega
  const root = Math.sqrt(Math.abs(disc)) / 2
  return disc >= 0 ? [{ re: -alpha / 2 + root, im: 0 }, { re: -alpha / 2 - root, im: 0 }] : [{ re: -alpha / 2, im: root }, { re: -alpha / 2, im: -root }]
}
export const spring = (alpha: number, omega: number) => {
  const move = linearFlow([[0, 1], [-omega * omega, -alpha]])
  return (t: number) => move(1, 0, t)[0]
}

// x″ + ω²x = F₀·cos αt desde el reposo, y su envolvente.
export const forced = (alpha: number, omega: number, force: number) => (t: number) =>
  Math.abs(alpha - omega) < 1e-9 ? (force * t * Math.sin(omega * t)) / (2 * omega) : (force / (omega * omega - alpha * alpha)) * (Math.cos(alpha * t) - Math.cos(omega * t))
export const envelope = (alpha: number, omega: number, force: number) => (t: number) =>
  Math.abs(alpha - omega) < 1e-9 ? (force * t) / (2 * omega) : Math.abs((2 * force * Math.sin(((omega - alpha) * t) / 2)) / (omega * omega - alpha * alpha))

// u″ + q(t)u = 0 en [0, end] y sus ceros.
export function oscillation(q: (t: number) => number, u0: number, v0: number, end: number, count = 600) {
  const h = end / count
  const points = [{ x: 0, y: u0 }]
  const zeros: number[] = u0 === 0 ? [0] : []
  let [u, v] = [u0, v0]
  for (let i = 0; i < count; i++) {
    const t = i * h
    const slope = (s: number, a: number, b: number): Vec => [b, -q(s) * a]
    const [a1, b1] = slope(t, u, v)
    const [a2, b2] = slope(t + h / 2, u + (h / 2) * a1, v + (h / 2) * b1)
    const [a3, b3] = slope(t + h / 2, u + (h / 2) * a2, v + (h / 2) * b2)
    const [a4, b4] = slope(t + h, u + h * a3, v + h * b3)
    const next = u + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4)
    if (u !== 0 && u * next <= 0) zeros.push(t + (h * u) / (u - next))
    v += (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4)
    u = next
    points.push({ x: t + h, y: u })
  }
  return { points, zeros }
}

// Conjugaciones h∘ψ_A = ψ_B∘h. La primera es un cambio de base; la segunda convierte un nodo en un foco y no es derivable
// en el origen.
export const SADDLE: Vec[] = [[1, 0], [0, -1]]
const P: Vec[] = [[1, 0.45], [-0.3, 0.9]]
const det = P[0][0] * P[1][1] - P[0][1] * P[1][0]
export type Conjugation = { id: string; text: string; from: (p: Vec, t: number) => Vec; to: (p: Vec, t: number) => Vec; h: (p: Vec) => Vec }
const linearChange = ([x, y]: Vec): Vec => [P[0][0] * x + P[0][1] * y, P[1][0] * x + P[1][1] * y]
const undo = ([x, y]: Vec): Vec => [(P[1][1] * x - P[0][1] * y) / det, (-P[1][0] * x + P[0][0] * y) / det]
const saddleFlow = ([x, y]: Vec, t: number): Vec => [x * Math.exp(t), y * Math.exp(-t)]
const twist = ([x, y]: Vec, angle: number): Vec => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)]
const FOCUS_SPEED = 2.5
export const CONJUGATIONS: Conjugation[] = [
  { id: "lineal", text: "Cambio de base", from: saddleFlow, to: (p, t) => linearChange(saddleFlow(undo(p), t)), h: linearChange },
  {
    id: "continua",
    text: "Nodo y foco",
    from: ([x, y], t) => [x * Math.exp(-t), y * Math.exp(-t)],
    to: ([x, y], t) => twist([x * Math.exp(-t), y * Math.exp(-t)], FOCUS_SPEED * t),
    h: ([x, y]) => (x === 0 && y === 0 ? [0, 0] : twist([x, y], -FOCUS_SPEED * Math.log(Math.hypot(x, y)))),
  },
]

// Enderezar cerca de p: el punto (s, c) está sobre la órbita que cruza a distancia c de p, s después. Con `u` de 0 a 1 va
// de la órbita real a la recta en la dirección de f(p).
export function straighten(field: Field, p: Vec, s: number, c: number, u: number): Vec {
  const [a, b] = field(p[0], p[1])
  const speed = Math.hypot(a, b)
  const [ex, ey] = [a / speed, b / speed]
  const [x, y] = flow(field, [p[0] - c * ey, p[1] + c * ex], s)
  const target: Vec = [p[0] + s * speed * ex - c * ey, p[1] + s * speed * ey + c * ex]
  return [x + (target[0] - x) * u, y + (target[1] - y) * u]
}

// Vale mientras el corte transversal por p no toque de lado ninguna órbita: ahí el entorno se pliega.
export function straightens(field: Field, p: Vec, half: number): boolean {
  const [a, b] = field(p[0], p[1])
  const speed = Math.hypot(a, b)
  if (speed < 1e-6) return false
  return Array.from({ length: 41 }, (_, i) => half * (i / 20 - 1)).every((c) => {
    const [u, v] = field(p[0] - (c * b) / speed, p[1] + (c * a) / speed)
    return u * a + v * b > 0
  })
}

// Fórmula de Lagrange en x′ = Ax + b con A el giro ((0, 1), (−1, 0)) y b = (0, 1): x = Φ(t)·u(t), con u(t) = x₀ + ∫Φ⁻¹b.
export const rotation = ([x, y]: Vec, t: number): Vec => [x * Math.cos(t) + y * Math.sin(t), -x * Math.sin(t) + y * Math.cos(t)]
export const lagrangeConstant = ([x, y]: Vec, t: number): Vec => [x + Math.cos(t) - 1, y + Math.sin(t)]
