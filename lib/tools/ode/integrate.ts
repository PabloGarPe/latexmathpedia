// Integración numérica que comparten las herramientas de EDOs: curvas de y′ = f(x, y) con RK4 (familia de
// soluciones del campo de direcciones, referencia de Picard) y órbitas de sistemas autónomos del plano.

export type Point = { x: number; y: number }
export type Window = { x: [number, number]; y: [number, number] }

// RK4 de x₀ a xEnd en `steps` pasos; se corta si la solución deja de ser finita o se aleja más de `bound`
// de la ventana.
// `maxJump`: la curva se corta si un paso sube o baja más que eso, o si la pendiente cambia de signo
// siendo grande (una asíntota o una tangente vertical, que y′ = f no puede atravesar).
export function rk4Curve(f: (x: number, y: number) => number, x0: number, y0: number, xEnd: number, steps: number, bound = Infinity, maxJump = Infinity): Point[] {
  const h = (xEnd - x0) / steps
  const points: Point[] = [{ x: x0, y: y0 }]
  let y = y0
  for (let i = 0; i < steps; i++) {
    const x = x0 + i * h
    const k1 = f(x, y)
    const k2 = f(x + h / 2, y + (h / 2) * k1)
    const k3 = f(x + h / 2, y + (h / 2) * k2)
    const k4 = f(x + h, y + h * k3)
    const next = y + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4)
    if (!Number.isFinite(next) || Math.abs(next) > bound) break
    if (Math.abs(next - y) > maxJump || (Math.sign(k1) !== Math.sign(k4) && Math.max(Math.abs(k1), Math.abs(k4)) * Math.abs(h) > maxJump / 2)) break
    y = next
    points.push({ x: x0 + (i + 1) * h, y })
  }
  return points
}

// Solución por (x₀, y₀) hacia los dos lados, de xFrom a xTo.
export function rk4Through(f: (x: number, y: number) => number, x0: number, y0: number, xFrom: number, xTo: number, steps: number, bound = Infinity, maxJump = Infinity): Point[] {
  const span = xTo - xFrom || 1
  const left = x0 > xFrom ? rk4Curve(f, x0, y0, xFrom, Math.max(1, Math.round((steps * (x0 - xFrom)) / span)), bound, maxJump) : [{ x: x0, y: y0 }]
  const right = x0 < xTo ? rk4Curve(f, x0, y0, xTo, Math.max(1, Math.round((steps * (xTo - x0)) / span)), bound, maxJump) : [{ x: x0, y: y0 }]
  return [...left.reverse(), ...right.slice(1)]
}

// Familia de soluciones que cruzan la vertical central de la ventana a alturas repartidas. Si en esa
// vertical la pendiente no está definida (M dx + N dy = 0 con N = 0 en x = 0, por ejemplo), las
// soluciones no la cruzan: se siembran a cada lado.
export function solutionFamily(f: (x: number, y: number) => number, window: Window, count = 11): Point[][] {
  const [xa, xb] = window.x
  const [ya, yb] = window.y
  const width = xb - xa
  const height = yb - ya
  const bound = Math.max(Math.abs(ya), Math.abs(yb)) + 2 * height
  const heights = (n: number) => Array.from({ length: n }, (_, i) => ya + ((i + 0.5) / n) * height)
  const middle = xa + width / 2
  const defined = heights(count).filter((y) => Number.isFinite(f(middle, y))).length
  const seeds = defined >= count - 1 ? heights(count).map((y) => ({ x: middle, y })) : [xa + 0.27 * width, xa + 0.73 * width].flatMap((x) => heights(Math.ceil(count / 2) + 1).map((y) => ({ x, y })))
  return seeds.map(({ x, y }) => rk4Through(f, x, y, xa, xb, 400, bound, 0.08 * height)).filter((curve) => curve.length > 1)
}

// Puntos de muestra repartidos por la ventana (desplazados para no caer en ceros «redondos»).
export function samplePoints(window: Window, n = 7): Point[] {
  const points: Point[] = []
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      points.push({ x: window.x[0] + ((i + 0.37) / n) * (window.x[1] - window.x[0]), y: window.y[0] + ((j + 0.61) / n) * (window.y[1] - window.y[0]) })
  return points
}

export type Agreement = { verdict: "yes" | "no" | "unknown"; checked: number }

// ¿f = g en los puntos de muestra donde las dos están definidas?
export function agreeOn(points: Point[], f: (x: number, y: number) => number, g: (x: number, y: number) => number): Agreement {
  let checked = 0
  for (const { x, y } of points) {
    const a = f(x, y)
    const b = g(x, y)
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue
    checked++
    if (Math.abs(a - b) > 1e-7 * (1 + Math.abs(a) + Math.abs(b))) return { verdict: "no", checked }
  }
  return { verdict: checked >= 5 ? "yes" : "unknown", checked }
}

// Órbita de x′ = F(x, y), y′ = G(x, y) por un punto, con RK4 y paso en t ajustado para avanzar `ds` en el
// plano. Se corta al salir de la ventana ampliada, al pararse (punto de equilibrio) o al cerrarse.
export function planarOrbit(field: (x: number, y: number) => [number, number], start: Point, window: Window): { points: Point[]; start: number; closed: boolean } {
  const size = Math.max(window.x[1] - window.x[0], window.y[1] - window.y[0])
  const ds = size / 250
  const margin = 0.25 * size
  const outside = (p: Point) => p.x < window.x[0] - margin || p.x > window.x[1] + margin || p.y < window.y[0] - margin || p.y > window.y[1] + margin
  const step = (p: Point, dt: number): Point => {
    const [a1, b1] = field(p.x, p.y)
    const [a2, b2] = field(p.x + (dt / 2) * a1, p.y + (dt / 2) * b1)
    const [a3, b3] = field(p.x + (dt / 2) * a2, p.y + (dt / 2) * b2)
    const [a4, b4] = field(p.x + dt * a3, p.y + dt * b3)
    return { x: p.x + (dt / 6) * (a1 + 2 * a2 + 2 * a3 + a4), y: p.y + (dt / 6) * (b1 + 2 * b2 + 2 * b3 + b4) }
  }
  let closed = false
  const walk = (direction: 1 | -1) => {
    const points: Point[] = []
    let p = start
    let travelled = 0
    for (let i = 0; i < 3000; i++) {
      const [u, v] = field(p.x, p.y)
      const speed = Math.hypot(u, v)
      if (!Number.isFinite(speed) || speed < 1e-7 * size) break
      const next = step(p, (direction * ds) / speed)
      if (!Number.isFinite(next.x) || !Number.isFinite(next.y)) break
      travelled += Math.hypot(next.x - p.x, next.y - p.y)
      p = next
      points.push(p)
      if (outside(p)) break
      // Da vueltas en el sitio: ha llegado a un punto de equilibrio atractor (o repulsor, hacia atrás).
      if (points.length > 40 && Math.hypot(p.x - points[points.length - 41].x, p.y - points[points.length - 41].y) < 2 * ds) break
      // Ha vuelto al punto de partida: órbita periódica.
      if (travelled > 20 * ds && Math.hypot(p.x - start.x, p.y - start.y) < 0.7 * ds) {
        points.push(start)
        closed = true
        break
      }
    }
    return points
  }
  const forward = walk(1)
  const backward = closed ? [] : walk(-1)
  return { points: [...backward.reverse(), start, ...forward], start: backward.length, closed }
}
