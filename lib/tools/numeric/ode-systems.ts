// Reducción de z⁽ᵐ⁾ = g(t, z, z′, …) a un sistema de primer orden y su integración con RK4.

import { constant, evaluate, parseExpression, replaceVariables, tex, timeToX, type Parsed } from "./expression.ts"

export const ORDERS = [2, 3, 4] as const

const variableNames = (order: number) => ["x", "y", ...Array.from({ length: order - 1 }, (_, i) => `y${i + 1}`)]

// y′ → y1, y″ → y2…, con espacios para que «2y'x» siga siendo un producto.
// z′ (o y′) → y1, z″ → y2…, con espacios para que «2z't» siga siendo un producto; z a secas es y.
export const primesToNames = (text: string) =>
  text
    .replace(/(?<![a-z])[yz]\s*((?:['′’]|″|‴)+)/gi, (_, primes: string) => ` y${[...primes].reduce((sum, mark) => sum + (mark === "″" ? 2 : mark === "‴" ? 3 : 1), 0)} `)
    .replace(/(?<![a-z])z(?![a-z0-9])/gi, "y")

export type HighOrderEquation = {
  // F(x, u) con u = (y, y′, …).
  value: (x: number, u: number[]) => number
  // F escrita en y, y′… y en u₁, u₂…
  tex: string
  systemTex: string
}

export function compileHighOrder(text: string, order: number): Parsed<HighOrderEquation> {
  const names = variableNames(order)
  const parsed = parseExpression(timeToX(primesToNames(text)), names, "Escribe g, por ejemplo -z - 0,2z'.")
  if (!parsed.ok) {
    const tooHigh = parsed.error.match(/«y(\d+)»/)
    if (tooHigh && Number(tooHigh[1]) >= order) return { ok: false, error: `En una ecuación de orden ${order}, g solo puede usar derivadas hasta orden ${order - 1}.` }
    return { ok: false, error: parsed.error.replace(/Las variables son [^;]+;/, "Las variables son t, z y sus derivadas;") }
  }
  const node = parsed.value
  const rename = (labels: string[]) => tex(replaceVariables(node, (name) => ({ type: "var", name: name === "x" ? "t" : labels[names.indexOf(name) - 1] })))
  return {
    ok: true,
    value: {
      value: (x, u) => evaluate(replaceVariables(node, (name) => ({ type: "num", value: name === "x" ? x : u[names.indexOf(name) - 1] })), constant(0)).v,
      tex: rename(Array.from({ length: order }, (_, i) => `z${"'".repeat(i)}`)),
      systemTex: rename(Array.from({ length: order }, (_, i) => `y_{${i + 1}}`)),
    },
  }
}

export type SystemPoint = { x: number; u: number[] }

// RK4 sobre u′ = (u₂, …, uₙ, F). Se detiene si la solución se sale de rango.
export function solveHighOrder(f: (x: number, u: number[]) => number, x0: number, u0: number[], end: number, steps: number) {
  const h = (end - x0) / steps
  const field = (x: number, u: number[]) => [...u.slice(1), f(x, u)]
  const move = (u: number[], k: number[], factor: number) => u.map((value, i) => value + factor * k[i])
  const points: SystemPoint[] = [{ x: x0, u: u0 }]
  let u = u0
  for (let n = 0; n < steps; n++) {
    const x = x0 + n * h
    const k1 = field(x, u)
    const k2 = field(x + h / 2, move(u, k1, h / 2))
    const k3 = field(x + h / 2, move(u, k2, h / 2))
    const k4 = field(x + h, move(u, k3, h))
    u = u.map((value, i) => value + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))
    if (u.some((value) => !Number.isFinite(value) || Math.abs(value) > 1e12)) return { points, complete: false }
    points.push({ x: x0 + (n + 1) * h, u })
  }
  return { points, complete: true }
}
