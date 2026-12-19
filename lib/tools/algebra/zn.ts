// El anillo ℤ/nℤ: unidades, divisores de cero, nilpotentes, idempotentes, ideales (los divisores de n) y el
// isomorfismo del teorema chino ℤ/mkℤ ≅ ℤ/mℤ × ℤ/kℤ. Con enteros normales (n ≤ MAX_N): lo que se pregunta en un
// curso de anillos son n pequeños, y así se pueden listar los elementos. El inverso por Euclides con BigInt
// vive en `lib/tools/discrete/modular.ts` y se reutiliza desde la herramienta.

export const MAX_N = 20000
// Las tablas de Cayley son de n×n celdas.
export const MAX_CAYLEY = 16
// El isomorfismo chino pinta una fila por elemento.
export const MAX_CHINESE = 5000

export const gcdN = (a: number, b: number): number => {
  a = Math.abs(a)
  b = Math.abs(b)
  while (b) [a, b] = [b, a % b]
  return a
}

export const modN = (a: number, n: number) => ((a % n) + n) % n

export type PrimePower = { p: number; e: number }

export function factorize(n: number): PrimePower[] {
  const result: PrimePower[] = []
  let rest = n
  for (let p = 2; p * p <= rest; p++) {
    if (rest % p) continue
    let e = 0
    while (rest % p === 0) {
      rest /= p
      e++
    }
    result.push({ p, e })
  }
  if (rest > 1) result.push({ p: rest, e: 1 })
  return result
}

export const isPrime = (n: number) => n >= 2 && factorize(n).length === 1 && factorize(n)[0].e === 1

export function divisors(n: number): number[] {
  const small: number[] = []
  const large: number[] = []
  for (let d = 1; d * d <= n; d++) {
    if (n % d) continue
    small.push(d)
    if (d * d !== n) large.push(n / d)
  }
  return [...small, ...large.reverse()]
}

export const primePowerTex = (factors: PrimePower[]) => factors.map(({ p, e }) => (e === 1 ? String(p) : `${p}^{${e}}`)).join("\\cdot ")

export type Ideal = {
  // El ideal (d) = dℤ/nℤ, con d | n.
  generator: number
  size: number
  // Primo y maximal coinciden en ℤ/nℤ (es un anillo principal): (d) lo es si y solo si d es primo.
  prime: boolean
  // Elementos, solo cuando son pocos.
  elements: number[] | null
}

export type ZnStructure = {
  n: number
  factors: PrimePower[]
  units: number[]
  zeroDivisors: number[]
  nilpotents: number[]
  idempotents: number[]
  isField: boolean
  isDomain: boolean
  ideals: Ideal[]
  // Cuántos hay de cada cosa, aunque la lista se recorte.
  phi: number
}

export function znStructure(n: number): ZnStructure {
  const factors = factorize(n)
  const primes = factors.map((f) => f.p)
  const units: number[] = []
  const zeroDivisors: number[] = []
  const nilpotents: number[] = []
  const idempotents: number[] = []
  for (let a = 0; a < n; a++) {
    const g = gcdN(a, n)
    if (g === 1) units.push(a)
    else if (a !== 0) zeroDivisors.push(a)
    // a es nilpotente si y solo si todo primo de n divide a a (0 incluido).
    if (primes.every((p) => a % p === 0)) nilpotents.push(a)
    if ((a * a) % n === a) idempotents.push(a)
  }
  const prime = factors.length === 1 && factors[0].e === 1
  const ideals = divisors(n).map((d) => ({
    generator: d,
    size: n / d,
    prime: isPrime(d),
    elements: n / d <= 40 ? Array.from({ length: n / d }, (_, i) => i * d) : null,
  }))
  return { n, factors, units, zeroDivisors, nilpotents, idempotents, isField: prime, isDomain: prime, ideals, phi: units.length }
}

export type ZnElement = {
  a: number
  gcd: number
  isUnit: boolean
  isZeroDivisor: boolean
  isNilpotent: boolean
  // Menor k ≥ 1 con aᵏ = 0.
  nilpotencyIndex: number | null
  isIdempotent: boolean
  additiveOrder: number
  // Orden en el grupo de las unidades.
  multiplicativeOrder: number | null
  // Un b ≠ 0 con a·b ≡ 0 si a es divisor de cero.
  annihilator: number | null
}

export function znElement(a: number, n: number): ZnElement {
  const x = modN(a, n)
  const g = gcdN(x, n)
  const isUnit = g === 1
  const primes = factorize(n).map((f) => f.p)
  const isNilpotent = primes.every((p) => x % p === 0)
  let nilpotencyIndex: number | null = null
  if (isNilpotent) {
    let power = x % n
    nilpotencyIndex = 1
    while (power !== 0) {
      power = (power * x) % n
      nilpotencyIndex++
    }
  }
  let multiplicativeOrder: number | null = null
  if (isUnit) {
    let power = x % n
    multiplicativeOrder = 1
    while (power !== 1 % n) {
      power = (power * x) % n
      multiplicativeOrder++
    }
  }
  return {
    a: x,
    gcd: g,
    isUnit,
    isZeroDivisor: x !== 0 && !isUnit,
    isNilpotent,
    nilpotencyIndex,
    isIdempotent: (x * x) % n === x,
    additiveOrder: n / g,
    multiplicativeOrder,
    annihilator: x !== 0 && !isUnit ? n / g : null,
  }
}

export function cayleyTables(n: number): { add: number[][]; mul: number[][] } {
  const range = Array.from({ length: n }, (_, i) => i)
  return { add: range.map((a) => range.map((b) => (a + b) % n)), mul: range.map((a) => range.map((b) => (a * b) % n)) }
}

export type ChineseRow = { x: number; r: number; s: number }

export type ChineseIsomorphism = {
  m: number
  k: number
  product: number
  gcd: number
  coprime: boolean
  rows: ChineseRow[]
  // El número de pares distintos (r, s) que alcanza x ↦ (x mod m, x mod k): mk si es biyectiva, mcm(m, k) si no.
  imageSize: number
  // Con módulos coprimos: e₁ ≡ 1 (mod m), e₁ ≡ 0 (mod k) y e₂ al revés. Son idempotentes con e₁ + e₂ = 1.
  idempotents: { e1: number; e2: number } | null
  // Con módulos no coprimos: x ≠ 0 con la misma imagen que 0 (el núcleo de x ↦ (x mod m, x mod k)).
  kernelWitness: number | null
}

export function chineseIsomorphism(m: number, k: number): ChineseIsomorphism {
  const product = m * k
  const g = gcdN(m, k)
  const rows = Array.from({ length: product }, (_, x) => ({ x, r: x % m, s: x % k }))
  const lcm = product / g
  let idempotents: ChineseIsomorphism["idempotents"] = null
  if (g === 1) {
    let e1 = 0
    let e2 = 0
    for (let x = 0; x < product; x++) {
      if (x % m === 1 % m && x % k === 0) e1 = x
      if (x % m === 0 && x % k === 1 % k) e2 = x
    }
    idempotents = { e1, e2 }
  }
  return { m, k, product, gcd: g, coprime: g === 1, rows, imageSize: lcm, idempotents, kernelWitness: g === 1 ? null : lcm }
}
