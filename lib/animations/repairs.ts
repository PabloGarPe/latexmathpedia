// Cuentas de las curiosidades sobre errores (#743): la letra del DNI y el código de Hamming.
const LETTERS = "TRWAGMYFPDXBNJZSQVHLCKE"
export const LETTER_LIST = [...LETTERS]
export const DNI_DIGITS = 8
export const remainderOf = (digits: number[], divisor: number) => digits.reduce((rest, digit) => (rest * 10 + digit) % divisor, 0)
export const letterOf = (digits: number[]) => LETTERS[remainderOf(digits, 23)]
export const swapped = (digits: number[], i: number) => digits.map((digit, k) => (k === i ? digits[i + 1] : k === i + 1 ? digits[i] : digit))

export type Slip = { digits: number[]; kind: "cifra" | "vecinas" }
// Todas las maneras de equivocarse en una cifra o de cambiar dos vecinas distintas.
export const slips = (digits: number[]): Slip[] => [
  ...digits.flatMap((digit, i) => Array.from({ length: 9 }, (_, k): Slip => ({ digits: digits.map((one, j) => (j === i ? (digit + k + 1) % 10 : one)), kind: "cifra" }))),
  ...digits.slice(1).flatMap((digit, i): Slip[] => (digit === digits[i] ? [] : [{ digits: swapped(digits, i), kind: "vecinas" }])),
]
// Los que dejan el mismo resto, y por tanto no se notan.
export const missed = (digits: number[], divisor: number) => slips(digits).filter((slip) => remainderOf(slip.digits, divisor) === remainderOf(digits, divisor))

// Tres círculos que se cruzan: cada uno suma par. Los bits 0–3 son el mensaje y 4–6 completan cada círculo.
export const CIRCLES = [[0, 1, 3, 4], [0, 2, 3, 5], [1, 2, 3, 6]]
export const complete = (message: number[]) => [...message, ...CIRCLES.map((circle) => circle.slice(0, 3).reduce((sum, i) => sum + message[i], 0) % 2)]
export const broken = (bits: number[]) => CIRCLES.map((circle) => circle.reduce((sum, i) => sum + bits[i], 0) % 2 === 1)
// El único bit que está justo en los círculos que fallan.
export const culprit = (bits: number[]): number | null => {
  const wrong = broken(bits)
  if (!wrong.includes(true)) return null
  return bits.findIndex((_, i) => CIRCLES.every((circle, k) => circle.includes(i) === wrong[k]))
}

// Quince casillas y cuatro preguntas: cada una mira las que tienen un 1 en esa cifra binaria. La 0 no se usa.
export const QUESTIONS = [1, 2, 4, 8]
export const TILE_COUNT = 16
export const START_TILES = (() => {
  const tiles = [0, 0, 0, 1, 0, 1, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1]
  for (const question of QUESTIONS) tiles[question] = tiles.reduce((sum, bit, i) => (i & question && i !== question ? sum + bit : sum), 0) % 2
  return tiles
})()
export const answers = (tiles: number[]) => QUESTIONS.map((question) => tiles.reduce((sum, bit, i) => (i & question ? sum + bit : sum), 0) % 2 === 1)
export const pointed = (tiles: number[]) => answers(tiles).reduce((sum, odd, k) => sum + (odd ? QUESTIONS[k] : 0), 0)

// Bits de más para arreglar uno en un mensaje de `size` bits.
export const extraBits = (size: number) => {
  let extra = 1
  while (2 ** extra < size + extra + 1) extra++
  return extra
}
