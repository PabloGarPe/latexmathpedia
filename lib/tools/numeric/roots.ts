// Métodos iterativos para resolver f(x) = 0 (bisección, falsa posición, Newton-Raphson y secante) o x = g(x) (punto fijo).
// Cada uno devuelve la tabla de iteraciones (para enseñarla) y por qué se paró: llegó a la tolerancia,
// se agotaron las iteraciones o el método no puede seguir (con el motivo en español).

export type RootMethod = "biseccion" | "falsa-posicion" | "newton" | "secante" | "punto-fijo" | "aitken" | "steffensen"

export type RootResult = {
  method: RootMethod
  columns: string[]
  // Una fila por iteración, con los números de las columnas (la primera es el nº de iteración y la última el error).
  rows: number[][]
  // Valores sucesivos de la aproximación (para dibujarlos).
  iterates: number[]
  root: number | null
  // |f(raíz)|, solo con raíz.
  residual: number | null
  converged: boolean
  // Por qué no hay resultado o no se llegó a la tolerancia.
  problem: string | null
}

type F = (x: number) => number
type FWithDerivative = (x: number) => { value: number; derivative: number }

export type RootOptions = { tolerance: number; maxIterations: number }

const fail = (method: RootMethod, columns: string[], rows: number[][], iterates: number[], problem: string): RootResult => ({
  method,
  columns,
  rows,
  iterates,
  root: null,
  residual: null,
  converged: false,
  problem,
})

function done(method: RootMethod, columns: string[], rows: number[][], iterates: number[], f: F, root: number, converged: boolean): RootResult {
  const residual = Math.abs(f(root))
  return {
    method,
    columns,
    rows,
    iterates,
    root,
    residual,
    converged,
    problem: converged ? null : "No se alcanzó la tolerancia en las iteraciones permitidas: sube el máximo o prueba otro método.",
  }
}

const BRACKET_COLUMNS = ["n", "a", "b", "c", "f(c)", "Error"]

function checkBracket(f: F, a: number, b: number): string | null {
  if (!(a < b)) return "El extremo izquierdo a tiene que ser menor que b."
  const fa = f(a)
  const fb = f(b)
  if (!Number.isFinite(fa) || !Number.isFinite(fb)) return "La función no está definida (o se sale de rango) en alguno de los extremos."
  if (fa * fb > 0) return "f(a) y f(b) tienen el mismo signo: no se puede asegurar que haya una raíz en [a, b] (teorema de Bolzano). Prueba otro intervalo."
  return null
}

// Bisección: en cada paso se parte el intervalo por la mitad y se queda el tramo donde cambia el signo.
// El error de la aproximación c_n es como mucho (b − a)/2 del intervalo de ese paso: (b₀ − a₀)/2ⁿ.
export function bisection(f: F, a: number, b: number, { tolerance, maxIterations }: RootOptions): RootResult {
  const problem = checkBracket(f, a, b)
  if (problem) return fail("biseccion", BRACKET_COLUMNS, [], [], problem)
  const rows: number[][] = []
  const iterates: number[] = []
  let fa = f(a)
  let left = a
  let right = b
  for (let n = 1; n <= maxIterations; n++) {
    const c = (left + right) / 2
    const fc = f(c)
    const error = (right - left) / 2
    rows.push([n, left, right, c, fc, error])
    iterates.push(c)
    if (fc === 0 || error < tolerance) return done("biseccion", BRACKET_COLUMNS, rows, iterates, f, c, true)
    if (fa * fc < 0) right = c
    else {
      left = c
      fa = fc
    }
  }
  return done("biseccion", BRACKET_COLUMNS, rows, iterates, f, iterates[iterates.length - 1], false)
}

// Falsa posición (regula falsi): como la bisección, pero el punto es el corte con el eje X de la
// cuerda que une (a, f(a)) y (b, f(b)). El error que se muestra es |c_n − c_(n−1)|.
export function falsePosition(f: F, a: number, b: number, { tolerance, maxIterations }: RootOptions): RootResult {
  const problem = checkBracket(f, a, b)
  if (problem) return fail("falsa-posicion", BRACKET_COLUMNS, [], [], problem)
  const rows: number[][] = []
  const iterates: number[] = []
  let left = a
  let right = b
  let fa = f(a)
  let fb = f(b)
  let previous = NaN
  for (let n = 1; n <= maxIterations; n++) {
    const c = (left * fb - right * fa) / (fb - fa)
    const fc = f(c)
    const error = Number.isNaN(previous) ? Infinity : Math.abs(c - previous)
    rows.push([n, left, right, c, fc, error])
    iterates.push(c)
    if (!Number.isFinite(c)) return fail("falsa-posicion", BRACKET_COLUMNS, rows, iterates, "La cuerda no corta el eje X en un número finito.")
    if (fc === 0 || error < tolerance) return done("falsa-posicion", BRACKET_COLUMNS, rows, iterates, f, c, true)
    if (fa * fc < 0) {
      right = c
      fb = fc
    } else {
      left = c
      fa = fc
    }
    previous = c
  }
  return done("falsa-posicion", BRACKET_COLUMNS, rows, iterates, f, iterates[iterates.length - 1], false)
}

const NEWTON_COLUMNS = ["n", "xₙ", "f(xₙ)", "f′(xₙ)", "xₙ₊₁", "Error"]

// Newton-Raphson: xₙ₊₁ = xₙ − f(xₙ)/f′(xₙ). La derivada es exacta (derivación automática).
export function newton(f: FWithDerivative, x0: number, { tolerance, maxIterations }: RootOptions): RootResult {
  const rows: number[][] = []
  const iterates: number[] = [x0]
  const value: F = (x) => f(x).value
  let x = x0
  for (let n = 1; n <= maxIterations; n++) {
    const { value: fx, derivative } = f(x)
    if (!Number.isFinite(fx)) return fail("newton", NEWTON_COLUMNS, rows, iterates, `La función no está definida en x${n - 1} = ${x}.`)
    if (derivative === 0 || !Number.isFinite(derivative)) {
      return fail("newton", NEWTON_COLUMNS, rows, iterates, `f′(x${n - 1}) = ${Number.isFinite(derivative) ? 0 : "no definida"}: la tangente es horizontal (o no existe) y Newton no puede continuar. Cambia el punto inicial.`)
    }
    const next = x - fx / derivative
    const error = Math.abs(next - x)
    rows.push([n, x, fx, derivative, next, error])
    iterates.push(next)
    if (!Number.isFinite(next)) return fail("newton", NEWTON_COLUMNS, rows, iterates, "El método se escapa a infinito: cambia el punto inicial.")
    x = next
    if (fx === 0 || error < tolerance) return done("newton", NEWTON_COLUMNS, rows, iterates, value, x, true)
  }
  return done("newton", NEWTON_COLUMNS, rows, iterates, value, x, false)
}

const SECANT_COLUMNS = ["n", "xₙ₋₁", "xₙ", "f(xₙ)", "xₙ₊₁", "Error"]

// Secante: como Newton, pero la derivada se sustituye por la pendiente entre las dos últimas aproximaciones.
export function secant(f: F, x0: number, x1: number, { tolerance, maxIterations }: RootOptions): RootResult {
  const rows: number[][] = []
  const iterates: number[] = [x0, x1]
  if (x0 === x1) return fail("secante", SECANT_COLUMNS, rows, iterates, "Los dos puntos iniciales tienen que ser distintos.")
  let previous = x0
  let current = x1
  let fPrevious = f(x0)
  for (let n = 1; n <= maxIterations; n++) {
    const fCurrent = f(current)
    if (!Number.isFinite(fCurrent) || !Number.isFinite(fPrevious)) return fail("secante", SECANT_COLUMNS, rows, iterates, "La función no está definida en alguna de las aproximaciones.")
    if (fCurrent === fPrevious) {
      return fail("secante", SECANT_COLUMNS, rows, iterates, `f(x${n - 1}) = f(x${n}): la secante es horizontal y no corta el eje X. Cambia los puntos iniciales.`)
    }
    const next = current - (fCurrent * (current - previous)) / (fCurrent - fPrevious)
    const error = Math.abs(next - current)
    rows.push([n, previous, current, fCurrent, next, error])
    iterates.push(next)
    if (!Number.isFinite(next)) return fail("secante", SECANT_COLUMNS, rows, iterates, "El método se escapa a infinito: cambia los puntos iniciales.")
    previous = current
    fPrevious = fCurrent
    current = next
    if (fCurrent === 0 || error < tolerance) return done("secante", SECANT_COLUMNS, rows, iterates, f, current, true)
  }
  return done("secante", SECANT_COLUMNS, rows, iterates, f, current, false)
}

const FIXED_POINT_COLUMNS = ["n", "xₙ", "xₙ₊₁ = g(xₙ)", "|g′(xₙ)|", "Error"]

// Punto fijo: se itera xₙ₊₁ = g(xₙ) y se busca x = g(x). Converge si |g′| < 1 cerca del punto fijo
// (teorema del punto fijo), por eso se enseña |g′(xₙ)| en cada paso. Se devuelve como «raíz» el punto
// fijo, y el residuo es |g(x) − x|.
export function fixedPoint(g: FWithDerivative, x0: number, { tolerance, maxIterations }: RootOptions): RootResult {
  const rows: number[][] = []
  const iterates: number[] = [x0]
  const residual: F = (x) => g(x).value - x
  let x = x0
  let slope = NaN
  for (let n = 1; n <= maxIterations; n++) {
    const { value: next, derivative } = g(x)
    if (!Number.isFinite(next)) return fail("punto-fijo", FIXED_POINT_COLUMNS, rows, iterates, `g no está definida en x${n - 1} = ${x}: la iteración se sale del dominio. Cambia el punto inicial.`)
    slope = Math.abs(derivative)
    const error = Math.abs(next - x)
    rows.push([n, x, next, slope, error])
    iterates.push(next)
    x = next
    if (Math.abs(x) > 1e12) return fail("punto-fijo", FIXED_POINT_COLUMNS, rows, iterates, "Las aproximaciones se escapan a infinito: la iteración diverge (|g′| > 1). Prueba otra forma de despejar x o otro punto inicial.")
    if (error < tolerance) return done("punto-fijo", FIXED_POINT_COLUMNS, rows, iterates, residual, x, true)
  }
  const result = done("punto-fijo", FIXED_POINT_COLUMNS, rows, iterates, residual, x, false)
  if (slope >= 1) result.problem = `No converge: en las últimas iteraciones |g′(x)| = ${Number.isFinite(slope) ? slope.toPrecision(3) : "∞"} ≥ 1, así que la iteración se aleja del punto fijo en lugar de acercarse. Prueba otra forma de despejar x (por ejemplo, con la inversa de g).`
  return result
}

export { BRACKET_COLUMNS }

// Iteraciones que garantiza la bisección para llegar a la tolerancia: n > log₂((b − a)/tol).
export const bisectionIterations = (a: number, b: number, tolerance: number) => Math.floor(Math.log2((b - a) / tolerance)) + 1
