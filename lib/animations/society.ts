// Cuentas de «Matemáticas para decidir» (#750): votar, repartir escaños, intereses y epidemias.
import { seededRandom } from "../random.ts"

// Papeletas con las tres opciones en orden de preferencia.
export const PLACES = ["Playa", "Montaña", "Ciudad"]
export type Ballots = { order: number[]; people: number }[]
export const TRIP: Ballots = [{ order: [0, 1, 2], people: 8 }, { order: [2, 1, 0], people: 7 }, { order: [1, 2, 0], people: 5 }]
export const LOOP: Ballots = [{ order: [0, 1, 2], people: 7 }, { order: [1, 2, 0], people: 7 }, { order: [2, 0, 1], people: 7 }]
export const firsts = (ballots: Ballots, running = [0, 1, 2]) => PLACES.map((_, i) => ballots.reduce((sum, { order, people }) => sum + (order.find((one) => running.includes(one)) === i ? people : 0), 0))
export const points = (ballots: Ballots) => PLACES.map((_, i) => ballots.reduce((sum, { order, people }) => sum + people * (2 - order.indexOf(i)), 0))
// La más alta de una lista, o null si hay empate.
export const top = (list: number[], among = list.map((_, i) => i)): number | null => {
  const best = Math.max(...among.map((i) => list[i]))
  const winners = among.filter((i) => list[i] === best)
  return winners.length === 1 ? winners[0] : null
}
export function runoff(ballots: Ballots): { finalists: number[]; votes: number[]; winner: number | null } | null {
  const round = firsts(ballots)
  const out = [0, 1, 2].filter((i) => round[i] === Math.min(...round))
  if (out.length > 1) return null
  const finalists = [0, 1, 2].filter((i) => i !== out[0])
  const votes = firsts(ballots, finalists)
  return { finalists, votes, winner: top(votes, finalists) }
}
export const duel = (ballots: Ballots, a: number, b: number) => firsts(ballots, [a, b])

// Partidos inventados. Cada escaño va al mayor cociente de votos entre escaños que ya tiene más uno.
export const PARTIES = ["Gatos", "Perros", "Loros", "Peces"]
export function dhondt(votes: number[], seats: number): number[] {
  const given: number[] = []
  const count = votes.map(() => 0)
  for (let k = 0; k < seats; k++) {
    const share = votes.map((vote, i) => vote / (count[i] + 1))
    // En un empate gana quien tiene más votos en total, como en la ley.
    const best = share.reduce((leader, one, i) => (one > share[leader] + 1e-9 || (Math.abs(one - share[leader]) <= 1e-9 && votes[i] > votes[leader]) ? i : leader), 0)
    count[best]++
    given.push(best)
  }
  return given
}
export const tally = (given: number[], parties = PARTIES.length) => Array.from({ length: parties }, (_, i) => given.filter((one) => one === i).length)
export const NATION = [38, 30, 18, 14]
export const CHAMBER = 40
export const SPLITS = [1, 2, 5, 10]
const STRONGHOLD = 0.7
// Los mismos votos repartidos en `parts` zonas iguales. Con `gathered`, los de Peces viven casi todos juntos.
export function districts(parts: number, gathered: boolean): number[][] {
  const size = 100 / parts
  let left = NATION[3]
  const fish = Array.from({ length: parts }, () => {
    const here = gathered ? Math.min(left, STRONGHOLD * size) : NATION[3] / parts
    left -= here
    return here
  })
  const others = 100 - NATION[3]
  return fish.map((here) => [...NATION.slice(0, 3).map((share) => ((size - here) * share) / others), here])
}
export const chamber = (parts: number, gathered: boolean) => tally(districts(parts, gathered).flatMap((votes) => dhondt(votes, CHAMBER / parts)))

// Un euro al 100 % al año, partido en trozos.
export const TIMES = [1, 2, 3, 4, 6, 12, 52, 365, 8760]
export const grown = (times: number) => (1 + 1 / times) ** times
export const stairs = (times: number) => Array.from({ length: times + 1 }, (_, k) => (1 + 1 / times) ** k)
export type Year = { interest: number; back: number; left: number }
// Una hipoteca de cuota fija, sumada año a año.
export function mortgage(loan: number, rate: number, years: number): { fee: number; total: number; list: Year[] } {
  const [months, monthly] = [years * 12, rate / 100 / 12]
  const fee = monthly ? (loan * monthly) / (1 - (1 + monthly) ** -months) : loan / months
  let left = loan
  const list = Array.from({ length: years }, () => {
    let interest = 0
    const before = left
    for (let m = 0; m < 12; m++) {
      interest += left * monthly
      left -= fee - left * monthly
    }
    return { interest, back: before - left, left: Math.max(left, 0) }
  })
  return { fee, total: list.reduce((sum, year) => sum + year.interest, 0), list }
}

// Puntos que se mueven y se contagian al acercarse.
export const CROWD = 140
export const DAYS = 90
export const BOX = { width: 16, height: 9 }
const [REACH, ILL_DAYS, FIRST_ILL] = [0.62, 12, 2]
export type Health = 0 | 1 | 2
export type Frame = { x: number; y: number; health: Health }[]
export function outbreak(moving: number, seed = 5): Frame[] {
  const random = seededRandom(seed)
  const people = Array.from({ length: CROWD }, (_, i) => ({ x: random() * BOX.width, y: random() * BOX.height, vx: (random() - 0.5) * 1.5, vy: (random() - 0.5) * 1.5, walks: i / CROWD < moving, since: i < FIRST_ILL ? 0 : -1, healed: false }))
  const frames: Frame[] = []
  const inside = (value: number, max: number) => (value < 0 ? -value : value > max ? 2 * max - value : value)
  for (let day = 0; day <= DAYS; day++) {
    frames.push(people.map(({ x, y, since, healed }) => ({ x, y, health: healed ? 2 : since >= 0 ? 1 : 0 })))
    for (const one of people) if (one.walks) {
      const [x, y] = [one.x + one.vx, one.y + one.vy]
      if (x < 0 || x > BOX.width) one.vx = -one.vx
      if (y < 0 || y > BOX.height) one.vy = -one.vy
      one.x = inside(x, BOX.width)
      one.y = inside(y, BOX.height)
    }
    const ill = people.filter((one) => one.since >= 0 && !one.healed)
    for (const one of people) if (one.since < 0 && ill.some((other) => Math.hypot(one.x - other.x, one.y - other.y) < REACH && random() < 0.35)) one.since = day + 1
    for (const one of ill) if (day + 1 - one.since >= ILL_DAYS) one.healed = true
  }
  return frames
}
export const countHealth = (frame: Frame) => [0, 1, 2].map((kind) => frame.filter(({ health }) => health === kind).length)

export type Wave = { t: number; well: number; ill: number }[]
export const WAVE_DAYS = 160
const HEAL = 1 / 10
// El modelo SIR: cada enfermo contagia a `reach` personas si nadie está inmunizado.
export function wave(reach: number, ill = 0.002): Wave {
  const slope = (well: number, sick: number) => [-HEAL * reach * well * sick, HEAL * reach * well * sick - HEAL * sick]
  const list: Wave = [{ t: 0, well: 1 - ill, ill }]
  const h = 0.25
  for (let k = 1; k <= WAVE_DAYS / h; k++) {
    const { well, ill: sick } = list[k - 1]
    const a = slope(well, sick)
    const b = slope(well + (h / 2) * a[0], sick + (h / 2) * a[1])
    const c = slope(well + (h / 2) * b[0], sick + (h / 2) * b[1])
    const d = slope(well + h * c[0], sick + h * c[1])
    list.push({ t: k * h, well: well + (h / 6) * (a[0] + 2 * b[0] + 2 * c[0] + d[0]), ill: sick + (h / 6) * (a[1] + 2 * b[1] + 2 * c[1] + d[1]) })
  }
  return list
}
export const peakOf = (list: Wave) => list.reduce((best, one) => (one.ill > best.ill ? one : best))
