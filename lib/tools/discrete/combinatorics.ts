// Combinatoria: variaciones, permutaciones y combinaciones, con y sin repetición, con BigInt exacto y la fórmula,
// la sustitución y el desarrollo. Puro y sin framework.

// (El `target` es ES2017, por eso `BigInt(…)` en vez de literales `0n`.)
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export type CountKind = "variations" | "variations-rep" | "permutations" | "permutations-rep" | "combinations" | "combinations-rep"

export const MAX_N = 1000

export function factorial(n: number): bigint {
  let result = BigInt(1)
  for (let i = BigInt(2); i <= BigInt(n); i++) result *= i
  return result
}

// n·(n−1)···(n−k+1), producto de k factores decrecientes.
export function fallingFactorial(n: number, k: number): bigint {
  let result = BigInt(1)
  for (let i = 0; i < k; i++) result *= BigInt(n - i)
  return result
}

export function binomial(n: number, k: number): bigint {
  const m = Math.min(k, n - k)
  if (m < 0) return BigInt(0)
  let result = BigInt(1)
  // Cada paso deja un entero: C(n, i+1) = C(n, i)·(n−i)/(i+1).
  for (let i = 0; i < m; i++) result = (result * BigInt(n - i)) / BigInt(i + 1)
  return result
}

export function multinomial(groups: number[]): bigint {
  const total = groups.reduce((sum, g) => sum + g, 0)
  return groups.reduce((value, g) => value / factorial(g), factorial(total))
}

// Un producto con pocos factores se escribe entero; con muchos, los primeros, puntos suspensivos y el último.
function productTex(factors: number[]): string {
  if (factors.length <= 6) return factors.join("\\cdot ")
  return `${factors.slice(0, 3).join("\\cdot ")}\\cdots ${factors[factors.length - 1]}`
}
const descending = (from: number, count: number) => Array.from({ length: count }, (_, i) => from - i)

export type Counting = {
  kind: CountKind
  value: bigint
  // Símbolo de lo que se cuenta ($V_{n}^{k}$…).
  symbol: string
  // Fórmula general, sustituida y desarrollada (en TeX).
  formula: string
  substitution: string
  expansion: string
  // ¿Importa el orden? ¿Se pueden repetir elementos?
  ordered: boolean
  repetition: boolean
}

const integer = (text: number, name: string, min: number, max = MAX_N): Parsed<number> =>
  !Number.isInteger(text) ? { ok: false, error: `${name} tiene que ser un número entero.` } : text < min ? { ok: false, error: `${name} tiene que ser al menos ${min}.` } : text > max ? { ok: false, error: `${name} no puede ser mayor que ${max}.` } : { ok: true, value: text }

export function count(kind: CountKind, n: number, k: number, groups: number[] = []): Parsed<Counting> {
  switch (kind) {
    case "variations": {
      const checked = integer(k, "k", 0)
      if (!checked.ok) return checked
      if (k > n) return { ok: false, error: "Sin repetición no se pueden elegir más elementos de los que hay (k ≤ n)." }
      const value = fallingFactorial(n, k)
      const factors = descending(n, k)
      return {
        ok: true,
        value: {
          kind,
          value,
          symbol: `V_{${n}}^{${k}}`,
          formula: "V_n^k=\\frac{n!}{(n-k)!}=n(n-1)\\cdots(n-k+1)",
          substitution: `\\frac{${n}!}{${n - k}!}`,
          expansion: k === 0 ? "1" : productTex(factors),
          ordered: true,
          repetition: false,
        },
      }
    }
    case "variations-rep": {
      const checked = integer(k, "k", 0)
      if (!checked.ok) return checked
      if (n < 1) return { ok: false, error: "Con repetición hace falta al menos 1 elemento (n ≥ 1)." }
      return {
        ok: true,
        value: {
          kind,
          value: BigInt(n) ** BigInt(k),
          symbol: `VR_{${n}}^{${k}}`,
          formula: "VR_n^k=n^k",
          substitution: `${n}^{${k}}`,
          expansion: k <= 6 && k > 0 ? Array(k).fill(n).join("\\cdot ") : `${n}^{${k}}`,
          ordered: true,
          repetition: true,
        },
      }
    }
    case "permutations":
      return {
        ok: true,
        value: {
          kind,
          value: factorial(n),
          symbol: `P_{${n}}`,
          formula: "P_n=n!=n(n-1)\\cdots2\\cdot1",
          substitution: `${n}!`,
          expansion: n <= 1 ? "1" : productTex(descending(n, n)),
          ordered: true,
          repetition: false,
        },
      }
    case "permutations-rep": {
      if (groups.length === 0) return { ok: false, error: "Escribe cuántas veces se repite cada elemento (por ejemplo 3 2 1)." }
      if (groups.some((g) => !Number.isInteger(g) || g < 1)) return { ok: false, error: "Cada repetición es un entero de al menos 1." }
      const total = groups.reduce((sum, g) => sum + g, 0)
      if (total > MAX_N) return { ok: false, error: `En total no puede haber más de ${MAX_N} elementos.` }
      return {
        ok: true,
        value: {
          kind,
          value: multinomial(groups),
          symbol: `PR_{${total}}^{${groups.join(",")}}`,
          formula: "PR_n^{n_1,\\dots,n_m}=\\frac{n!}{n_1!\\,n_2!\\cdots n_m!}",
          substitution: `\\frac{${total}!}{${groups.map((g) => `${g}!`).join("\\,")}}`,
          expansion: `\\frac{${total <= 8 ? productTex(descending(total, total)) : `${total}!`}}{${groups.map((g) => (g <= 6 ? productTex(descending(g, g)) : `${g}!`)).join("\\cdot ")}}`,
          ordered: true,
          repetition: true,
        },
      }
    }
    case "combinations": {
      const checked = integer(k, "k", 0)
      if (!checked.ok) return checked
      if (k > n) return { ok: false, error: "Sin repetición no se pueden elegir más elementos de los que hay (k ≤ n)." }
      const m = Math.min(k, n - k)
      return {
        ok: true,
        value: {
          kind,
          value: binomial(n, k),
          symbol: `C_{${n}}^{${k}}=\\binom{${n}}{${k}}`,
          formula: "C_n^k=\\binom nk=\\frac{n!}{k!\\,(n-k)!}",
          substitution: `\\frac{${n}!}{${k}!\\,${n - k}!}`,
          expansion: m === 0 ? "1" : `\\frac{${productTex(descending(n, m))}}{${productTex(descending(m, m))}}`,
          ordered: false,
          repetition: false,
        },
      }
    }
    case "combinations-rep": {
      const checked = integer(k, "k", 0)
      if (!checked.ok) return checked
      if (n < 1) return { ok: false, error: "Con repetición hace falta al menos 1 elemento (n ≥ 1)." }
      const top = n + k - 1
      const m = Math.min(k, top - k)
      return {
        ok: true,
        value: {
          kind,
          value: binomial(top, k),
          symbol: `CR_{${n}}^{${k}}=\\binom{${top}}{${k}}`,
          formula: "CR_n^k=\\binom{n+k-1}{k}=\\frac{(n+k-1)!}{k!\\,(n-1)!}",
          substitution: `\\binom{${n}+${k}-1}{${k}}=\\frac{${top}!}{${k}!\\,${n - 1}!}`,
          expansion: m === 0 ? "1" : `\\frac{${productTex(descending(top, m))}}{${productTex(descending(m, m))}}`,
          ordered: false,
          repetition: true,
        },
      }
    }
  }
}

// Agrupa las cifras de tres en tres con un espacio duro (12 345 678). Hasta 4 cifras no se agrupa.
export function groupDigits(value: bigint): string {
  const text = value.toString()
  return text.length <= 4 ? text : text.replace(/\B(?=(\d{3})+(?!\d))/g, " ")
}

// Orden de magnitud: 1,23·10^45 (para números de más de 15 cifras).
export function scientific(value: bigint, digits = 4): string {
  const text = value.toString()
  if (text.length <= 15) return text
  const mantissa = `${text[0]},${text.slice(1, digits)}`
  return `${mantissa.replace(/0+$/, "").replace(/,$/, "")}·10${[...String(text.length - 1)].map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)]).join("")}`
}

export const KIND_LABELS: Record<CountKind, string> = {
  variations: "Variaciones sin repetición",
  "variations-rep": "Variaciones con repetición",
  permutations: "Permutaciones sin repetición",
  "permutations-rep": "Permutaciones con repetición",
  combinations: "Combinaciones sin repetición",
  "combinations-rep": "Combinaciones con repetición",
}
