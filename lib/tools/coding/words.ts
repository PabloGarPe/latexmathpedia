// Palabras sobre un alfabeto finito: distancia de Hamming, códigos bloque cualesquiera e ISBN. Y los errores del canal
// escritos como «posición» o «posición:valor».

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export type Word = number[]

export const weight = (x: Word) => x.filter((c) => c !== 0).length
export const support = (x: Word) => x.flatMap((c, i) => (c ? [i + 1] : []))
export const distance = <T>(x: T[], y: T[]) => x.filter((c, i) => c !== y[i]).length

export const wordText = (x: Word) => (x.some((c) => c > 9) ? x.join(" ") : x.join(""))

// «1011», «1 0 1 1» o «1, 0, 11, 1»: con separadores cada trozo es un símbolo; sin ellos, cada cifra.
export function parseWord(text: string, name: string, q: number, length?: number): Parsed<Word> {
  const clean = text.trim().replace(/[()[\]]/g, "")
  if (!clean) return { ok: false, error: `${name} no puede estar vacía.` }
  const pieces = /[\s,;]/.test(clean) ? clean.split(/[\s,;]+/).filter(Boolean) : [...clean]
  const wrong = pieces.find((c) => !/^\d+$/.test(c) || Number(c) >= q)
  if (wrong !== undefined) return { ok: false, error: `${name}: «${wrong}» no es un símbolo entre 0 y ${q - 1}.` }
  if (length !== undefined && pieces.length !== length) return { ok: false, error: `${name} tiene que tener ${length} símbolos y tiene ${pieces.length}.` }
  return { ok: true, value: pieces.map(Number) }
}

// Información de k símbolos: si es más corta se completa con ceros.
export function parseInformation(text: string, q: number, k: number): Parsed<Word> {
  if (!text.trim()) return { ok: true, value: Array.from({ length: k }, () => 0) }
  const word = parseWord(text, "La información", q)
  if (!word.ok) return word
  if (word.value.length > k) return { ok: false, error: `La información tiene como mucho ${k} símbolos.` }
  return { ok: true, value: Array.from({ length: k }, (_, i) => word.value[i] ?? 0) }
}

// «3, 7» suma 1 en las posiciones 3 y 7 (contando desde `first`); «3:2» suma 2.
export function parseErrors(text: string, q: number, n: number, first = 1): Parsed<Word> {
  const error = Array.from({ length: n }, () => 0)
  for (const piece of text.split(/[\s,;]+/).filter(Boolean)) {
    const match = /^(\d+)(?::(\d+))?$/.exec(piece)
    if (!match) return { ok: false, error: `No entiendo «${piece}»: escribe posiciones, o posición:valor.` }
    const position = Number(match[1]) - first
    const value = Number(match[2] ?? 1)
    if (position < 0 || position >= n) return { ok: false, error: `Las posiciones van de ${first} a ${n - 1 + first}.` }
    if (value < 1 || value >= q) return { ok: false, error: `El valor de un error va de 1 a ${q - 1}.` }
    error[position] = value
  }
  return { ok: true, value: error }
}

const binomial = (n: number, k: number) => {
  let result = BigInt(1)
  for (let i = 1; i <= k; i++) result = (result * BigInt(n - i + 1)) / BigInt(i)
  return result
}

// Cuántas palabras hay a distancia ≤ t de una dada.
export function ballSize(q: number, n: number, t: number): bigint {
  let total = BigInt(0)
  for (let i = 0; i <= Math.min(t, n); i++) total += binomial(n, i) * BigInt(q - 1) ** BigInt(i)
  return total
}

export const isPerfect = (q: number, n: number, size: bigint, t: number) => size * ballSize(q, n, t) === BigInt(q) ** BigInt(n)

export const correctable = (d: number) => Math.floor((d - 1) / 2)

// ---------------------------------------------------------------------------------------------------------------
// Códigos bloque: una lista de palabras de la misma longitud, con cualquier alfabeto.

export const MAX_BLOCK_WORDS = 64

export type BlockCode = { words: string[]; n: number; q: number; alphabet: string[]; d: number; closest: [number, number] | null }

export function parseBlockCode(text: string): Parsed<BlockCode> {
  const words = text.split(/[\s,;]+/).filter(Boolean)
  if (words.length < 2) return { ok: false, error: "Escribe al menos dos palabras." }
  if (words.length > MAX_BLOCK_WORDS) return { ok: false, error: `Como mucho ${MAX_BLOCK_WORDS} palabras.` }
  const n = [...words[0]].length
  const wrong = words.find((w) => [...w].length !== n)
  if (wrong) return { ok: false, error: `«${wrong}» no tiene ${n} símbolos, como la primera.` }
  if (new Set(words).size < words.length) return { ok: false, error: "Hay palabras repetidas." }
  const alphabet = [...new Set(words.flatMap((w) => [...w]))].sort()
  let d = n
  let closest: [number, number] | null = null
  words.forEach((x, i) =>
    words.slice(0, i).forEach((y, j) => {
      const value = distance([...x], [...y])
      if (closest && value >= d) return
      d = value
      closest = [j, i]
    }),
  )
  return { ok: true, value: { words, n, q: Math.max(2, alphabet.length), alphabet, d, closest } }
}

export function nearest(words: string[], received: string): { distances: number[]; best: number; candidates: number[] } {
  const distances = words.map((w) => distance([...w], [...received]))
  const best = Math.min(...distances)
  return { distances, best, candidates: distances.flatMap((v, i) => (v === best ? [i] : [])) }
}

// ---------------------------------------------------------------------------------------------------------------
// ISBN

export type Isbn = { digits: number[]; products: number[]; sum: number; valid: boolean; expected: string; isbn13: string }

const symbol = (v: number) => (v === 10 ? "X" : String(v))

// ISBN-10: 10·x₁ + 9·x₂ + … + 1·x₁₀ ≡ 0 (mod 11). Con nueve cifras se calcula la décima.
export function checkIsbn(text: string): Parsed<Isbn & { complete: boolean }> {
  const clean = text.replace(/[\s-]/g, "").toUpperCase()
  if (!/^\d{9}[\dX]?$/.test(clean)) return { ok: false, error: "Escribe las 10 cifras del ISBN (la última puede ser X), o 9 para calcular la que falta." }
  const first = [...clean.slice(0, 9)].map(Number)
  const partial = first.reduce((sum, c, i) => sum + (10 - i) * c, 0)
  const expected = (11 - (partial % 11)) % 11
  const complete = clean.length === 10
  const last = !complete ? expected : clean[9] === "X" ? 10 : Number(clean[9])
  const digits = [...first, last]
  const products = digits.map((c, i) => (10 - i) * c)
  const sum = products.reduce((a, b) => a + b, 0)
  const thirteen = [9, 7, 8, ...first]
  const control = (10 - (thirteen.reduce((acc, c, i) => acc + (i % 2 ? 3 : 1) * c, 0) % 10)) % 10
  return { ok: true, value: { digits, products, sum, valid: sum % 11 === 0, expected: symbol(expected), isbn13: [...thirteen, control].join(""), complete } }
}
export const isbnText = (digits: number[]) => digits.map(symbol).join("")
