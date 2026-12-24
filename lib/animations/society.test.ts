import assert from "node:assert/strict"
import { test } from "node:test"
import { chamber, CHAMBER, countHealth, CROWD, dhondt, districts, duel, firsts, grown, LOOP, mortgage, NATION, outbreak, peakOf, points, runoff, SPLITS, tally, TIMES, top, TRIP, wave } from "./society.ts"

const near = (a: number, b: number, tolerance: number) => assert.ok(Math.abs(a - b) <= tolerance, `${a} ${b}`)
test("las mismas papeletas dan tres ganadores, y en el otro caso hay un ciclo", () => {
  assert.deepEqual([top(firsts(TRIP)), runoff(TRIP)!.winner, top(points(TRIP))], [0, 2, 1])
  for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) assert.equal(top(duel(LOOP, a, b), [a, b]), a)
  // Montaña gana además todos los duelos en el viaje.
  assert.equal(top(duel(TRIP, 1, 0), [0, 1]), 1)
  assert.equal(top(duel(TRIP, 1, 2), [1, 2]), 1)
  assert.equal(top([3, 3, 1]), null)
})
test("D'Hondt: el ejemplo de la ley y el efecto del tamaño", () => {
  // Ejemplo del artículo 163 de la LOREG: 480 000 votos y ocho escaños.
  assert.deepEqual(tally(dhondt([168000, 104000, 72000, 64000, 40000, 32000], 8), 6), [4, 2, 1, 1, 0, 0])
  for (const parts of SPLITS) for (const gathered of [false, true]) {
    const list = districts(parts, gathered)
    NATION.forEach((share, i) => near(list.reduce((sum, votes) => sum + votes[i], 0), share, 1e-9))
    list.forEach((votes) => near(votes.reduce((a, b) => a + b, 0), 100 / parts, 1e-9))
    assert.equal(chamber(parts, gathered).reduce((a, b) => a + b, 0), CHAMBER)
  }
  assert.ok(chamber(10, false)[3] === 0 && chamber(1, false)[3] >= 5 && chamber(10, true)[3] >= 5, SPLITS.map((n) => `${chamber(n, false)}/${chamber(n, true)}`).join(" "))
})
test("los intereses suben hasta e, y la hipoteca se paga entera", () => {
  TIMES.slice(1).forEach((times, i) => assert.ok(grown(times) > grown(TIMES[i]) && grown(times) < Math.E))
  near(grown(8760), Math.E, 2e-4)
  const { fee, total, list } = mortgage(150000, 3, 30)
  near(fee, 632.41, 0.01)
  near(list.at(-1)!.left, 0, 1e-4)
  near(list.reduce((sum, { back }) => sum + back, 0), 150000, 1e-4)
  near(total, fee * 360 - 150000, 1e-4)
})
test("la epidemia: nadie desaparece, baja sola y con menos contactos hay menos enfermos", () => {
  const peaks = [1, 0.6, 0.25].map((moving) => {
    const frames = outbreak(moving)
    for (const frame of frames) assert.equal(countHealth(frame).reduce((a, b) => a + b, 0), CROWD)
    return Math.max(...frames.map((frame) => countHealth(frame)[1]))
  })
  assert.ok(peaks[0] > peaks[1] && peaks[1] > peaks[2], peaks.join())
  // En el pico, los que quedan por contagiar son 1/R; y el tamaño final cumple s = e^(−R(1−s)).
  for (const reach of [1.5, 2, 3, 4]) {
    const list = wave(reach)
    near(peakOf(list).well, 1 / reach, 0.01)
    if (reach >= 2) near(list.at(-1)!.well, Math.exp(-reach * (1 - list.at(-1)!.well)), 0.01)
  }
  assert.ok(wave(0.9).every(({ ill }) => ill <= 0.002))
})
