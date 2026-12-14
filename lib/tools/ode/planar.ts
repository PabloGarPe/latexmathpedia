// Campos lineales en el plano, x′ = Ax con A 2×2 (Tema 14 y la «Guía de clasificación de campos en el
// plano»): traza, determinante, discriminante, autovalores, tipo, forma de Jordan con su cambio de base y
// subespacios estable, inestable y central. Todo exacto: con A racional, los autovalores son racionales o
// de la forma p ± q√r, así que se trabaja con `Surd`. Las órbitas salen de la solución explícita e^{tA}x₀.

import { simplifyRoot } from "../algebra/eigen.ts"
import { add, div, equals, fraction, isZero, mul, ONE, sign, sub, toNumber, ZERO, type Fraction } from "../algebra/fraction.ts"
import type { Matrix } from "../algebra/matrix.ts"
import { cleanVector, div as divS, isZero as isZeroS, mul as mulS, neg as negS, rational, sub as subS, surd, type Surd } from "./surd.ts"

export type PlanarKind = "node" | "saddle" | "star" | "improper" | "focus" | "center" | "line" | "nilpotent" | "zero"

export type Classification = {
  kind: PlanarKind
  // «Foco estable»
  name: string
  // Una frase con lo que se ve en el retrato.
  description: string
  // Sin autovalores de parte real nula.
  hyperbolic: boolean
  // atractor: todas las órbitas van al origen; repulsor: todas salen; si no, ninguno.
  behaviour: "attractor" | "repeller" | "neither"
}

// Clasificación a partir de traza, determinante y discriminante T² − 4D. Con cuentas exactas basta el
// signo; con una jacobiana numérica (retratos no lineales), `eps` es el umbral por debajo del cual un
// valor se toma por cero. `scalar`: A es un múltiplo de la identidad.
export function classifyLinear({ trace, det, disc, scalar }: { trace: number; det: number; disc: number; scalar: boolean }, eps = 0): Classification {
  const s = (value: number) => (Math.abs(value) <= eps ? 0 : Math.sign(value))
  const T = s(trace)
  const D = s(det)
  const Δ = s(disc)
  const stable = T < 0
  const adjective = stable ? "estable" : "inestable"
  const behaviour = stable ? "attractor" : "repeller"
  if (D < 0) {
    return {
      kind: "saddle",
      name: "Silla",
      description: "Autovalores reales de distinto signo: dos órbitas llegan al origen por la recta estable, dos salen por la inestable y el resto pasa de largo como hipérbolas.",
      hyperbolic: true,
      behaviour: "neither",
    }
  }
  if (D === 0) {
    if (T !== 0) {
      return {
        kind: "line",
        name: `Recta de puntos singulares ${stable ? "atractora" : "repulsora"}`,
        description: `Un autovalor nulo y otro ${stable ? "negativo" : "positivo"}: el núcleo es una recta de puntos singulares y el resto de órbitas son semirrectas paralelas al otro autovector que ${stable ? "llegan a ella" : "salen de ella"}.`,
        hyperbolic: false,
        behaviour: "neither",
      }
    }
    return scalar
      ? { kind: "zero", name: "Campo nulo", description: "A = 0: todos los puntos del plano son singulares.", hyperbolic: false, behaviour: "neither" }
      : {
          kind: "nilpotent",
          name: "Cero doble",
          description: "Autovalor 0 doble con un solo autovector: el núcleo es una recta de puntos singulares y las demás órbitas son rectas paralelas a ella, recorridas en sentidos opuestos a cada lado.",
          hyperbolic: false,
          behaviour: "neither",
        }
  }
  if (Δ > 0) {
    return {
      kind: "node",
      name: `Nodo ${adjective}`,
      description: `Dos autovalores reales distintos y ${stable ? "negativos" : "positivos"}: las órbitas ${stable ? "llegan al origen" : "salen del origen"} tangentes a la recta propia del autovalor de menor valor absoluto.`,
      hyperbolic: true,
      behaviour,
    }
  }
  if (Δ === 0) {
    return scalar
      ? {
          kind: "star",
          name: `Nodo de transición estrella ${adjective}`,
          description: `A = λI: todas las órbitas son semirrectas que ${stable ? "llegan al origen" : "salen del origen"}.`,
          hyperbolic: true,
          behaviour,
        }
      : {
          kind: "improper",
          name: `Nodo de transición ${adjective}`,
          description: `Autovalor doble con un solo autovector: las órbitas ${stable ? "llegan al origen" : "salen del origen"} tangentes a la única recta propia.`,
          hyperbolic: true,
          behaviour,
        }
  }
  if (T === 0) {
    return {
      kind: "center",
      name: "Centro",
      description: "Autovalores imaginarios puros: las órbitas son elipses alrededor del origen, todas periódicas. Es estable, pero no atractor.",
      hyperbolic: false,
      behaviour: "neither",
    }
  }
  return {
    kind: "focus",
    name: `Foco ${adjective}`,
    description: `Autovalores complejos con parte real ${stable ? "negativa" : "positiva"}: las órbitas son espirales que ${stable ? "se acercan al origen" : "se alejan del origen"}.`,
    hyperbolic: true,
    behaviour,
  }
}

export type SurdMatrix = Surd[][]
export type Subspace = { dim: 0 | 1 | 2; vectors: Surd[][] }

export type PlanarEigen =
  // λ = p ± q√r (r = 1: dos racionales), con λ₁ > λ₂.
  | { kind: "real"; values: [Surd, Surd]; vectors: [Surd[], Surd[]] }
  | { kind: "double"; value: Fraction; vector: Fraction[] | null }
  // λ = p ± q√r·i, con q > 0.
  | { kind: "complex"; re: Fraction; im: Surd }

export function analyzePlanar(a: Matrix) {
  const [[a11, a12], [a21, a22]] = a
  const trace = add(a11, a22)
  const det = sub(mul(a11, a22), mul(a12, a21))
  const disc = sub(mul(trace, trace), mul(fraction(4), det))
  const scalar = isZero(a12) && isZero(a21) && equals(a11, a22)
  const classification = classifyLinear({ trace: toNumber(trace), det: toNumber(det), disc: toNumber(disc), scalar })
  const p = div(trace, fraction(2))
  // Δ/4 = p² − D: λ = p ± √(Δ/4).
  const quarter = div(disc, fraction(4))
  const { coefficient: q, radicand } = sign(quarter) === 0 ? { coefficient: ZERO, radicand: BigInt(1) } : simplifyRoot(quarter)
  const r = radicand
  const identityS: SurdMatrix = [[rational(ONE), rational(ZERO)], [rational(ZERO), rational(ONE)]]

  let eigen: PlanarEigen
  let J: SurdMatrix
  let P: SurdMatrix

  // Autovector de λ: (a12, λ − a11) si a12 ≠ 0; si no, (λ − a22, a21); si A es diagonal, un vector canónico.
  const eigenvector = (lambda: Surd): Surd[] => {
    if (!isZero(a12)) return cleanVector([rational(a12), subS(lambda, rational(a11))], r)
    if (!isZero(a21)) return cleanVector([subS(lambda, rational(a22)), rational(a21)], r)
    return equals(lambda.a, a11) && isZero(lambda.b) ? [rational(ONE), rational(ZERO)] : [rational(ZERO), rational(ONE)]
  }

  if (sign(disc) > 0) {
    const values: [Surd, Surd] = r === BigInt(1) ? [rational(add(p, q)), rational(sub(p, q))] : [surd(p, q), surd(p, mul(q, fraction(-1)))]
    const vectors: [Surd[], Surd[]] = [eigenvector(values[0]), eigenvector(values[1])]
    eigen = { kind: "real", values, vectors }
    J = [[values[0], rational(ZERO)], [rational(ZERO), values[1]]]
    P = [[vectors[0][0], vectors[1][0]], [vectors[0][1], vectors[1][1]]]
  } else if (sign(disc) === 0) {
    if (scalar) {
      eigen = { kind: "double", value: p, vector: null }
      J = a.map((row) => row.map(rational))
      P = identityS
    } else {
      // N = A − λI ≠ 0 con N² = 0: w fuera del núcleo y v = Nw, que es autovector. AP = PJ con P = (v | w).
      const n = [[sub(a11, p), a12], [a21, sub(a22, p)]]
      const w = !isZero(n[0][0]) || !isZero(n[1][0]) ? [ONE, ZERO] : [ZERO, ONE]
      const v = [add(mul(n[0][0], w[0]), mul(n[0][1], w[1])), add(mul(n[1][0], w[0]), mul(n[1][1], w[1]))]
      const lcm = v.reduce((value, x) => value * x.d, BigInt(1))
      const scale = fraction(lcm)
      const vs = v.map((x) => mul(x, scale))
      const ws = w.map((x) => mul(x, scale))
      eigen = { kind: "double", value: p, vector: vs }
      J = [[rational(p), rational(ONE)], [rational(ZERO), rational(p)]]
      P = [[rational(vs[0]), rational(ws[0])], [rational(vs[1]), rational(ws[1])]]
    }
  } else {
    // λ = p + iβ, β = q√r; v = (a12, λ − a11) = u + iw con u = (a12, p − a11), w = (0, β).
    // Con P = (w | u): AP = PJ, J = (p −β; β p).
    const beta = r === BigInt(1) ? rational(q) : surd(ZERO, q)
    eigen = { kind: "complex", re: p, im: beta }
    J = [[rational(p), negS(beta)], [beta, rational(p)]]
    P = [[rational(ZERO), rational(a12)], [beta, rational(sub(p, a11))]]
  }

  const detP = subS(mulS(P[0][0], P[1][1], r), mulS(P[0][1], P[1][0], r))
  const Pinv: SurdMatrix = [
    [divS(P[1][1], detP, r), divS(negS(P[0][1]), detP, r)],
    [divS(negS(P[1][0]), detP, r), divS(P[0][0], detP, r)],
  ]

  // Subespacios: autovectores de autovalor negativo, positivo o nulo (o todo el plano).
  const empty = (): Subspace => ({ dim: 0, vectors: [] })
  const subspaces = { stable: empty(), unstable: empty(), center: empty() }
  const bucket = (value: number) => (value < 0 ? subspaces.stable : value > 0 ? subspaces.unstable : subspaces.center)
  if (eigen.kind === "real") {
    eigen.values.forEach((lambda, i) => {
      const target = bucket(Math.sign(toNumber(lambda.a) + toNumber(lambda.b) * Math.sqrt(Number(r))))
      target.dim = (target.dim + 1) as 1 | 2
      target.vectors.push(eigen.kind === "real" ? eigen.vectors[i] : [])
    })
  } else {
    const real = eigen.kind === "double" ? eigen.value : eigen.re
    bucket(sign(real)).dim = 2
  }

  return {
    trace,
    det,
    disc,
    scalar,
    classification,
    eigen,
    radicand: r,
    jordan: { J, P, Pinv },
    subspaces,
    // Sentido de giro de focos y centros: en (1, 0) la velocidad es (a11, a21).
    rotation: eigen.kind === "complex" ? (sign(a21) > 0 ? "antihorario" : "horario") : null,
  }
}

export type PlanarAnalysis = ReturnType<typeof analyzePlanar>

export const surdMatrixIsZero = (m: SurdMatrix) => m.every((row) => row.every(isZeroS))

// e^{tA} con A 2×2 numérica: A = sI + N con s = T/2 y N² = (Δ/4)I, así que
// e^{tA} = e^{st}(cosh(ωt)I + sinh(ωt)/ω·N) con ω = √(Δ/4) (cos y sen si Δ < 0; I + tN si Δ = 0).
export function linearFlow(a: number[][]) {
  const s = (a[0][0] + a[1][1]) / 2
  const quarter = s * s - (a[0][0] * a[1][1] - a[0][1] * a[1][0])
  const n = [[a[0][0] - s, a[0][1]], [a[1][0], a[1][1] - s]]
  const scale = Math.max(1e-300, ...a.flat().map(Math.abs))
  const zero = Math.abs(quarter) <= 1e-14 * scale * scale
  const omega = Math.sqrt(Math.abs(quarter))
  return (x: number, y: number, t: number): [number, number] => {
    let c: number
    let k: number
    if (zero) [c, k] = [1, t]
    else if (quarter > 0) [c, k] = [Math.cosh(omega * t), Math.sinh(omega * t) / omega]
    else [c, k] = [Math.cos(omega * t), Math.sin(omega * t) / omega]
    const e = Math.exp(s * t)
    return [e * (c * x + k * (n[0][0] * x + n[0][1] * y)), e * (c * y + k * (n[1][0] * x + n[1][1] * y))]
  }
}

export type OrbitPoint = { x: number; y: number }
// Puntos en orden de tiempo creciente; `start` es el índice del punto de partida.
export type Orbit = { points: OrbitPoint[]; start: number }

// Órbita de x′ = Ax por (x₀, y₀) con la solución explícita: el paso en t se ajusta para que cada tramo mida
// en pantalla lo mismo. Se corta al salir del cuadrado |x|, |y| ≤ 2·box, al llegar al origen o, si es
// periódica, al dar una vuelta.
export function linearOrbit(a: number[][], x0: number, y0: number, box: number): Orbit {
  const flow = linearFlow(a)
  const s = (a[0][0] + a[1][1]) / 2
  const quarter = s * s - (a[0][0] * a[1][1] - a[0][1] * a[1][0])
  const scale = Math.max(1e-300, ...a.flat().map(Math.abs))
  const periodic = Math.abs(s) <= 1e-12 * scale && quarter < -1e-14 * scale * scale
  const period = periodic ? (2 * Math.PI) / Math.sqrt(-quarter) : Infinity
  const ds = box / 120
  const walk = (direction: 1 | -1) => {
    const points: OrbitPoint[] = []
    let t = 0
    let [x, y] = [x0, y0]
    for (let i = 0; i < 4000; i++) {
      const speed = Math.hypot(a[0][0] * x + a[0][1] * y, a[1][0] * x + a[1][1] * y)
      if (speed <= 1e-4 * box * scale) break
      t += direction * Math.min(0.5 / scale, ds / speed)
      if (Math.abs(t) > period) {
        points.push({ x: x0, y: y0 })
        break
      }
      ;[x, y] = flow(x0, y0, t)
      if (!Number.isFinite(x) || !Number.isFinite(y)) break
      points.push({ x, y })
      if (Math.max(Math.abs(x), Math.abs(y)) > 2 * box || Math.hypot(x, y) < box * 1e-3) break
    }
    return points
  }
  const forward = walk(1)
  const backward = periodic ? [] : walk(-1)
  return { points: [...backward.reverse(), { x: x0, y: y0 }, ...forward], start: backward.length }
}

// Puntos de partida automáticos: un anillo alrededor del origen.
export function ringPoints(box: number, count = 10): OrbitPoint[] {
  return Array.from({ length: count }, (_, k) => {
    const angle = (2 * Math.PI * k) / count + 0.3
    return { x: 0.8 * box * Math.cos(angle), y: 0.8 * box * Math.sin(angle) }
  })
}

// «1 2; -1 0,5» → puntos. Los inválidos se ignoran; como mucho `max`.
export function parsePoints(text: string, max = 12): OrbitPoint[] {
  const points: OrbitPoint[] = []
  for (const chunk of text.split(";")) {
    const [x, y, ...rest] = chunk.trim().split(/\s+/)
    if (x == null || y == null || rest.length) continue
    const px = Number(x.replace(",", "."))
    const py = Number(y.replace(",", "."))
    if (Number.isFinite(px) && Number.isFinite(py)) points.push({ x: px, y: py })
  }
  return points.slice(-max)
}

const short = (value: number) => String(Number(value.toPrecision(3)))

export function pointsText(points: OrbitPoint[]): string {
  return points.map((point) => `${short(point.x).replace(".", ",")} ${short(point.y).replace(".", ",")}`).join("; ")
}
