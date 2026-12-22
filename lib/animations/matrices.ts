// Cálculos de las animaciones de Análisis Numérico Matricial (#669). La notación es la de los apuntes: A = VΣU*.

import { svd } from "../tools/numeric/orthogonal.ts"
import { seededRandom } from "../random.ts"

export type Vec = [number, number]
export type Mat = [Vec, Vec]
export type System = { a: Mat; b: Vec }

export const apply = ([[a, b], [c, d]]: Mat, [x, y]: Vec): Vec => [a * x + b * y, c * x + d * y]
export const multiply = (p: Mat, q: Mat): Mat => {
  const [first, second] = [apply(p, [q[0][0], q[1][0]]), apply(p, [q[0][1], q[1][1]])]
  return [[first[0], second[0]], [first[1], second[1]]]
}
export const turn = (angle: number): Mat => [[Math.cos(angle), -Math.sin(angle)], [Math.sin(angle), Math.cos(angle)]]
export const length = ([x, y]: Vec) => Math.hypot(x, y)
export const determinant = ([[a, b], [c, d]]: Mat) => a * d - b * c

// A = giro(last)·diag(σ₁, σ₂)·giro(first). Con determinante negativo σ₂ sale negativo: ahí está la simetría.
export function turnStretchTurn([[a, b], [c, d]]: Mat) {
  const [e, f, g, h] = [(a + d) / 2, (a - d) / 2, (c + b) / 2, (c - b) / 2]
  const [q, r] = [Math.hypot(e, h), Math.hypot(f, g)]
  const [one, two] = [Math.atan2(g, f), Math.atan2(h, e)]
  return { sigma: [q + r, q - r] as Vec, first: (two - one) / 2, last: (two + one) / 2 }
}

// La matriz a medias: `t` va de 0 (nada) a 3 (A entera), con un movimiento por unidad.
export function partialMatrix(a: Mat, t: number): Mat {
  const { sigma, first, last } = turnStretchTurn(a)
  const part = (from: number) => Math.min(Math.max(t - from, 0), 1)
  const stretch: Mat = [[1 + (sigma[0] - 1) * part(1), 0], [0, 1 + (sigma[1] - 1) * part(1)]]
  return multiply(turn(last * part(2)), multiply(stretch, turn(first * part(0))))
}

export const angleBetween = (p: Vec, q: Vec) => (Math.acos(Math.min(Math.max((p[0] * q[0] + p[1] * q[1]) / (length(p) * length(q)), -1), 1)) * 180) / Math.PI

// Imágenes de SIZE × SIZE, de 0 (negro) a 1 (blanco).
export const SIZE = 64
export type PictureId = "gato" | "tablero" | "ruido"

// Es simétrica: se dibuja solo la mitad derecha.
function cat(left: number, y: number): number {
  const x = 0.5 + Math.abs(left - 0.5)
  const soft = (distance: number) => Math.min(Math.max(0.5 - distance * 45, 0), 1)
  const disc = (cx: number, cy: number, rx: number, ry: number) => soft((Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry))
  const triangle = (points: Vec[]) =>
    soft(Math.max(...points.map(([px, py], i) => {
      const [qx, qy] = points[(i + 1) % 3]
      return ((x - px) * (qy - py) - (y - py) * (qx - px)) / Math.hypot(qx - px, qy - py)
    })))
  const whisker = (slope: number) => (x > 0.62 && x < 0.95 ? soft(Math.abs(y - 0.7 - slope * (x - 0.62)) - 0.004) : 0)
  // De atrás adelante: cada pieza, su gris y cuánto tapa en este punto.
  const pieces: [number, number][] = [
    [0.3, Math.max(triangle([[0.86, 0.5], [0.58, 0.3], [0.84, 0.1]]), disc(0.5, 0.56, 0.36, 0.33))],
    [0.6, triangle([[0.8, 0.4], [0.66, 0.29], [0.79, 0.19]])],
    [0.42, disc(0.5, 0.72, 0.19, 0.13)],
    [0.97, disc(0.64, 0.5, 0.085, 0.075)],
    [0.04, disc(0.64, 0.5, 0.03, 0.065)],
    [0.92, disc(0.5, 0.655, 0.045, 0.03)],
    [0.98, Math.max(whisker(-0.16), whisker(0.02), whisker(0.2))],
  ]
  return pieces.reduce((below, [gray, cover]) => below + (gray - below) * cover, 0.95 - 0.3 * y)
}

// El gato lleva un grano leve, como una foto: así ningún valor singular es 0 y la SVD acaba en pocas vueltas.
export function picture(id: PictureId): number[][] {
  const random = seededRandom(669)
  const shade = {
    gato: (i: number, j: number) => Math.min(Math.max(cat((j + 0.5) / SIZE, (i + 0.5) / SIZE) + (random() - 0.5) * 0.02, 0), 1),
    tablero: (i: number, j: number) => ((i >> 3) + (j >> 3)) % 2 ? 0.2 : 0.9,
    ruido: () => random(),
  }[id]
  return Array.from({ length: SIZE }, (_, i) => Array.from({ length: SIZE }, (_, j) => shade(i, j)))
}

const layers = new Map<PictureId, ReturnType<typeof svd>>()
export function pictureLayers(id: PictureId) {
  let found = layers.get(id)
  if (!found) layers.set(id, (found = svd(picture(id))))
  return found
}
// Los números que hay que guardar con k capas: k vectores v, k vectores u y k valores singulares.
export const stored = (k: number) => k * (2 * SIZE + 1)

export function solve({ a, b }: System): Vec {
  const d = determinant(a)
  return [(b[0] * a[1][1] - b[1] * a[0][1]) / d, (a[0][0] * b[1] - a[1][0] * b[0]) / d]
}
export const residual = ({ a, b }: System, x: Vec) => {
  const [p, q] = apply(a, x)
  return Math.max(Math.abs(b[0] - p), Math.abs(b[1] - q))
}
export const distance = (p: Vec, q: Vec) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]))

// El sistema mal condicionado de los apuntes y otro con la misma solución, (1, 1), y las rectas perpendiculares.
export const NEARLY_PARALLEL: System = { a: [[1, -2], [-0.99, 1.99]], b: [-1, 1] }
export const WELL_CROSSED: System = { a: [[1, -2], [2, 1]], b: [-1, 3] }

// Los puntos con residuo como mucho `size` forman un paralelogramo: la imagen por A⁻¹ de un cuadrado alrededor de b.
export const residualRegion = ({ a, b }: System, size: number): Vec[] =>
  ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as Vec[]).map(([p, q]) => solve({ a, b: [b[0] + p * size, b[1] + q * size] }))

// Dos rectas de vectores normales unitarios que se cortan con ángulo θ (en grados). Si cada una puede moverse ε, la
// solución está en un rombo de semidiagonales ε/sen(θ/2) y ε/cos(θ/2), y su cociente es κ₂.
export function crossing(degrees: number, epsilon: number) {
  const half = (degrees * Math.PI) / 360
  return { half, kappa: 1 / Math.tan(half), long: epsilon / Math.sin(half), short: epsilon / Math.cos(half) }
}

export type Line = { slope: number; intercept: number }
export function bestLine(points: Vec[]): Line {
  const total = (f: (p: Vec) => number) => points.reduce((sum, p) => sum + f(p), 0)
  const [n, sx, sy, sxx, sxy] = [points.length, total((p) => p[0]), total((p) => p[1]), total((p) => p[0] ** 2), total((p) => p[0] * p[1])]
  const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx)
  return { slope, intercept: (sy - slope * sx) / n }
}
export const errorsOf = (points: Vec[], { slope, intercept }: Line) => points.map(([x, y]) => y - (slope * x + intercept))
export const squares = (values: number[]) => values.reduce((sum, value) => sum + value * value, 0)

// El ejemplo de los apuntes: los puntos (0,0), (1,2) y (2,1). Columnas de A y vector b de ℝ³.
export type Vec3 = [number, number, number]
export const COLUMNS: [Vec3, Vec3] = [[0, 1, 2], [1, 1, 1]]
export const DATA: Vec3 = [0, 2, 1]
export const dot3 = (p: Vec3, q: Vec3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]
export const reach = ({ slope, intercept }: Line) => COLUMNS[0].map((value, i) => slope * value + intercept * COLUMNS[1][i]) as Vec3

// Coordenadas con el plano de las columnas como suelo: dos dentro de él y la altura, en una base ortonormal.
const [R2, R3, R6] = [Math.SQRT2, Math.sqrt(3), Math.sqrt(6)]
export const onFloor = (v: Vec3): Vec3 => [dot3(v, [1 / R3, 1 / R3, 1 / R3]), dot3(v, [-1 / R2, 0, 1 / R2]), dot3(v, [-1 / R6, 2 / R6, -1 / R6])]
// Vista desde un lado (`yaw`) y algo por encima (`pitch`), sin perspectiva.
export function view([p, q, h]: Vec3, yaw: number, pitch: number): Vec {
  const [x, depth] = [p * Math.cos(yaw) - q * Math.sin(yaw), p * Math.sin(yaw) + q * Math.cos(yaw)]
  return [x, depth * Math.sin(pitch) + h * Math.cos(pitch)]
}

// Las ecuaciones 1 y 2 dan x₁ y x₂. Jacobi usa para las dos el punto anterior; Gauss-Seidel, lo recién calculado.
export function iteration({ a, b }: System, method: "jacobi" | "gauss-seidel", start: Vec, steps: number): { x: Vec; corner: Vec }[] {
  const path = [{ x: start, corner: start }]
  for (let k = 0; k < steps; k++) {
    const [x, y] = path[k].x
    const nx = (b[0] - a[0][1] * y) / a[0][0]
    const ny = (b[1] - a[1][0] * (method === "jacobi" ? x : nx)) / a[1][1]
    path.push({ x: [nx, ny], corner: [nx, y] })
  }
  return path
}
export const jacobiRadius = ({ a: [[a, b], [c, d]] }: System) => Math.sqrt(Math.abs((b * c) / (a * d)))

// Matrices de iteración con radio espectral ρ: una que gira y otra que primero se aleja.
export const spinning = (rho: number): Mat => multiply([[rho, 0], [0, rho]], turn(0.7))
export const shearing = (rho: number): Mat => [[rho, 1.6 * rho], [0, rho]]
export const errorsAlong = (b: Mat, start: Vec, steps: number) => {
  const list = [start]
  for (let k = 0; k < steps; k++) list.push(apply(b, list[k]))
  return list
}
// Pasos que cuesta, a la larga, una cifra decimal más.
export const stepsPerDigit = (rho: number) => (rho < 1 ? Math.LN10 / -Math.log(rho) : Infinity)

// Matriz con λ₁ = 2 en la dirección `axis` y λ₂ en su perpendicular.
export const DOMINANT = 2
export const withAxes = (axis: number, second: number) => multiply(turn(axis), multiply([[DOMINANT, 0], [0, second]], turn(-axis)))
export function powerSteps(a: Mat, start: Vec, steps: number): { x: Vec; image: Vec; estimate: number }[] {
  let x: Vec = [start[0] / length(start), start[1] / length(start)]
  return Array.from({ length: steps + 1 }, () => {
    const image = apply(a, x)
    const row = { x, image, estimate: x[0] * image[0] + x[1] * image[1] }
    const size = length(image)
    if (size > 0) x = [image[0] / size, image[1] / size]
    return row
  })
}
