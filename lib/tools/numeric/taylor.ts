// Derivadas de orden alto por series de Taylor truncadas (derivación automática en modo Taylor): sobre el
// árbol de `expression.ts` se propagan los coeficientes f⁽ᵏ⁾(x₀)/k!. Es exacta salvo redondeo, sin las
// diferencias finitas (que a partir del 4.º orden no dan ni una cifra) ni la derivación simbólica (cuya
// expresión crece sin control).

import { parseExpression, type FunctionName, type Node, type Parsed } from "./expression.ts"

export type Series = number[]

const constantSeries = (value: number, order: number): Series => Array.from({ length: order + 1 }, (_, k) => (k === 0 ? value : 0))
const isConstant = (a: Series) => a.every((value, k) => k === 0 || value === 0)
const add = (a: Series, b: Series): Series => a.map((value, k) => value + b[k])
const scale = (a: Series, factor: number): Series => a.map((value) => value * factor)

function multiply(a: Series, b: Series): Series {
  return a.map((_, k) => {
    let sum = 0
    for (let j = 0; j <= k; j++) sum += a[j] * b[k - j]
    return sum
  })
}

function divide(a: Series, b: Series): Series {
  const q: Series = []
  for (let k = 0; k < a.length; k++) {
    let sum = a[k]
    for (let j = 1; j <= k; j++) sum -= b[j] * q[k - j]
    q.push(sum / b[0])
  }
  return q
}

function exp(u: Series): Series {
  const v = [Math.exp(u[0])]
  for (let k = 1; k < u.length; k++) {
    let sum = 0
    for (let j = 1; j <= k; j++) sum += j * u[j] * v[k - j]
    v.push(sum / k)
  }
  return v
}

function log(u: Series): Series {
  const v = [Math.log(u[0])]
  for (let k = 1; k < u.length; k++) {
    let sum = 0
    for (let j = 1; j < k; j++) sum += j * v[j] * u[k - j]
    v.push((u[k] - sum / k) / u[0])
  }
  return v
}

// u^p con p constante; `first` es u₀^p (la raíz cúbica de un negativo no la da Math.pow).
function power(u: Series, p: number, first = Math.pow(u[0], p)): Series {
  const v = [first]
  for (let k = 1; k < u.length; k++) {
    let sum = 0
    for (let j = 1; j <= k; j++) sum += (p * j - (k - j)) * u[j] * v[k - j]
    v.push(sum / (k * u[0]))
  }
  return v
}

// Seno y coseno (circulares o hiperbólicos), que se calculan a la vez.
function sineCosine(u: Series, hyperbolic: boolean): [Series, Series] {
  const s = [hyperbolic ? Math.sinh(u[0]) : Math.sin(u[0])]
  const c = [hyperbolic ? Math.cosh(u[0]) : Math.cos(u[0])]
  for (let k = 1; k < u.length; k++) {
    let sSum = 0
    let cSum = 0
    for (let j = 1; j <= k; j++) {
      sSum += j * u[j] * c[k - j]
      cSum += j * u[j] * s[k - j]
    }
    s.push(sSum / k)
    c.push((hyperbolic ? cSum : -cSum) / k)
  }
  return [s, c]
}

// ∫ w·u′, con el primer término dado: para atan, asin y acos.
function integrateProduct(first: number, w: Series, u: Series): Series {
  const v = [first]
  for (let k = 1; k < u.length; k++) {
    let sum = 0
    for (let j = 1; j <= k; j++) sum += j * u[j] * w[k - j]
    v.push(sum / k)
  }
  return v
}

function applyFunction(name: FunctionName, u: Series): Series {
  const order = u.length - 1
  const one = constantSeries(1, order)
  switch (name) {
    case "exp": return exp(u)
    case "ln": return log(u)
    case "log10": return scale(log(u), 1 / Math.LN10)
    case "log2": return scale(log(u), 1 / Math.LN2)
    case "sqrt": return power(u, 0.5, Math.sqrt(u[0]))
    case "cbrt": return power(u, 1 / 3, Math.cbrt(u[0]))
    case "abs": return scale(u, Math.sign(u[0]))
    case "sin": return sineCosine(u, false)[0]
    case "cos": return sineCosine(u, false)[1]
    case "sinh": return sineCosine(u, true)[0]
    case "cosh": return sineCosine(u, true)[1]
    case "tan": return divide(...sineCosine(u, false))
    case "tanh": return divide(...sineCosine(u, true))
    case "atan": return integrateProduct(Math.atan(u[0]), divide(one, add(one, multiply(u, u))), u)
    case "asin": return integrateProduct(Math.asin(u[0]), power(add(one, scale(multiply(u, u), -1)), -0.5), u)
    case "acos": return integrateProduct(Math.acos(u[0]), scale(power(add(one, scale(multiply(u, u), -1)), -0.5), -1), u)
  }
}

export function taylor(node: Node, x0: number, order: number): Series {
  switch (node.type) {
    case "num": return constantSeries(node.value, order)
    case "const": return constantSeries(node.name === "pi" ? Math.PI : Math.E, order)
    case "var": return Array.from({ length: order + 1 }, (_, k) => (k === 0 ? x0 : k === 1 ? 1 : 0))
    case "neg": return scale(taylor(node.arg, x0, order), -1)
    case "call": return applyFunction(node.name, taylor(node.arg, x0, order))
    case "bin": {
      const a = taylor(node.left, x0, order)
      const b = taylor(node.right, x0, order)
      if (node.op === "+") return add(a, b)
      if (node.op === "-") return add(a, scale(b, -1))
      if (node.op === "*") return multiply(a, b)
      if (node.op === "/") return divide(a, b)
      if (!isConstant(b)) return exp(multiply(b, log(a)))
      const p = b[0]
      // Exponente natural: a multiplicaciones, para que valga también en a₀ = 0.
      if (Number.isInteger(p) && p >= 0 && p <= 64) {
        let result = constantSeries(1, order)
        for (let i = 0; i < p; i++) result = multiply(result, a)
        return result
      }
      return power(a, p)
    }
  }
}

export const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1))

export type DifferentiableFunction = {
  value: (x: number) => number
  // f⁽ⁿ⁾(x)
  derivative: (x: number, order: number) => number
  node: Node
}

export function compileDifferentiable(text: string): Parsed<DifferentiableFunction> {
  const parsed = parseExpression(text, ["x"], "Escribe una función de x, por ejemplo exp(x).")
  if (!parsed.ok) return parsed
  const node = parsed.value
  return {
    ok: true,
    value: { node, value: (x) => taylor(node, x, 0)[0], derivative: (x, order) => taylor(node, x, order)[order] * factorial(order) },
  }
}

// max |f⁽ⁿ⁾| en [a, b], muestreando.
export function maxDerivative(f: DifferentiableFunction, a: number, b: number, order: number, samples = 400): number {
  let max = 0
  for (let i = 0; i <= samples; i++) {
    const value = Math.abs(f.derivative(a + ((b - a) * i) / samples, order))
    if (!Number.isFinite(value)) return NaN
    max = Math.max(max, value)
  }
  return max
}
