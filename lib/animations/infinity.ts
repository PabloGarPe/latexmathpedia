// Cuentas de la curiosidad sobre los infinitos (#748): parejas, fracciones en fila y el truco de la diagonal.
import { seededRandom } from "../random.ts"

export const DIGITS = 8
const random = seededRandom(21)
export const FIRST_LIST = Array.from({ length: DIGITS }, () => Array.from({ length: DIGITS }, () => Math.floor(random() * 10)))
// Una cifra distinta, y nunca un 0 ni un 9: así no se cuela un 0,0999… que es igual que 0,1.
export const another = (digit: number) => (digit === 5 ? 6 : 5)
export const missing = (list: number[][]) => list.map((row, i) => another(row[i]))
// El nuevo entra el primero y el último sale por abajo: solo se ven ocho.
export const withNew = (list: number[][]) => [missing(list), ...list.slice(0, -1)]
export const wellFormed = (list: number[][]) => list.map((row) => row.slice(0, DIGITS))

export type Pairing = "pares" | "enteros"
export const partner = (kind: Pairing, n: number) => (kind === "pares" ? 2 * n : n % 2 ? -(n + 1) / 2 : n / 2)

export type Fraction = { up: number; down: number; order: number | null }
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
// Las fracciones de una tabla, en diagonales de ida y vuelta. Las repetidas (2/2, 2/4…) no gastan número.
export function snake(size: number): Fraction[] {
  const list: Fraction[] = []
  let order = 0
  for (let sum = 2; sum <= size + 1; sum++) {
    for (let k = 1; k < sum; k++) {
      const [up, down] = sum % 2 ? [k, sum - k] : [sum - k, k]
      list.push({ up, down, order: gcd(up, down) === 1 ? ++order : null })
    }
  }
  return list
}
