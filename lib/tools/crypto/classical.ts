// Cifrados clásicos: escítala, Polibio, César, afín, Vigenère y Hill, y su criptoanálisis (frecuencias, Kasiski y el
// ataque lineal a Hill). El alfabeto es el castellano de 27 letras o el de 26 (la Ñ pasa a N).

import type { Parsed } from "./bytes.ts"

export const ALPHABETS = { es: "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ", en: "ABCDEFGHIJKLMNOPQRSTUVWXYZ" } as const
export type AlphabetId = keyof typeof ALPHABETS

const modN = (a: number, n: number) => ((a % n) + n) % n
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))

export function inverseMod(a: number, n: number): number | null {
  const x = modN(a, n)
  for (let b = 1; b < n; b++) if ((x * b) % n === 1) return b
  return null
}

// Mayúsculas, sin tildes ni signos: solo quedan letras del alfabeto.
export function normalizeText(text: string, id: AlphabetId): string {
  const upper = text
    .toUpperCase()
    .replace(/Ñ/g, "\u0001")
    .normalize("NFD")
    .replace(/N\u0303/g, "\u0001")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\u0001/g, id === "es" ? "Ñ" : "N")
  return [...upper].filter((c) => ALPHABETS[id].includes(c)).join("")
}

export const toNumbers = (text: string, id: AlphabetId) => [...text].map((c) => ALPHABETS[id].indexOf(c))
export const toLetters = (numbers: number[], id: AlphabetId) => numbers.map((x) => ALPHABETS[id][x]).join("")

export function affine(text: string, a: number, b: number, id: AlphabetId): string {
  const N = ALPHABETS[id].length
  return toLetters(toNumbers(text, id).map((x) => modN(a * x + b, N)), id)
}

export function affineInverse(text: string, a: number, b: number, id: AlphabetId): string | null {
  const N = ALPHABETS[id].length
  const inverse = inverseMod(a, N)
  return inverse === null ? null : toLetters(toNumbers(text, id).map((y) => modN(inverse * (y - b), N)), id)
}

export const caesar = (text: string, k: number, id: AlphabetId) => affine(text, 1, k, id)

export function vigenere(text: string, key: string, id: AlphabetId, direction: 1 | -1 = 1): string {
  const N = ALPHABETS[id].length
  const k = toNumbers(key, id)
  return toLetters(toNumbers(text, id).map((x, i) => modN(x + direction * k[i % k.length], N)), id)
}

// Escítala: se escribe por filas (k = número de filas) y se lee por columnas. Se completa con X.
export function scytale(text: string, rows: number): { grid: string[]; cipher: string } {
  const columns = Math.ceil(text.length / rows)
  const padded = text.padEnd(rows * columns, "X")
  const grid = Array.from({ length: rows }, (_, r) => padded.slice(r * columns, (r + 1) * columns))
  return { grid, cipher: Array.from({ length: columns }, (_, c) => grid.map((row) => row[c]).join("")).join("") }
}

export function scytaleInverse(text: string, rows: number): string | null {
  if (text.length % rows) return null
  const columns = text.length / rows
  return Array.from({ length: rows }, (_, r) => Array.from({ length: columns }, (_, c) => text[c * rows + r]).join("")).join("")
}

// Tablero de Polibio de 5×5, con I y J en la misma casilla; admite una palabra clave que reordena las letras.
export function polybiusSquare(keyword = ""): string {
  const letters = (normalizeText(keyword, "en") + ALPHABETS.en).replace(/J/g, "I")
  return [...new Set(letters)].join("")
}

export function polybius(text: string, square: string): string {
  return [...normalizeText(text, "en").replace(/J/g, "I")]
    .map((c) => {
      const at = square.indexOf(c)
      return `${Math.floor(at / 5) + 1}${(at % 5) + 1}`
    })
    .join("")
}

export function polybiusInverse(digits: string, square: string): string | null {
  const clean = digits.replace(/\s/g, "")
  if (!/^([1-5][1-5])+$/.test(clean)) return null
  return clean.match(/../g)!.map((pair) => square[(Number(pair[0]) - 1) * 5 + Number(pair[1]) - 1]).join("")
}

// ---------------------------------------------------------------------------------------------------------------
// Hill

export type Matrix = number[][]

export function determinant(m: Matrix): number {
  if (m.length === 1) return m[0][0]
  return m[0].reduce((total, x, c) => total + (c % 2 ? -1 : 1) * x * determinant(m.slice(1).map((row) => row.filter((_, j) => j !== c))), 0)
}

export const determinantMod = (m: Matrix, n: number) => modN(determinant(m), n)

// Inversa módulo n con la adjunta: k⁻¹ = |k|⁻¹ · adj(k). Null si |k| no tiene inverso.
export function inverseMatrix(m: Matrix, n: number): { inverse: Matrix; det: number; detInverse: number; adjugate: Matrix } | null {
  const det = determinantMod(m, n)
  const detInverse = inverseMod(det, n)
  if (detInverse === null) return null
  const size = m.length
  const adjugate = m.map((_, r) =>
    m.map((_, c) => {
      if (size === 1) return 1
      const minor = m.filter((_, i) => i !== c).map((row) => row.filter((_, j) => j !== r))
      return modN(((r + c) % 2 ? -1 : 1) * determinant(minor), n)
    }),
  )
  return { det, detInverse, adjugate, inverse: adjugate.map((row) => row.map((x) => (x * detInverse) % n)) }
}

export const multiply = (a: Matrix, b: Matrix, n: number): Matrix => a.map((row) => b[0].map((_, c) => modN(row.reduce((total, x, k) => total + x * b[k][c], 0), n)))

// Bloques de longitud n puestos como columnas.
const blocksOf = (numbers: number[], size: number) => Array.from({ length: Math.floor(numbers.length / size) }, (_, i) => numbers.slice(i * size, (i + 1) * size))

export function hill(text: string, key: Matrix, id: AlphabetId): string {
  const n = ALPHABETS[id].length
  const padded = text.padEnd(Math.ceil(text.length / key.length) * key.length, "Z")
  return blocksOf(toNumbers(padded, id), key.length).map((block) => toLetters(key.map((row) => modN(row.reduce((t, x, i) => t + x * block[i], 0), n)), id)).join("")
}

export function parseHillKey(text: string, id: AlphabetId): Parsed<Matrix> {
  const letters = normalizeText(text, id)
  const hasDigits = /\d/.test(text)
  const values = hasDigits ? (text.match(/\d+/g) ?? []).map((x) => Number(x) % ALPHABETS[id].length) : toNumbers(letters, id)
  const size = Math.round(Math.sqrt(values.length))
  if (size * size !== values.length || size < 2 || size > 4) return { ok: false, error: `La clave es una matriz cuadrada: 4, 9 o 16 letras (o números) y hay ${values.length}.` }
  return { ok: true, value: blocksOf(values, size) }
}

export type HillAttack = { key: Matrix; blocks: number[]; plain: Matrix; cipher: Matrix; plainInverse: Matrix; verified: boolean }

const transpose = (m: Matrix): Matrix => m[0].map((_, c) => m.map((row) => row[c]))

// Ataque con texto en claro conocido: se buscan n bloques cuya matriz sea inversible módulo N; entonces k = C·M⁻¹.
export function hillAttack(plainText: string, cipherText: string, size: number, id: AlphabetId): Parsed<HillAttack> {
  const N = ALPHABETS[id].length
  if (plainText.length < size * size) return { ok: false, error: `Con bloques de ${size} hacen falta al menos ${size * size} letras de texto en claro.` }
  if (cipherText.length < plainText.length - (plainText.length % size)) return { ok: false, error: "El texto cifrado es más corto que el texto en claro." }
  const plain = blocksOf(toNumbers(plainText, id), size)
  const cipher = blocksOf(toNumbers(cipherText, id), size)
  let budget = 20000
  const chosen: number[] = []
  const search = (from: number): HillAttack | null => {
    if (chosen.length === size) {
      budget--
      const P = transpose(chosen.map((i) => plain[i]))
      const inverse = inverseMatrix(P, N)
      if (!inverse) return null
      const C = transpose(chosen.map((i) => cipher[i]))
      const key = multiply(C, inverse.inverse, N)
      const verified = plain.every((block, i) => key.every((row, r) => modN(row.reduce((t, x, j) => t + x * block[j], 0), N) === cipher[i][r]))
      return { key, blocks: [...chosen], plain: P, cipher: C, plainInverse: inverse.inverse, verified }
    }
    for (let i = from; i < plain.length && budget > 0; i++) {
      chosen.push(i)
      const found = search(i + 1)
      if (found) return found
      chosen.pop()
    }
    return null
  }
  const found = search(0)
  return found ? { ok: true, value: found } : { ok: false, error: "Ningún grupo de bloques da una matriz inversible módulo N: hace falta más texto en claro." }
}

// ---------------------------------------------------------------------------------------------------------------
// Frecuencias

// Frecuencia (%) de cada letra en castellano. En el alfabeto de 26, la Ñ se suma a la N.
const SPANISH: Record<string, number> = { A: 12.53, B: 1.42, C: 4.68, D: 5.86, E: 13.68, F: 0.69, G: 1.01, H: 0.7, I: 6.25, J: 0.44, K: 0.02, L: 4.97, M: 3.15, N: 6.71, Ñ: 0.31, O: 8.68, P: 2.51, Q: 0.88, R: 6.87, S: 7.98, T: 4.63, U: 3.93, V: 0.9, W: 0.01, X: 0.22, Y: 0.9, Z: 0.52 }

export function languageFrequencies(id: AlphabetId): number[] {
  const raw = [...ALPHABETS[id]].map((c) => SPANISH[c] + (id === "en" && c === "N" ? SPANISH.Ñ : 0))
  const total = raw.reduce((a, b) => a + b, 0)
  return raw.map((x) => x / total)
}

export function countLetters(text: string, id: AlphabetId): number[] {
  const counts = Array.from({ length: ALPHABETS[id].length }, () => 0)
  for (const x of toNumbers(text, id)) counts[x]++
  return counts
}

// Distancia χ² entre las frecuencias de un texto y las del castellano: cuanto menor, más se parece.
function chiSquare(counts: number[], total: number, expected: number[]): number {
  return counts.reduce((sum, count, i) => sum + (count - total * expected[i]) ** 2 / (total * expected[i]), 0)
}

export type KeyGuess = { a: number; b: number; score: number }

// Todas las claves (a, b) ordenadas por parecido con el castellano. Con `onlyShift`, solo a = 1 (César).
export function rankAffineKeys(text: string, id: AlphabetId, onlyShift: boolean): KeyGuess[] {
  const N = ALPHABETS[id].length
  const counts = countLetters(text, id)
  const expected = languageFrequencies(id)
  const result: KeyGuess[] = []
  for (let a = 1; a < (onlyShift ? 2 : N); a++) {
    if (gcd(a, N) !== 1) continue
    for (let b = 0; b < N; b++) result.push({ a, b, score: chiSquare(expected.map((_, x) => counts[modN(a * x + b, N)]), text.length, expected) })
  }
  return result.sort((x, y) => x.score - y.score)
}

// Las dos correspondencias que se suponen a mano (E → c1, A → c2) dan un sistema lineal en (a, b).
export function solveAffine(pairs: [string, string][], id: AlphabetId): { a: number; b: number } | null {
  const N = ALPHABETS[id].length
  const [[p1, c1], [p2, c2]] = pairs.map(([p, c]) => [ALPHABETS[id].indexOf(p), ALPHABETS[id].indexOf(c)])
  const inverse = inverseMod(p1 - p2, N)
  if (inverse === null) return null
  const a = modN((c1 - c2) * inverse, N)
  if (gcd(a, N) !== 1) return null
  return { a, b: modN(c1 - a * p1, N) }
}

// Índice de coincidencia: probabilidad de que dos letras elegidas al azar sean iguales (~0,077 en castellano y
// ~0,038 si son uniformes).
export function coincidenceIndex(text: string, id: AlphabetId): number {
  const n = text.length
  return n < 2 ? 0 : countLetters(text, id).reduce((total, f) => total + f * (f - 1), 0) / (n * (n - 1))
}

export type Repetition = { gram: string; positions: number[]; distances: number[] }

// n-gramas repetidos (de 5 a 3 letras). No se repiten los que ya van dentro de otro más largo con las mismas distancias.
export function repeatedGrams(text: string): Repetition[] {
  const result: Repetition[] = []
  for (let size = 5; size >= 3; size--) {
    const seen = new Map<string, number[]>()
    for (let i = 0; i + size <= text.length; i++) {
      const gram = text.slice(i, i + size)
      seen.set(gram, [...(seen.get(gram) ?? []), i])
    }
    for (const [gram, positions] of seen) {
      if (positions.length < 2) continue
      if (result.some((r) => r.gram.includes(gram) && r.positions.length >= positions.length)) continue
      result.push({ gram, positions, distances: positions.slice(1).map((p, i) => p - positions[i]) })
    }
  }
  return result.sort((a, b) => b.gram.length - a.gram.length || a.positions[0] - b.positions[0])
}

// El criptograma de Vigenère de los apuntes, con la letra que falta en la diapositiva (la H tras «ORVJHRSF»): sin ella
// los dos «HASE» quedan a 155 posiciones y no a las 156 que se cuentan allí.
export const KASISKI_SAMPLE =
  "PBVRQVICADSKAÑSDETSJPSIEDBGGMPSLRPWRÑPWYEDSDEÑDRDPCRCPQMNPWKUBZVSFNVRDMTIPWUEQVVCBOVNUEDIFQLONMWNUVRSEIKAZYEACEYEDSETFPHLBHGUÑESOMEHLBXVAEEPUÑELISEVEFWHUNMCLPQPMBRRNBPVIÑMTIBVVEÑIDANSJAMTJOKMDODSELPWIUFOZMQMVNFOHASESRJWRSFQCOTWVMBJGRPWVSUEXINQRSJEUEMGGRBDGNNILAGSJIDSVSUEEINTGRUEETFGGMPORDFOGTSSTOSEQOÑTGRRYVLPWJIFWXOTGGRPQRRJSKETXRNBLZETGGNEMUOTXJATORVJHRSFHVNUEJIBCHASEHEUEUOTIEFFGYATGGMPIKTBWUEÑENIEEU"

export type LengthGuess = { length: number; votes: number; index: number }

export const MAX_KEY_LENGTH = 16

// Para cada longitud r: cuántas distancias divide y el índice de coincidencia medio de sus r subcriptogramas.
export function keyLengths(text: string, id: AlphabetId, repetitions: Repetition[]): LengthGuess[] {
  const distances = repetitions.flatMap((r) => r.distances)
  return Array.from({ length: Math.min(MAX_KEY_LENGTH, Math.floor(text.length / 2)) }, (_, i) => {
    const length = i + 1
    const parts = subcryptograms(text, length)
    return { length, votes: distances.filter((d) => d % length === 0).length, index: parts.reduce((t, part) => t + coincidenceIndex(part, id), 0) / length }
  })
}

export const subcryptograms = (text: string, r: number) => Array.from({ length: r }, (_, i) => [...text].filter((_, j) => j % r === i).join(""))

// La menor longitud cuyo índice de coincidencia se acerca al del idioma (los múltiplos de la buena también lo hacen).
export function bestKeyLength(guesses: LengthGuess[]): number {
  if (!guesses.length) return 1
  const top = Math.max(...guesses.map((g) => g.index))
  return guesses.find((g) => g.index >= 0.85 * top && g.index > 0.05)?.length ?? guesses.reduce((a, b) => (b.index > a.index ? b : a)).length
}

export type VigenereAttack = { key: string; parts: { text: string; shift: number; second: number }[]; plain: string }

export function vigenereAttack(text: string, r: number, id: AlphabetId): VigenereAttack {
  const parts = subcryptograms(text, r).map((part) => {
    const ranked = rankAffineKeys(part, id, true)
    return { text: part, shift: ranked[0].b, second: ranked[1].b }
  })
  const key = toLetters(parts.map((p) => p.shift), id)
  return { key, parts, plain: vigenere(text, key, id, -1) }
}
