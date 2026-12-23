// Cálculos de las animaciones de Análisis I (#673).

export type Vec = [number, number]
export type Field = (x: number, y: number) => number

// --- Diferenciable: parecerse a un plano ---

export type ZoomId = "lisa" | "pliegue" | "pico"
// Las tres pasan por el origen a altura 0. `slope` es la pendiente del plano con el que se comparan: en la lisa, el
// tangente; en las otras no lo hay, y se usa el que deja el error repartido por igual.
export const ZOOMED: Record<ZoomId, { text: string; f: Field; slope: Vec }> = {
  lisa: {
    text: "Lisa",
    f: (x, y) => 0.6 * (Math.sin(1.7 * x + 0.35) * Math.cos(1.5 * y - 0.3) - Math.sin(0.35) * Math.cos(0.3)),
    slope: [0.6 * 1.7 * Math.cos(0.35) * Math.cos(0.3), 0.6 * 1.5 * Math.sin(0.35) * Math.sin(0.3)],
  },
  pliegue: { text: "Con un pliegue", f: (x, y) => -0.85 * Math.abs(x) + 0.3 * x * x - 0.25 * y * y, slope: [0, 0] },
  pico: { text: "Con un pico", f: (x, y) => -0.95 * Math.hypot(x, y) + 0.35 * (x * x + y * y), slope: [0, 0] },
}
// La superficie vista con una lupa de `zoom` aumentos: se estira igual a lo ancho y a lo alto.
export const magnified = (f: Field, zoom: number): Field => (x, y) => f(x / zoom, y / zoom) * zoom

// El mayor error de cambiar f por el plano a distancia `r`, dividido entre esa distancia: |φ| en la definición.
export function errorOverDistance(f: Field, [a, b]: Vec, r: number, turns = 180) {
  let worst = 0
  for (let i = 0; i < turns; i++) {
    const [x, y] = [r * Math.cos((2 * Math.PI * i) / turns), r * Math.sin((2 * Math.PI * i) / turns)]
    worst = Math.max(worst, Math.abs(f(x, y) - a * x - b * y) / r)
  }
  return worst
}

export type CutId = "lisa" | "enganosa" | "cruz"
export const CUTS: Record<CutId, { text: string; f: Field; plane: Vec }> = {
  lisa: { text: "Diferenciable", f: (x, y) => 0.55 * x + 0.35 * y - 0.45 * x * x + 0.3 * x * y - 0.3 * y * y, plane: [0.55, 0.35] },
  enganosa: { text: "La que engaña", f: (x, y) => (x === 0 && y === 0 ? 0 : (2 * x * x * y) / (x * x + y * y)), plane: [0, 0] },
  cruz: { text: "La de los apuntes", f: (x, y) => (Math.abs(x) < 1e-9 || Math.abs(y) < 1e-9 ? 1 : 0), plane: [0, 0] },
}
export const heading = (degrees: number): Vec => {
  const clean = (value: number) => (Math.abs(value) < 1e-12 ? 0 : value)
  return [clean(Math.cos((degrees * Math.PI) / 180)), clean(Math.sin((degrees * Math.PI) / 180))]
}
// «La que engaña» tiene derivada en todas las direcciones, pero no salen de ningún plano.
// Derivada en el origen según la dirección; null si no existe.
export function directional(id: CutId, degrees: number): number | null {
  const { f } = CUTS[id]
  const [u, v] = heading(degrees)
  if (id === "cruz") return f(u, v) === 1 ? 0 : null
  const slope = (t: number) => (f(t * u, t * v) - f(0, 0)) / t
  return (slope(1e-6) + slope(-1e-6)) / 2
}

export const HILL: { f: Field; gradient: (x: number, y: number) => Vec } = {
  f: (x, y) => 3 - x * x / 4 - y * y,
  gradient: (x, y) => [-x / 2, -2 * y],
}

// --- Extremos: la hessiana ---

export type Hessian = { a: number; b: number; c: number }
export type ShapeId = "cuenco" | "cumbre" | "silla" | "canal" | "lomo" | "llano"

// Valores propios de (a b; b c), el mayor primero, y el ángulo en grados de la dirección del mayor.
export function eigen({ a, b, c }: Hessian) {
  const [middle, spread] = [(a + c) / 2, Math.hypot((a - c) / 2, b)]
  const angle = spread < 1e-12 ? 0 : (Math.atan2(2 * b, a - c) * 90) / Math.PI
  return { high: middle + spread, low: middle - spread, angle: (angle + 180) % 180 }
}
export function shapeOf(form: Hessian): ShapeId {
  const { high, low } = eigen(form)
  const [up, down] = [high > 1e-9, low < -1e-9]
  if (up && down) return "silla"
  if (up) return low > 1e-9 ? "cuenco" : "canal"
  if (down) return high < -1e-9 ? "cumbre" : "lomo"
  return "llano"
}
export const quadratic = ({ a, b, c }: Hessian, x: number, y: number) => a * x * x + 2 * b * x * y + c * y * y
export const curvature = (form: Hessian, degrees: number) => quadratic(form, ...heading(degrees))

// Curva ½·Q = altura, en trozos: elipse o las dos ramas de una hipérbola, con los ejes de la forma.
export function quadraticLevel(form: Hessian, height: number, reach = 3): { x: number; y: number }[][] {
  const { high, low, angle } = eigen(form)
  const [cos, sin] = heading(angle)
  const place = (p: number, q: number) => ({ x: p * cos - q * sin, y: p * sin + q * cos })
  const [p2, q2] = [(2 * height) / high, (2 * height) / low]
  if (p2 > 0 && q2 > 0) return [Array.from({ length: 73 }, (_, i) => place(Math.sqrt(p2) * Math.cos((i * Math.PI) / 36), Math.sqrt(q2) * Math.sin((i * Math.PI) / 36)))]
  if (p2 <= 0 && q2 <= 0) return []
  const [main, other] = [Math.sqrt(Math.max(p2, q2)), Math.sqrt(-Math.min(p2, q2))]
  const end = Math.asinh(reach / Math.min(main, other)) + 1
  return [1, -1].map((side) =>
    Array.from({ length: 61 }, (_, i) => {
      const s = -end + (2 * end * i) / 60
      const [near, far] = [side * main * Math.cosh(s), other * Math.sinh(s)]
      return p2 > 0 ? place(near, far) : place(far, near)
    }),
  )
}

export type ValleyId = "puerto" | "sinpuerto" | "escape"
type Valley = { f: Field; gradient: (x: number, y: number) => Vec; minima: Vec[]; saddles: Vec[] }
export const VALLEYS: Record<ValleyId, Valley> = {
  puerto: { f: (x, y) => (x * x - 1) ** 2 + 2 * y * y, gradient: (x, y) => [4 * x * (x * x - 1), 4 * y], minima: [[-1, 0], [1, 0]], saddles: [[0, 0]] },
  // Las dos de los apuntes.
  sinpuerto: {
    f: (x, y) => (x * x - 1) ** 2 + (Math.exp(y) - x * x) ** 2,
    gradient: (x, y) => [4 * x * (2 * x * x - 1 - Math.exp(y)), 2 * (Math.exp(y) - x * x) * Math.exp(y)],
    minima: [[-1, 0], [1, 0]],
    saddles: [],
  },
  escape: {
    f: (x, y) => x ** 3 - 3 * x * Math.exp(y) + Math.exp(3 * y),
    gradient: (x, y) => [3 * (x * x - Math.exp(y)), 3 * Math.exp(y) * (Math.exp(2 * y) - x)],
    minima: [[1, 0]],
    saddles: [],
  },
}
// Una canica cuesta abajo: sigue −∇f, frenando solo cerca del fondo. Devuelve su posición en `frames` + 1 instantes.
export function roll({ gradient }: Valley, start: Vec, frames = 90, time = 9): Vec[] {
  const pull = ([x, y]: Vec): Vec => {
    const [gx, gy] = gradient(x, y)
    const speed = 0.12 + Math.hypot(gx, gy)
    return [-gx / speed, -gy / speed]
  }
  const path: Vec[] = [start]
  const [inner, h] = [12, time / frames / 12]
  let at = start
  for (let i = 0; i < frames; i++) {
    for (let j = 0; j < inner && Math.hypot(...at) < 8; j++) {
      const half = pull([at[0] + (h / 2) * pull(at)[0], at[1] + (h / 2) * pull(at)[1]])
      at = [at[0] + h * half[0], at[1] + h * half[1]]
    }
    path.push(at)
  }
  return path
}
// A qué fondo llega: su posición en la lista de mínimos, o −1 si se escapa.
export const landing = (valley: Valley, path: Vec[]) => valley.minima.findIndex(([x, y]) => Math.hypot(path[path.length - 1][0] - x, path[path.length - 1][1] - y) < 0.25)

// --- Función implícita e inversa ---

// Cuántas alturas y de (b − h, b + h) dan un punto (x, y) de la circunferencia unidad.
export function heightsAt(x: number, b: number, h: number) {
  if (Math.abs(x) > 1) return 0
  const y = Math.sqrt(1 - x * x)
  return (y === 0 ? [0] : [y, -y]).filter((value) => Math.abs(value - b) < h).length
}
// El intervalo centrado en a más ancho en el que cada x tiene una sola altura en (b − h, b + h). Es 0 si no hay
// ninguno: en (±1, 0) siempre, y en los demás puntos solo mientras la ventana sea tan alta que vea las dos ramas.
export function widestX([a, b]: Vec, h: number, step = 0.001) {
  if (heightsAt(a, b, h) !== 1) return 0
  let wide = 0
  while (wide < 1 && heightsAt(a + wide + step, b, h) === 1 && heightsAt(a - wide - step, b, h) === 1) wide += step
  return wide
}

export type CrossId = "circulo" | "quinto"
export const CROSSINGS: Record<CrossId, { F: Field; Fy: Field; Fx: Field; x: Vec; y: Vec }> = {
  circulo: { F: (x, y) => x * x + y * y - 1, Fx: (x) => 2 * x, Fy: (_, y) => 2 * y, x: [0.1, 1.2], y: [0.4, 1.3] },
  quinto: { F: (x, y) => y ** 5 + y - x, Fx: () => -1, Fy: (_, y) => 5 * y ** 4 + 1, x: [-2.4, 2.4], y: [-1.2, 1.2] },
}
// La y de la franja con F(x, y) = 0, o null si F no cambia de signo entre los dos bordes.
export function solveY(id: CrossId, x: number): number | null {
  const { F, y } = CROSSINGS[id]
  let [low, high] = y
  if (F(x, low) > 0 || F(x, high) < 0) return null
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2
    if (F(x, middle) < 0) low = middle
    else high = middle
  }
  return (low + high) / 2
}

export type MapId = "pliegue" | "vuelta"
export type PlaneMap = { F: (x: number, y: number) => Vec; det: Field; twin: (x: number, y: number) => Vec; safe: Field; x: Vec; y: Vec }
export const MAPS: Record<MapId, PlaneMap> = {
  // Se dobla por la recta y = 0: cada punto cae encima del que tiene al otro lado.
  pliegue: { F: (x, y) => [x + y / 2, y * y], det: (_, y) => 2 * y, twin: (x, y) => [x + y, -y], safe: (_, y) => Math.abs(y), x: [-1.2, 1.2], y: [-1.2, 1.2] },
  // El jacobiano nunca se anula, pero al dar una vuelta entera se repite.
  vuelta: {
    F: (x, y) => [Math.exp(x) * Math.cos(y), Math.exp(x) * Math.sin(y)],
    det: (x) => Math.exp(2 * x),
    twin: (x, y) => [x, y > 0 ? y - 2 * Math.PI : y + 2 * Math.PI],
    safe: () => Math.PI,
    x: [-1, 1.1],
    y: [-4, 4],
  },
}
// Contorno del cuadrado de lado `side` centrado en p, con puntos en los lados para que se pueda curvar.
export const cell = ([x, y]: Vec, side: number, parts = 8): Vec[] =>
  [[-1, -1, 1, 0], [1, -1, 0, 1], [1, 1, -1, 0], [-1, 1, 0, -1]].flatMap(([cx, cy, dx, dy]) => Array.from({ length: parts }, (_, i): Vec => [x + side * (cx / 2 + (dx * i) / parts), y + side * (cy / 2 + (dy * i) / parts)]))
export const area = (points: Vec[]) => points.reduce((sum, [x, y], i) => { const [p, q] = points[(i + 1) % points.length]; return sum + (x * q - p * y) / 2 }, 0)
