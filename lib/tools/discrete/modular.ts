// Aritmética modular con BigInt exacto: mcd extendido (tabla de Euclides), inverso, potencia modular, congruencia
// lineal y teorema chino del resto, también con módulos no coprimos. Puro y sin framework.
// (El `target` es ES2017, por eso `BigInt(…)` en vez de literales `0n`.)

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

const B0 = BigInt(0)
const B1 = BigInt(1)
const B2 = BigInt(2)

export const MAX_DIGITS = 300

export const abs = (a: bigint) => (a < B0 ? -a : a)
// Resto en [0, m) aunque a sea negativo.
export const mod = (a: bigint, m: bigint) => ((a % m) + m) % m

export function parseInteger(text: string, name: string): Parsed<bigint> {
  const clean = text.trim().replace(/[\s .]/g, "").replace(/^−/, "-")
  if (clean === "") return { ok: false, error: `${name} no puede estar vacío.` }
  if (!/^[+-]?\d+$/.test(clean)) return { ok: false, error: `${name} tiene que ser un número entero.` }
  if (clean.replace(/^[+-]/, "").length > MAX_DIGITS) return { ok: false, error: `${name} tiene demasiadas cifras (máximo ${MAX_DIGITS}).` }
  return { ok: true, value: BigInt(clean) }
}

export type EuclidRow = { quotient: bigint | null; remainder: bigint; s: bigint; t: bigint }

export type ExtendedGcd = {
  gcd: bigint
  // Coeficientes de Bézout: a·x + b·y = gcd.
  x: bigint
  y: bigint
  // Tabla de Euclides: cada fila r = r₋₂ − q·r₋₁ con s y t calculados igual, desde (a, 1, 0) y (b, 0, 1).
  rows: EuclidRow[]
}

export function extendedGcd(a: bigint, b: bigint): ExtendedGcd {
  const rows: EuclidRow[] = [
    { quotient: null, remainder: abs(a), s: B1, t: B0 },
    { quotient: null, remainder: abs(b), s: B0, t: B1 },
  ]
  while (rows[rows.length - 1].remainder !== B0) {
    const previous = rows[rows.length - 2]
    const current = rows[rows.length - 1]
    const q = previous.remainder / current.remainder
    rows.push({ quotient: q, remainder: previous.remainder - q * current.remainder, s: previous.s - q * current.s, t: previous.t - q * current.t })
  }
  const last = rows[rows.length - 2]
  // Los coeficientes eran para |a| y |b|: se devuelve el signo.
  return { gcd: last.remainder, x: a < B0 ? -last.s : last.s, y: b < B0 ? -last.t : last.t, rows }
}

export const gcd = (a: bigint, b: bigint) => extendedGcd(a, b).gcd

export type Inverse = { inverse: bigint; euclid: ExtendedGcd } | { inverse: null; euclid: ExtendedGcd }

export function modInverse(a: bigint, m: bigint): Parsed<Inverse> {
  if (m < B2) return { ok: false, error: "El módulo tiene que ser al menos 2." }
  const euclid = extendedGcd(mod(a, m), m)
  return { ok: true, value: euclid.gcd === B1 ? { inverse: mod(euclid.x, m), euclid } : { inverse: null, euclid } }
}

export type PowerStep = { bit: number; square: bigint; result: bigint }

export type ModPower = {
  value: bigint
  bits: string
  // Una fila por bit del exponente, de menor a mayor peso: la potencia a^(2^i) mod m y el acumulado.
  steps: PowerStep[]
}

export function modPow(base: bigint, exponent: bigint, m: bigint): Parsed<ModPower> {
  if (m < B1) return { ok: false, error: "El módulo tiene que ser al menos 1." }
  if (exponent < B0) return { ok: false, error: "El exponente no puede ser negativo (usa el inverso modular y después eleva)." }
  let square = mod(base, m)
  let result = mod(B1, m)
  const bits = exponent.toString(2)
  const steps: PowerStep[] = []
  for (let i = bits.length - 1, position = 0; i >= 0; i--, position++) {
    const bit = Number(bits[i])
    if (bit) result = (result * square) % m
    steps.push({ bit, square, result })
    square = (square * square) % m
  }
  return { ok: true, value: { value: result, bits, steps } }
}

export type LinearCongruence = {
  gcd: bigint
  // x ≡ first (mod step) con g = gcd soluciones módulo m, o ninguna.
  solvable: boolean
  first: bigint | null
  step: bigint
  solutions: bigint[]
}

// a·x ≡ b (mod m).
export function solveLinear(a: bigint, b: bigint, m: bigint): Parsed<LinearCongruence> {
  if (m < B1) return { ok: false, error: "El módulo tiene que ser al menos 1." }
  const g = gcd(mod(a, m), m)
  if (mod(b, m) % g !== B0) return { ok: true, value: { gcd: g, solvable: false, first: null, step: m, solutions: [] } }
  const reducedM = m / g
  const inverse = reducedM === B1 ? B0 : (modInverse((mod(a, m) / g) % reducedM, reducedM) as { ok: true; value: Inverse }).value.inverse ?? B0
  const first = mod((mod(b, m) / g) * inverse, reducedM)
  const solutions = Array.from({ length: Number(g) }, (_, i) => first + BigInt(i) * reducedM)
  return { ok: true, value: { gcd: g, solvable: true, first, step: reducedM, solutions: g <= BigInt(1000) ? solutions : solutions.slice(0, 1000) } }
}

export type Congruence = { a: bigint; m: bigint }

export type CrtStep = {
  // Se combina la solución acumulada x ≡ current.a (mod current.m) con la congruencia `with`.
  current: Congruence
  with: Congruence
  gcd: bigint
  // Resultado de la combinación, o null si son incompatibles.
  merged: Congruence | null
  // t con current.a + current.m·t ≡ with.a (mod with.m).
  t: bigint | null
}

export type Crt =
  | { solvable: true; solution: Congruence; steps: CrtStep[]; coprime: boolean; classic: ClassicCrt | null }
  | { solvable: false; steps: CrtStep[]; conflict: { first: Congruence; second: Congruence; gcd: bigint } }

export type ClassicCrt = { M: bigint; terms: { a: bigint; m: bigint; Mi: bigint; yi: bigint }[] }

export const MAX_CONGRUENCES = 12

// x ≡ aᵢ (mod mᵢ): se van combinando de dos en dos. Con g = mcd(m₁, m₂) hay solución si y solo si g | (a₂ − a₁), y
// entonces x ≡ a₁ + m₁·t (mod mcm), con t = ((a₂ − a₁)/g)·(m₁/g)⁻¹ (mod m₂/g).
export function solveCrt(congruences: Congruence[]): Parsed<Crt> {
  if (congruences.length === 0) return { ok: false, error: "Escribe al menos una congruencia." }
  if (congruences.length > MAX_CONGRUENCES) return { ok: false, error: `Demasiadas congruencias (máximo ${MAX_CONGRUENCES}).` }
  if (congruences.some((c) => c.m < B1)) return { ok: false, error: "Los módulos tienen que ser enteros positivos." }
  let current: Congruence = { a: mod(congruences[0].a, congruences[0].m), m: congruences[0].m }
  const steps: CrtStep[] = []
  for (const next of congruences.slice(1)) {
    const other = { a: mod(next.a, next.m), m: next.m }
    const g = gcd(current.m, other.m)
    const difference = other.a - current.a
    if (difference % g !== B0) {
      steps.push({ current, with: other, gcd: g, merged: null, t: null })
      return { ok: true, value: { solvable: false, steps, conflict: { first: current, second: other, gcd: g } } }
    }
    const reduced = other.m / g
    const inverse = reduced === B1 ? B0 : ((modInverse(mod(current.m / g, reduced), reduced) as { ok: true; value: Inverse }).value.inverse as bigint)
    const t = reduced === B1 ? B0 : mod((difference / g) * inverse, reduced)
    const lcm = (current.m / g) * other.m
    const merged = { a: mod(current.a + current.m * t, lcm), m: lcm }
    steps.push({ current, with: other, gcd: g, merged, t })
    current = merged
  }

  const moduli = congruences.map((c) => c.m)
  const coprime = moduli.every((m, i) => moduli.slice(i + 1).every((other) => gcd(m, other) === B1))
  let classic: ClassicCrt | null = null
  if (coprime && congruences.length > 1) {
    const M = moduli.reduce((product, m) => product * m, B1)
    classic = {
      M,
      terms: congruences.map((c) => {
        const Mi = M / c.m
        const yi = c.m === B1 ? B0 : ((modInverse(mod(Mi, c.m), c.m) as { ok: true; value: Inverse }).value.inverse as bigint)
        return { a: mod(c.a, c.m), m: c.m, Mi, yi }
      }),
    }
  }
  return { ok: true, value: { solvable: true, solution: current, steps, coprime, classic } }
}

// Una línea por congruencia: «x ≡ 2 (mod 3)», «2 mod 3» o «2, 3» (el resto y el módulo).
export function parseCongruences(text: string): Parsed<Congruence[]> {
  const result: Congruence[] = []
  for (const [index, raw] of text.split(/\r?\n/).entries()) {
    const line = raw.trim()
    if (!line || line.startsWith("#")) continue
    const numbers = line.replace(/[A-Za-z]\d*/g, " ").match(/[+\-−]?\s?\d+/g)?.map((piece) => piece.replace(/\s/g, "").replace("−", "-")) ?? []
    if (numbers.length !== 2) return { ok: false, error: `Línea ${index + 1}: escribe el resto y el módulo, por ejemplo «x ≡ 2 (mod 3)».` }
    const a = parseInteger(numbers[0], `El resto de la línea ${index + 1}`)
    const m = parseInteger(numbers[1], `El módulo de la línea ${index + 1}`)
    if (!a.ok) return a
    if (!m.ok) return m
    if (m.value < B1) return { ok: false, error: `Línea ${index + 1}: el módulo tiene que ser positivo.` }
    result.push({ a: a.value, m: m.value })
  }
  if (result.length === 0) return { ok: false, error: "Escribe al menos una congruencia." }
  return { ok: true, value: result }
}
