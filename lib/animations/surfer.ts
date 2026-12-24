// Cuentas de la curiosidad sobre cómo se ordenan las páginas (#744): quien navega al azar y el reparto al que tiende.
import { seededRandom } from "../random.ts"
import type { Net } from "./networks.ts"

export const PAGES = ["A", "B", "C", "D", "E", "F"]
// En hexágono, para que ningún enlace pase por encima de otra página.
export const PLACES: [number, number][] = PAGES.map((_, i) => [5 + 3.6 * Math.cos((Math.PI * (2 - i)) / 3), 3.1 + 2.6 * Math.sin((Math.PI * (2 - i)) / 3)])
export type WebLink = [from: number, to: number]
export const WEB: WebLink[] = [[1, 0], [2, 0], [2, 5], [3, 0], [3, 5], [0, 4], [4, 1], [5, 0]]
// Lo mismo, pero E no enlaza con nadie.
export const DEAD_END: WebLink[] = WEB.filter(([from]) => from !== 4)
export const FOLLOW = 0.85

export const netOf = (links: WebLink[]): Net => ({ names: PAGES, at: PLACES, links: links.map(([from, to]) => ({ from, to, weight: 1, bend: links.some(([a, b]) => a === to && b === from) ? 0.12 : 0 })) })

// Con probabilidad `follow` sigue un enlace y si no salta a cualquier página. Desde un callejón siempre salta.
export function ranks(links: WebLink[], follow = FOLLOW): number[] {
  const size = PAGES.length
  const out = PAGES.map((_, page) => links.filter(([from]) => from === page).map(([, to]) => to))
  let share: number[] = PAGES.map(() => 1 / size)
  for (let round = 0; round < 200; round++) {
    const next: number[] = PAGES.map(() => (1 - follow) / size)
    share.forEach((value, page) => {
      if (out[page].length === 0) next.forEach((_, to) => (next[to] += (follow * value) / size))
      for (const to of out[page]) next[to] += (follow * value) / out[page].length
    })
    share = next
  }
  return share
}

export const CLICKS = 1500
// Las páginas por las que pasa. Sin saltos, en un callejón se queda para siempre.
export function walk(links: WebLink[], jumps: boolean, seed = 11): number[] {
  const random = seededRandom(seed)
  const path = [2]
  while (path.length <= CLICKS) {
    const here = path[path.length - 1]
    const out = links.filter(([from]) => from === here).map(([, to]) => to)
    const [coin, die] = [random(), random()]
    if (jumps && (out.length === 0 || coin > FOLLOW)) path.push(Math.floor(die * PAGES.length))
    else path.push(out.length ? out[Math.floor(die * out.length)] : here)
  }
  return path
}
export const visits = (path: number[], clicks: number) => {
  const count = PAGES.map(() => 0)
  for (const page of path.slice(0, clicks + 1)) count[page]++
  return count
}
// De mayor a menor; a igualdad, por orden alfabético.
export const ranking = (share: number[]) => PAGES.map((_, i) => i).sort((a, b) => (Math.abs(share[b] - share[a]) > 1e-9 ? share[b] - share[a] : a - b))
