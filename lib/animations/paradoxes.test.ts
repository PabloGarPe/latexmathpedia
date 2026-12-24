import assert from "node:assert/strict"
import { test } from "node:test"
import { BENFORD, buses, COUNTRY_AREAS, digitShares, firstDigit, MEAN_GAP, meanWait, mixed, nextBus, rate, realShare, SOURCES, STONES, together, twoGaps, parseList } from "./paradoxes.ts"

const near = (a: number, b: number, tolerance: number) => assert.ok(Math.abs(a - b) <= tolerance, `${a} ${b}`)
test("Simpson: A gana en cada grupo y pierde en total, y con el mismo reparto gana siempre", () => {
  const { A, B } = STONES
  assert.ok(rate(A.small) > rate(B.small) && rate(A.large) > rate(B.large))
  assert.ok(rate(together(A.small, A.large)) < rate(together(B.small, B.large)))
  assert.deepEqual([together(A.small, A.large).patients, together(B.small, B.large).patients], [350, 350])
  near(mixed("A", realShare("A")), rate(together(A.small, A.large)), 1e-12)
  for (let share = 0; share <= 1; share += 0.1) assert.ok(mixed("A", share) > mixed("B", share))
})
test("el autobús: con los mismos de media, irregular se espera el doble", () => {
  near(meanWait(buses("puntual", 500)), MEAN_GAP / 2, 1e-9)
  near(meanWait(buses("irregular", 20000)), MEAN_GAP, 0.4)
  const line = buses("irregular", 200)
  near(line.at(-1)! / 200, MEAN_GAP, 1.5)
  assert.equal(nextBus([3, 8], 4), 8)
  // La espera media, contra llegar a muchas horas seguidas.
  const last = line.at(-1)!
  const tries = Array.from({ length: 40000 }, (_, i) => { const at = ((i + 0.5) / 40000) * last; return nextBus(line, at) - at })
  near(tries.reduce((a, b) => a + b, 0) / tries.length, meanWait(line), 0.01)
  near(twoGaps(0).wait, 5, 1e-12)
  near(twoGaps(8).wait, 5 + 64 / 20, 1e-12)
  near(twoGaps(8).inLong, 0.9, 1e-12)
})
test("Benford: suma 1, y se ve en las potencias y en los países pero no en la lotería", () => {
  near(BENFORD.reduce((a, b) => a + b, 0), 1, 1e-12)
  const worst = (id: keyof typeof SOURCES) => Math.max(...digitShares(SOURCES[id]).map((share, i) => Math.abs(share - BENFORD[i])))
  assert.ok(worst("potencias") < 0.01, String(worst("potencias")))
  assert.ok(worst("paises") < 0.06, String(worst("paises")))
  assert.ok(worst("loteria") > 0.15)
  assert.ok(COUNTRY_AREAS.length > 170 && Number(COUNTRY_AREAS[0]) > 1.6e7)
  assert.deepEqual(["0,045", "912", "x7", "000"].map(firstDigit), [4, 9, 7, 0])
  assert.deepEqual(parseList("12 0 3,5; 48\n9"), ["12", "3,5", "48", "9"])
})
