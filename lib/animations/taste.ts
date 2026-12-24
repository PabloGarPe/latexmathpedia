// Gustos en dos ejes (#744): la nota es 3 más lo que se parecen persona y película. Los huecos se rellenan por mínimos cuadrados alternados.
import { seededRandom } from "../random.ts"

export type Point = { x: number; y: number }
export const FILMS = [
  { name: "Persecución 4", x: 0.95, y: -0.3 },
  { name: "La última nave", x: 0.75, y: 0.7 },
  { name: "El dragón dormido", x: -0.1, y: 1 },
  { name: "Lluvia en abril", x: -0.95, y: -0.25 },
  { name: "La casa de la abuela", x: -0.6, y: -0.8 },
  { name: "El robot que lloraba", x: -0.65, y: 0.75 },
  { name: "Atraco a las tres", x: 0.6, y: -0.8 },
]
export const PEOPLE = [
  { name: "Ana", x: 1, y: 0.1 },
  { name: "Bruno", x: -0.9, y: -0.4 },
  { name: "Carla", x: 0.1, y: 1 },
  { name: "Diego", x: 0.6, y: -0.8 },
  { name: "Elena", x: -0.7, y: 0.7 },
  { name: "Fran", x: 0.8, y: 0.6 },
  { name: "Gema", x: -0.3, y: -1 },
  { name: "Hugo", x: 0.9, y: -0.4 },
]
const clamp = (value: number) => Math.min(Math.max(value, 1), 5)
export const score = (person: Point, film: Point) => clamp(3 + 2 * (person.x * film.x + person.y * film.y))
export const REAL = PEOPLE.map((person) => FILMS.map((film) => Math.round(score(person, film))))
// Dos huecos por persona, repartidos para que ninguna película se quede sin notas.
export const isGap = (person: number, film: number) => film === (person * 3) % FILMS.length || film === (person * 3 + 2) % FILMS.length

const RIDGE = 0.15
// El punto que mejor explica unas notas, con un freno para no irse lejos con pocas.
export function placeFor(rated: { at: Point; mark: number }[]): Point {
  let [a, b, c, u, v] = [RIDGE, 0, RIDGE, 0, 0]
  for (const { at, mark } of rated) {
    const [x, y, z] = [2 * at.x, 2 * at.y, mark - 3]
    a += x * x; b += x * y; c += y * y; u += x * z; v += y * z
  }
  const det = a * c - b * b
  return { x: (c * u - b * v) / det, y: (a * v - b * u) / det }
}
export type Guess = { people: Point[]; films: Point[] }
export function learn(rounds: number): Guess {
  const random = seededRandom(5)
  let films: Point[] = FILMS.map(() => ({ x: random() - 0.5, y: random() - 0.5 }))
  let people: Point[] = PEOPLE.map(() => ({ x: 0, y: 0 }))
  for (let round = 0; round < rounds; round++) {
    people = PEOPLE.map((_, p) => placeFor(films.flatMap((at, f) => (isGap(p, f) ? [] : [{ at, mark: REAL[p][f] }]))))
    films = FILMS.map((_, f) => placeFor(people.flatMap((at, p) => (isGap(p, f) ? [] : [{ at, mark: REAL[p][f] }]))))
  }
  return { people, films }
}
export const filled = ({ people, films }: Guess) => people.map((person) => films.map((film) => score(person, film)))
export function misses(table: number[][]): { known: number; gaps: number } {
  const mean = (want: boolean) => { const list = table.flatMap((row, p) => row.flatMap((value, f) => (isGap(p, f) === want ? [Math.abs(value - REAL[p][f])] : []))); return list.reduce((a, b) => a + b, 0) / list.length }
  return { known: mean(false), gaps: mean(true) }
}
