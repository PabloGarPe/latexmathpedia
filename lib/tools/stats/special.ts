// Funciones especiales para las distribuciones. Todo en doble precisión (error relativo ~1e-13).

const SQRT_PI = Math.sqrt(Math.PI)

// erf(x) con la serie sin cancelaciones: erf(x) = 2/√π · e^{-x²} · Σ 2^k x^{2k+1} / (1·3·…·(2k+1)).
function erfSeries(x: number): number {
  let term = x
  let sum = x
  for (let k = 1; k < 200; k++) {
    term *= (2 * x * x) / (2 * k + 1)
    sum += term
    if (term < sum * 1e-17) break
  }
  return (2 / SQRT_PI) * Math.exp(-x * x) * sum
}

// erfc(x) para x ≥ 2,5 con la fracción continua de Laplace, evaluada de atrás adelante.
function erfcTail(x: number): number {
  let t = x
  for (let k = 120; k >= 1; k--) t = x + k / 2 / t
  return Math.exp(-x * x) / (SQRT_PI * t)
}

export function erfc(x: number): number {
  if (Number.isNaN(x)) return NaN
  if (x < 0) return 2 - erfc(-x)
  if (x === 0) return 1
  if (x > 27) return 0
  return x < 2.5 ? 1 - erfSeries(x) : erfcTail(x)
}

// Función de distribución de la normal estándar Φ(z), exacta en las colas (usa erfc, no 1 − Φ).
export function standardNormalCdf(z: number): number {
  return 0.5 * erfc(-z / Math.SQRT2)
}

// ln(n!) con tabla acumulada: sumar logaritmos de enteros es más exacto que una aproximación de Γ.
const LOG_FACTORIALS: number[] = [0, 0]

export function logFactorial(n: number): number {
  for (let i = LOG_FACTORIALS.length; i <= n; i++) LOG_FACTORIALS.push(LOG_FACTORIALS[i - 1] + Math.log(i))
  return LOG_FACTORIALS[n]
}

export function logChoose(n: number, k: number): number {
  return logFactorial(n) - logFactorial(k) - logFactorial(n - k)
}
