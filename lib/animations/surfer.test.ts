import assert from "node:assert/strict"
import { test } from "node:test"
import { CLICKS, DEAD_END, FOLLOW, ranking, ranks, visits, walk, WEB, PAGES } from "./surfer.ts"

const near = (a: number, b: number, tolerance: number) => assert.ok(Math.abs(a - b) < tolerance, `${a} ${b}`)
test("el reparto suma 1 y no cambia al dar otra vuelta", () => {
  for (const links of [WEB, DEAD_END, []]) {
    const share = ranks(links)
    near(share.reduce((sum, value) => sum + value, 0), 1, 1e-9)
    const out = PAGES.map((_, p) => links.filter(([from]) => from === p).length)
    PAGES.forEach((_, to) => {
      const dead = share.reduce((sum, value, p) => sum + (out[p] ? 0 : value / PAGES.length), 0)
      const arriving = links.filter(([, b]) => b === to).reduce((sum, [a]) => sum + share[a] / out[a], 0)
      near(share[to], (1 - FOLLOW) / PAGES.length + FOLLOW * (arriving + dead), 1e-9)
    })
  }
})
test("un enlace de una página importante vale más que dos de páginas que nadie mira", () => {
  const share = ranks(WEB)
  const [A, , , , E, F] = share
  assert.equal(WEB.filter(([, to]) => to === 4).length, 1)
  assert.equal(WEB.filter(([, to]) => to === 5).length, 2)
  assert.ok(A > E && E > F)
  assert.equal(PAGES[ranking(share)[0]], "A")
})
test("quien navega al azar visita cada página lo que dice el reparto, y sin saltos se queda en el callejón", () => {
  const count = visits(walk(WEB, true), CLICKS)
  ranks(WEB).forEach((share, page) => near(count[page] / (CLICKS + 1), share, 0.04))
  const stuck = visits(walk(DEAD_END, false), CLICKS)
  assert.ok(stuck[4] > 0.97 * CLICKS)
  const free = visits(walk(DEAD_END, true), CLICKS)
  ranks(DEAD_END).forEach((share, page) => near(free[page] / (CLICKS + 1), share, 0.04))
})
