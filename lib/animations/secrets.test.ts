import assert from "node:assert/strict"
import { test } from "node:test"
import { ANA_PAINTS, bestThrough, blend, BRUNO_PAINTS, COMMON, lie, MODULI, pointHeights, POINTS, powers, QR_LEVELS, QR_SIZE, QR_TEXT, qrMatrix, qrParts, quickSteps, readQr, stickerCells } from "./secrets.ts"

test("el QR limpio se lee en los cuatro niveles y uno muy tapado no", () => {
  const most = Array.from({ length: QR_SIZE ** 2 }, (_, i) => i).filter((i) => i % QR_SIZE > 12)
  for (const { id } of QR_LEVELS) {
    const matrix = qrMatrix(id)
    assert.equal(matrix.length, QR_SIZE)
    assert.equal(readQr(matrix, new Set()), QR_TEXT)
    assert.equal(readQr(matrix, new Set(most)), null)
  }
})

test("con más repuestos aguanta más pegatinas", () => {
  const spots = [[16, 20], [12, 14], [20, 14], [14, 28], [22, 20], [28, 14], [11, 21], [17, 10], [24, 26], [29, 21]].map(([r, c]) => r * QR_SIZE + c)
  const holds = QR_LEVELS.map(({ id }) => {
    const matrix = qrMatrix(id)
    let n = 0
    while (n < spots.length && readQr(matrix, new Set(spots.slice(0, n + 1).flatMap(stickerCells)))) n++
    return n
  })
  assert.ok(holds[0] < holds[2] && holds[1] <= holds[2] && holds[2] <= holds[3], holds.join())
  assert.ok(holds[0] >= 1)
})

test("las partes del QR suman sus 100 bytes y las tres esquinas son las del dibujo", () => {
  for (const { id, data } of QR_LEVELS) {
    const parts = qrParts(id)
    const count = (part: string) => parts.filter((one) => one === part).length
    assert.equal(count("data"), data * 8)
    assert.equal(count("data") + count("spare"), 807)
    assert.equal(count("corner"), 192)
  }
  // Las guías alternan claro y oscuro.
  const matrix = qrMatrix("low")
  for (let i = 8; i < QR_SIZE - 8; i++) assert.equal(matrix[6][i], i % 2 === 0)
})

test("dos puntos bastan si se borran, y cuatro si alguno miente", () => {
  const heights = pointHeights([4, 6])
  const all = heights.map((y, i) => ({ i, y }))
  for (let mask = 0; mask < 2 ** POINTS; mask++) {
    const chosen = all.filter(({ i }) => mask & (1 << i))
    const alive = bestThrough(chosen, 2)
    assert.equal(alive !== null, chosen.length >= 2)
    if (alive) assert.deepEqual([alive.from, alive.slope], [4, 2])
    const liars = bestThrough(all.map(({ i, y }) => ({ i, y: mask & (1 << i) ? lie(y, i) : y })), 4)
    if (chosen.length <= 2) assert.deepEqual([liars?.from, liars?.slope], [4, 2])
    else assert.ok(liars === null || liars.slope !== 2 || liars.on.length >= 4)
    // Con las mentiras elegidas, ninguna recta falsa llega a cuatro: o se acierta o se dice que no se sabe.
    if (liars) assert.deepEqual([liars.from, liars.slope], [4, 2])
  }
})

test("las dos personas llegan al mismo color y quien mezcla lo que oye, a otro", () => {
  for (const a of ANA_PAINTS) for (const b of BRUNO_PAINTS) {
    const key = blend(COMMON, a, b)
    const spy = blend(COMMON, COMMON, a, b)
    assert.ok(key.reduce((sum, value, k) => sum + Math.abs(value - spy[k]), 0) > 25)
  }
})

test("las potencias recorren todos los números y se llega deprisa", () => {
  for (const { p, g } of Object.values(MODULI)) {
    const list = powers(g, p)
    assert.equal(new Set(list).size, p - 1)
    assert.equal(list[p - 2], 1)
    for (const a of [1, 2, 7, 50, p - 1]) {
      assert.equal(BigInt(list[a - 1]), BigInt(g) ** BigInt(a) % BigInt(p))
      assert.ok(quickSteps(a) <= 2 * Math.log2(a) + 1e-9)
    }
  }
  assert.deepEqual([1, 2, 3, 8, 15].map(quickSteps), [0, 1, 2, 3, 6])
})
