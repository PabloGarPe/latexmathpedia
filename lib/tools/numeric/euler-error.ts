// Error del método de Euler: error global y local, su estimador h/2·(f(t+h, y+hf) − f(t, y)) y el
// algoritmo de paso variable que se apoya en él (RNEDO, Tema 3).

type F = (t: number, y: number) => number

export type EulerProblem = { f: F; t0: number; y0: number; end: number }

// La solución con la que se compara: RK4 con `substeps` subpasos dentro de cada tramo de la partición.
export function referenceNodes({ f, t0, y0, end }: EulerProblem, n: number, substeps = Math.max(8, Math.ceil(4000 / n))) {
  const h = (end - t0) / n
  const values = [y0]
  let y = y0
  for (let i = 0; i < n; i++) {
    const small = h / substeps
    for (let j = 0; j < substeps; j++) {
      const t = t0 + i * h + j * small
      const k1 = f(t, y)
      const k2 = f(t + small / 2, y + (small / 2) * k1)
      const k3 = f(t + small / 2, y + (small / 2) * k2)
      const k4 = f(t + small, y + small * k3)
      y += (small / 6) * (k1 + 2 * k2 + 2 * k3 + k4)
    }
    values.push(y)
  }
  return values
}

// La solución de referencia en unos instantes crecientes a partir de t₀.
export function referenceAt({ f, t0, y0 }: EulerProblem, times: number[], substeps = 40) {
  let t = t0
  let y = y0
  return times.map((next) => {
    if (next > t) y = referenceNodes({ f, t0: t, y0: y, end: next }, 1, substeps)[1]
    t = next
    return y
  })
}

// El mayor error frente a la referencia en los puntos de una solución aproximada.
export function maxErrorAt(problem: EulerProblem, points: { x: number; y: number }[]) {
  const exact = referenceAt(problem, points.map((point) => point.x))
  return Math.max(...points.map((point, i) => Math.abs(point.y - exact[i])))
}

// Euler con n pasos iguales, sin calcular errores.
export function uniformEuler({ f, t0, y0, end }: EulerProblem, n: number) {
  const h = (end - t0) / n
  const points = [{ x: t0, y: y0 }]
  for (let i = 0; i < n; i++) points.push({ x: i === n - 1 ? end : t0 + (i + 1) * h, y: points[i].y + h * f(t0 + i * h, points[i].y) })
  return points
}

export const localEstimator = (f: F, t: number, y: number, h: number) => (h / 2) * (f(t + h, y + h * f(t, y)) - f(t, y))

export type EulerNode = {
  t: number
  y: number
  exact: number
  // y(tₙ) − yₙ
  error: number
  // El error local del paso que sale de tₙ y su estimador (en el último nodo no hay paso).
  local: number | null
  estimator: number | null
}

// Euler con n pasos iguales. `delta` es una perturbación que se suma en cada paso (redondeo).
export function eulerRun(problem: EulerProblem, n: number, delta = 0): EulerNode[] | null {
  const { f, t0, y0, end } = problem
  const h = (end - t0) / n
  const exact = referenceNodes(problem, n)
  const nodes: EulerNode[] = []
  let y = y0
  for (let i = 0; i <= n; i++) {
    const t = i === n ? end : t0 + i * h
    if (!Number.isFinite(y) || !Number.isFinite(exact[i])) return null
    const last = i === n
    nodes.push({
      t,
      y,
      exact: exact[i],
      error: exact[i] - y,
      local: last ? null : exact[i + 1] - exact[i] - h * f(t, exact[i]),
      estimator: last ? null : localEstimator(f, t, y, h),
    })
    if (!last) y += h * f(t, y) + delta
  }
  return nodes
}

export const maxError = (nodes: EulerNode[]) => Math.max(...nodes.map((node) => Math.abs(node.error)))
export const localSum = (nodes: EulerNode[]) => nodes.reduce((sum, node) => sum + Math.abs(node.local ?? 0), 0)

export type EulerRow = { n: number; h: number; max: number; ratio: number; order: number | null; localSum: number }

// El error máximo con n, 2n, 4n… pasos y el orden observado log₂(E(h)/E(h/2)).
export function orderTable(problem: EulerProblem, n: number, rows = 5, delta = 0): EulerRow[] {
  const table: EulerRow[] = []
  for (let k = 0; k < rows; k++) {
    const steps = n * 2 ** k
    const nodes = eulerRun(problem, steps, delta)
    if (!nodes) break
    const max = maxError(nodes)
    const h = (problem.end - problem.t0) / steps
    const previous = table.at(-1)?.max
    // Con errores a nivel de redondeo el cociente no dice nada.
    const order = previous != null && previous > 1e-12 && max > 1e-12 ? Math.log2(previous / max) : null
    table.push({ n: steps, h, max, ratio: max / h, order, localSum: localSum(nodes) })
  }
  return table
}

export type Attempt = {
  t: number
  h: number
  estimate: number
  accepted: boolean
  // Valor al final del intento.
  y: number
}

export type AdaptiveRun = {
  attempts: Attempt[]
  points: { x: number; y: number }[]
  accepted: number
  rejected: number
  evaluations: number
  // Si llegó al final del intervalo.
  finished: boolean
  problem: string | null
}

export type AdaptiveOptions = { tol: number; safety: number; maxSteps: number; maxRejections?: number }

// El paso inicial: √(TOL/|f(t₀, y₀)|), salvo que f sea casi nula.
export function initialStep({ f, t0, y0, end }: EulerProblem, tol: number) {
  const size = Math.abs(f(t0, y0))
  return Math.min(size > 1e-8 ? Math.sqrt(tol / size) : (end - t0) / 100, end - t0)
}

// Algoritmo de paso variable: se rechaza el paso si |ε̃| > TOL y se dobla (por el factor de seguridad)
// cuando |ε̃| < TOL/4.
export function adaptiveEuler(problem: EulerProblem, { tol, safety, maxSteps, maxRejections = 40 }: AdaptiveOptions): AdaptiveRun {
  const { f, t0, y0, end } = problem
  const run: AdaptiveRun = { attempts: [], points: [{ x: t0, y: y0 }], accepted: 0, rejected: 0, evaluations: 1, finished: false, problem: null }
  let t = t0
  let y = y0
  let slope = f(t0, y0)
  let h = initialStep(problem, tol)
  let failures = 0
  while (run.accepted < maxSteps) {
    h = Math.min(h, end - t)
    const next = y + h * slope
    const nextSlope = f(t + h, next)
    run.evaluations++
    const estimate = Math.abs((h / 2) * (nextSlope - slope))
    if (!Number.isFinite(next) || !Number.isFinite(estimate)) {
      run.problem = "La solución aproximada se sale de rango."
      return run
    }
    const accepted = estimate <= tol
    run.attempts.push({ t, h, estimate, accepted, y: next })
    if (!accepted) {
      run.rejected++
      if (++failures >= maxRejections) {
        run.problem = "Demasiados rechazos seguidos en el mismo instante."
        return run
      }
      h *= safety * Math.sqrt(tol / estimate)
      continue
    }
    failures = 0
    run.accepted++
    // El último paso cae justo en el final.
    t = end - t - h <= 1e-12 * Math.max(1, Math.abs(end)) ? end : t + h
    y = next
    slope = nextSlope
    run.points.push({ x: t, y })
    if (t >= end) {
      run.finished = true
      return run
    }
    h *= safety * (estimate < tol / 4 ? 2 : Math.sqrt(tol / estimate))
  }
  run.problem = "Se ha llegado al número máximo de pasos sin terminar el intervalo."
  return run
}
