// Cuentas de las curiosidades sobre el azar (#747): Monty Hall y los cumpleaños.
import { seededRandom } from "../random.ts"

export type Round = { prize: number; pick: number; opened: number }
// Una partida con tres puertas. Quien presenta abre una sin premio que no sea la elegida.
export function openDoor(prize: number, pick: number, coin: number): number {
  const options = [0, 1, 2].filter((door) => door !== prize && door !== pick)
  return options[Math.min(Math.floor(coin * options.length), options.length - 1)]
}
export const otherDoor = (pick: number, opened: number) => 3 - pick - opened

export type HostKind = "sabe" | "azar"
export type Tally = { games: number; stay: number; change: number }[]
// Partidas seguidas y cuántas gana cada estrategia. Si quien presenta abre al azar y sale el premio, esa no cuenta.
export function manyGames(host: HostKind, count: number, seed = 5): Tally {
  const random = seededRandom(seed)
  const tally: Tally = [{ games: 0, stay: 0, change: 0 }]
  while (tally.length <= count) {
    const [prize, pick] = [Math.floor(random() * 3), Math.floor(random() * 3)]
    const coin = random()
    const opened = host === "sabe" ? openDoor(prize, pick, coin) : (pick + 1 + Math.floor(coin * 2)) % 3
    if (opened === prize) continue
    const last = tally[tally.length - 1]
    tally.push({ games: last.games + 1, stay: last.stay + Number(prize === pick), change: last.change + Number(prize !== pick) })
  }
  return tally
}

export const YEAR = 365
export const pairsOf = (people: number) => (people * (people - 1)) / 2
// Probabilidad de que dos de `people` cumplan años el mismo día, y de que alguien coincida con un día concreto.
export const sharedBirthday = (people: number) => 1 - Array.from({ length: people }, (_, i) => (YEAR - i) / YEAR).reduce((product, factor) => product * Math.max(factor, 0), 1)
export const matchesYours = (people: number) => 1 - (1 - 1 / YEAR) ** people

export const ROOM = 60
export const roomBirthdays = (seed: number) => {
  const random = seededRandom(seed * 7919 + 1)
  return Array.from({ length: ROOM }, () => Math.floor(random() * YEAR))
}
export const matchingPairs = (days: number[]): [number, number][] => days.flatMap((day, i) => days.slice(i + 1).flatMap((other, k): [number, number][] => (other === day ? [[i, i + 1 + k]] : [])))

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]
const LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
export function dayName(day: number): string {
  let [rest, month] = [day, 0]
  while (rest >= LENGTHS[month]) rest -= LENGTHS[month++]
  return `${rest + 1} ${MONTHS[month]}`
}
