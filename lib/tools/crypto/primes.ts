// Tests de primalidad, búsqueda de primos y factorización con enteros exactos (BigInt).

import { gcd, mod, parseInteger, type Parsed } from "../discrete/modular.ts"

const B0 = BigInt(0)
const B1 = BigInt(1)
const B2 = BigInt(2)
const B3 = BigInt(3)

// Entero escrito por el usuario entre `min` y `max`.
export function parseBig(text: string, name: string, min: bigint, max?: bigint): Parsed<bigint> {
  const parsed = parseInteger(text, name)
  if (!parsed.ok) return parsed
  if (parsed.value < min) return { ok: false, error: `${name} tiene que ser al menos ${min}.` }
  if (max !== undefined && parsed.value > max) return { ok: false, error: `${name} no puede pasar de ${max.toLocaleString("es-ES")}.` }
  return parsed
}

export function powMod(base: bigint, exponent: bigint, m: bigint): bigint {
  let result = B1 % m
  let square = mod(base, m)
  for (let e = exponent; e > B0; e >>= B1) {
    if (e & B1) result = (result * square) % m
    square = (square * square) % m
  }
  return result
}

export const bitLength = (n: bigint) => (n === B0 ? 0 : n.toString(2).length)

// ⌊√n⌋ por el método de Newton.
export function isqrt(n: bigint): bigint {
  if (n < B2) return n
  let x = B1 << BigInt(Math.ceil(bitLength(n) / 2))
  for (;;) {
    const next = (x + n / x) >> B1
    if (next >= x) return x
    x = next
  }
}

export type MillerRabin = {
  base: bigint
  s: number
  t: bigint
  // aᵗ, a²ᵗ, a⁴ᵗ… hasta que se decide.
  sequence: bigint[]
  passes: boolean
  // Un factor de N si por el camino aparece una raíz cuadrada de 1 distinta de ±1.
  factor: bigint | null
}

// N impar mayor que 2.
export function millerRabin(n: bigint, base: bigint): MillerRabin {
  let t = n - B1
  let s = 0
  while (!(t & B1)) {
    t >>= B1
    s++
  }
  let x = powMod(base, t, n)
  const sequence = [x]
  if (x === B1) return { base, s, t, sequence, passes: true, factor: null }
  for (let i = 0; i < s; i++) {
    if (x === n - B1) return { base, s, t, sequence, passes: true, factor: null }
    if (i === s - 1) break
    const next = (x * x) % n
    sequence.push(next)
    if (next === B1) return { base, s, t, sequence, passes: false, factor: gcd(x - B1, n) }
    x = next
  }
  return { base, s, t, sequence, passes: false, factor: null }
}

const SMALL = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37].map(BigInt)

// Con esas doce bases el resultado es seguro por debajo de 3,3·10²⁴; por encima, la probabilidad de error es ínfima.
export function isProbablePrime(n: bigint): boolean {
  if (n < B2) return false
  for (const p of SMALL) if (n % p === B0) return n === p
  return SMALL.every((base) => millerRabin(n, base).passes)
}

export const SURE_BELOW = BigInt("3317044064679887385961981")

export type FermatBase = { base: bigint; gcd: bigint; value: bigint; passes: boolean }

export function fermatTest(n: bigint, base: bigint): FermatBase {
  const value = powMod(base, n - B1, n)
  return { base, gcd: gcd(mod(base, n), n), value, passes: value === B1 }
}

export type TrialDivision = { factor: bigint | null; tried: { p: number; remainder: number }[]; limit: bigint; complete: boolean; divisions: number }

const MAX_TRIAL = 2_000_000

// División por 2 y por los impares hasta √N. Guarda los primeros divisores primos probados.
export function trialDivision(n: bigint): TrialDivision {
  const limit = isqrt(n)
  const tried: TrialDivision["tried"] = []
  let divisions = 0
  const small = n <= BigInt(Number.MAX_SAFE_INTEGER)
  const value = small ? Number(n) : 0
  for (let d = 2; BigInt(d) <= limit; d += d === 2 ? 1 : 2) {
    if (divisions >= MAX_TRIAL) return { factor: null, tried, limit, complete: false, divisions }
    divisions++
    const remainder = small ? value % d : Number(n % BigInt(d))
    if (tried.length < 12 && isSmallPrime(d)) tried.push({ p: d, remainder })
    if (!remainder) return { factor: BigInt(d), tried, limit, complete: true, divisions }
  }
  return { factor: null, tried, limit, complete: true, divisions }
}

function isSmallPrime(n: number): boolean {
  if (n < 2) return false
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false
  return true
}

// Bases a < N (primas con N o no) que engañan a cada test, para N pequeño.
export function liars(n: number): { fermat: number; strong: number; coprime: number } {
  const N = BigInt(n)
  let [fermat, strong, coprime] = [0, 0, 0]
  for (let a = 1; a < n; a++) {
    const base = BigInt(a)
    if (gcd(base, N) !== B1) continue
    coprime++
    if (powMod(base, N - B1, N) === B1) fermat++
    if (millerRabin(N, base).passes) strong++
  }
  return { fermat, strong, coprime }
}

export type PrimeCount = { x: number; count: number; estimate: number }

export const MAX_SIEVE = 5_000_000

// π(x) por criba en varios puntos, con la aproximación x/ln x.
export function primeCounts(points: number[]): PrimeCount[] {
  const top = Math.max(...points)
  const composite = new Uint8Array(top + 1)
  const sorted = [...new Set(points)].sort((a, b) => a - b)
  const result: PrimeCount[] = []
  let count = 0
  let k = 0
  for (let i = 2; i <= top; i++) {
    if (!composite[i]) {
      count++
      for (let j = i * i; j <= top; j += i) composite[j] = 1
    }
    while (k < sorted.length && sorted[k] === i) {
      result.push({ x: i, count, estimate: i / Math.log(i) })
      k++
    }
  }
  return result
}

// Azar reproducible (mulberry32): el servidor y el navegador tienen que pintar lo mismo. No vale para claves de verdad.
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function randomBits(bits: number, random: () => number): bigint {
  let text = "1"
  while (text.length < bits) text += random() < 0.5 ? "0" : "1"
  return BigInt(`0b${text}`)
}

export type PrimeSearch = { prime: bigint; tries: number; sieved: number; candidates: { value: bigint; reason: string }[] }

// Impares al azar de `bits` bits hasta que uno pasa Miller-Rabin. Con `safe`, además (p − 1)/2 tiene que ser primo.
export function findPrime(bits: number, seed: number, safe = false): PrimeSearch {
  const random = seededRandom(seed)
  const candidates: PrimeSearch["candidates"] = []
  let sieved = 0
  for (let tries = 1; ; tries++) {
    const value = randomBits(bits, random) | B1
    const divisor = SMALL.find((p) => value % p === B0 && value !== p)
    let reason = "Primo"
    if (divisor) {
      sieved++
      reason = `Divisible por ${divisor}`
    } else if (!isProbablePrime(value)) reason = "No pasa Miller-Rabin"
    else if (safe && !isProbablePrime((value - B1) / B2)) reason = "Es primo, pero (p − 1)/2 no"
    if (candidates.length < 30 || reason === "Primo") candidates.push({ value, reason })
    if (reason === "Primo") return { prime: value, tries, sieved, candidates }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Factorización. Cada método devuelve la traza de sus primeros pasos y el factor, o null si se agota el límite.

export type Factoring<Row> = { factor: bigint | null; rows: Row[]; steps: number; exhausted: boolean }

const KEPT = 40
export const MAX_STEPS = 300_000

export type FermatRow = { a: bigint; square: bigint; root: bigint; exact: boolean }

// N = a² − b² = (a + b)(a − b), empezando en a = ⌈√N⌉. N impar.
export function fermatFactor(n: bigint): Factoring<FermatRow> {
  const root = isqrt(n)
  let a = root * root === n ? root : root + B1
  const rows: FermatRow[] = []
  const last = (n + B1) >> B1
  for (let steps = 1; steps <= MAX_STEPS; steps++) {
    const square = a * a - n
    const b = isqrt(square)
    const exact = b * b === square
    if (rows.length < KEPT || exact) rows.push({ a, square, root: b, exact })
    if (exact) return { factor: a - b === B1 ? null : a - b, rows, steps, exhausted: false }
    if (a >= last) return { factor: null, rows, steps, exhausted: false }
    a += B1
  }
  return { factor: null, rows, steps: MAX_STEPS, exhausted: true }
}

export type RhoRow = { i: number; a: bigint; b: bigint; gcd: bigint }

// ρ de Pollard con f(x) = x² + c: la tortuga a y la liebre b hasta que mcd(a − b, N) ≠ 1.
export function rhoFactor(n: bigint, seed: bigint, c = B1): Factoring<RhoRow> {
  const f = (x: bigint) => (x * x + c) % n
  const rows: RhoRow[] = []
  let a = mod(seed, n)
  let b = f(a)
  // Pasada la parte que se enseña, el mcd se calcula de cien en cien con el producto de las diferencias; si sale algo,
  // se repite ese tramo de uno en uno.
  let saved = { i: 1, a, b }
  let product = B1
  for (let i = 1; i <= MAX_STEPS; i++) {
    if (i > KEPT) product = (product * (a > b ? a - b : b - a)) % n
    const block = i > KEPT && (i % 100 === 0 || i === MAX_STEPS)
    if (i <= KEPT || (block && gcd(product, n) !== B1)) {
      for (let k = block ? saved : { i, a, b }; k.i <= i; k = { i: k.i + 1, a: f(k.a), b: f(f(k.b)) }) {
        const g = gcd(k.a - k.b, n)
        if (k.i <= KEPT || g !== B1) rows.push({ ...k, gcd: g })
        if (g !== B1) return { factor: g === n ? null : g, rows, steps: k.i, exhausted: false }
      }
    }
    a = f(a)
    b = f(f(b))
    if (block || i <= KEPT) saved = { i: i + 1, a, b }
    if (block) product = B1
  }
  return { factor: null, rows, steps: MAX_STEPS, exhausted: true }
}

export type PMinusOneRow = { k: number; value: bigint; gcd: bigint }

// p − 1 de Pollard: aᵏ! mod N; funciona si p − 1 divide a k!.
export function pMinusOne(n: bigint, base: bigint, bound: number): Factoring<PMinusOneRow> {
  const rows: PMinusOneRow[] = []
  let x = mod(base, n)
  const start = gcd(x, n)
  if (start !== B1) return { factor: start === n ? null : start, rows: [{ k: 1, value: x, gcd: start }], steps: 1, exhausted: false }
  for (let k = 2; k <= bound; k++) {
    x = powMod(x, BigInt(k), n)
    const g = gcd(x - B1, n)
    if (rows.length < KEPT || g !== B1) rows.push({ k, value: x, gcd: g })
    if (g !== B1) return { factor: g === n ? null : g, rows, steps: k - 1, exhausted: false }
  }
  return { factor: null, rows, steps: bound - 1, exhausted: true }
}

export type FromPhi = { sum: bigint; discriminant: bigint; root: bigint; p: bigint; q: bigint } | null

// Con φ(N) se conocen p + q = N + 1 − φ(N) y p·q = N: son las raíces de X² − (p + q)X + N.
export function factorFromPhi(n: bigint, phi: bigint): FromPhi {
  const sum = n + B1 - phi
  const discriminant = sum * sum - BigInt(4) * n
  if (discriminant < B0) return null
  const root = isqrt(discriminant)
  if (root * root !== discriminant || (sum + root) & B1) return null
  const p = (sum - root) / B2
  const q = (sum + root) / B2
  return p > B1 && p * q === n ? { sum, discriminant, root, p, q } : null
}

// Factorización completa de un entero mediano: divisiones y ρ de Pollard. Null si no se consigue.
export function factorBig(n: bigint): { p: bigint; e: number }[] | null {
  const factors = new Map<string, number>()
  const pending = [n]
  while (pending.length) {
    const value = pending.pop()!
    if (value === B1) continue
    if (isProbablePrime(value)) {
      factors.set(String(value), (factors.get(String(value)) ?? 0) + 1)
      continue
    }
    let factor = SMALL.find((p) => value % p === B0) ?? null
    for (let c = B1; !factor && c < BigInt(12); c += B1) factor = rhoFactor(value, B2, c === B2 ? B3 : c).factor
    if (!factor) return null
    pending.push(factor, value / factor)
  }
  return [...factors].map(([p, e]) => ({ p: BigInt(p), e })).sort((x, y) => (x.p < y.p ? -1 : 1))
}
