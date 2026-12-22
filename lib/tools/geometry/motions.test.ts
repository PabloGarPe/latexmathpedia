import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { apply, classify, compose, determinant, fixedPoints, isOrthogonal, membership, multiply, parseMatrix, parseVector, type Matrix, type Vector } from "./motions.ts"

const near = (a: number, b: number, eps = 1e-7) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`)
const cross = (a: Vector, b: Vector): Vector => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (v: Vector) => v.map((x) => x / Math.hypot(...v))

// Rodrigues: giro de ángulo θ alrededor del eje unitario w.
function rotation(w: Vector, theta: number): Matrix {
  const [x, y, z] = unit(w)
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  const t = 1 - c
  return [
    [c + x * x * t, x * y * t - z * s, x * z * t + y * s],
    [y * x * t + z * s, c + y * y * t, y * z * t - x * s],
    [z * x * t - y * s, z * y * t + x * s, c + z * z * t],
  ]
}
const reflection = (n: Vector): Matrix => {
  const u = unit(n)
  return u.map((a, i) => u.map((b, j) => (i === j ? 1 : 0) - 2 * a * b))
}
const parallel = (a: Vector, b: Vector) => near(Math.abs(a.reduce((s, x, i) => s + x * b[i], 0)), 1)

suite("grupos de matrices", () => {
  test("pertenencia a GL, SL, O y SO", () => {
    assert.deepEqual(membership([[0, -1], [1, 0]]), { gl: true, sl: true, o: true, so: true, determinant: 1 })
    const m = membership([[1, 0], [0, -1]])
    assert.equal(m.o, true)
    assert.equal(m.so, false)
    assert.equal(m.sl, false)
    assert.equal(membership([[2, 0], [0, 0.5]]).sl, true)
    assert.equal(membership([[1, 2], [2, 4]]).gl, false)
  })

  test("lectura de matrices con fracciones y expresiones", () => {
    const m = parseMatrix("sqrt(3)/2 -1/2\n1/2 sqrt(3)/2")
    assert.ok(m.ok)
    near(determinant(m.value), 1)
    assert.ok(isOrthogonal(m.value))
    assert.ok(!parseMatrix("1 2\n3").ok)
    assert.ok(!parseMatrix("1 2 3\n4 5 6").ok)
    assert.ok(!parseVector("1 2", 3).ok)
  })
})

suite("clasificación de movimientos", () => {
  test("plano: traslación, giro con centro, simetría y deslizamiento", () => {
    assert.equal(classify([[1, 0], [0, 1]], [0, 0]).kind, "identidad")
    assert.equal(classify([[1, 0], [0, 1]], [3, 4]).kind, "traslación")
    const turn = classify([[0, -1], [1, 0]], [2, 0])
    assert.equal(turn.kind, "giro")
    near(turn.angle!, 90)
    assert.equal(turn.fixed.kind, "point")
    if (turn.fixed.kind === "point") {
      near(turn.fixed.point[0], 1)
      near(turn.fixed.point[1], 1)
    }
    assert.equal(classify([[1, 0], [0, -1]], [0, 0]).kind, "simetría axial")
    const glide = classify([[1, 0], [0, -1]], [5, 0])
    assert.equal(glide.kind, "simetría con deslizamiento")
    near(Math.abs(glide.glide!), 5)
    assert.equal(classify([[1, 0], [0, -1]], [0, 4]).kind, "simetría axial")
    assert.equal(classify([[2, 0], [0, 1]], [0, 0]).kind, "afinidad")
  })

  test("espacio: giros recuperan el eje y el ángulo (Rodrigues)", () => {
    let seed = 99
    const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648 - 0.5
    for (let round = 0; round < 40; round++) {
      const w = unit([random(), random(), random()])
      const theta = (0.1 + random() * 0.8 + 0.5) * 2.5
      const motion = classify(rotation(w, theta), [0, 0, 0])
      assert.equal(motion.kind, "giro")
      near(motion.angle!, (theta * 180) / Math.PI, 1e-6)
      parallel(motion.axis!, w)
      assert.equal(determinant(rotation(w, theta)) > 0, true)
    }
  })

  test("movimiento helicoidal: b = (I − A)c + d·w; el eje pasa por c y el deslizamiento es d", () => {
    const w = unit([1, 2, 2])
    const a = rotation(w, 1)
    const c = [3, -1, 2]
    const fromPoint = apply(a, c).map((x, i) => c[i] - x)
    const b = fromPoint.map((x, i) => x + 4 * w[i])
    const motion = classify(a, b)
    assert.equal(motion.kind, "movimiento helicoidal")
    near(Math.abs(motion.glide!), 4)
    assert.equal(motion.fixed.kind, "none")
    const pure = classify(a, fromPoint)
    assert.equal(pure.kind, "giro")
    assert.equal(pure.fixed.kind, "affine")
  })

  test("simetrías en el espacio: especular, central y rotatoria", () => {
    const n = [1, -2, 2]
    const mirror = classify(reflection(n), [0, 0, 0])
    assert.equal(mirror.kind, "simetría especular")
    parallel(mirror.axis!, unit(n))
    assert.equal(classify([[-1, 0, 0], [0, -1, 0], [0, 0, -1]], [2, 0, 0]).kind, "simetría central")
    const rotary = multiply(rotation([0, 0, 1], 1), reflection([0, 0, 1]))
    const motion = classify(rotary, [0, 0, 0])
    assert.equal(motion.kind, "simetría rotatoria")
    near(motion.angle!, (1 * 180) / Math.PI, 1e-6)
  })

  test("la composición de movimientos es un movimiento y coincide con aplicar uno tras otro", () => {
    const a1 = rotation([1, 1, 0], 0.7)
    const a2 = reflection([0, 1, 1])
    const b1: Vector = [1, 2, 3]
    const b2: Vector = [-1, 0, 2]
    const both = compose(a2, b2, a1, b1)
    const x: Vector = [0.3, -2, 5]
    const step = apply(a2, apply(a1, x).map((v, i) => v + b1[i])).map((v, i) => v + b2[i])
    apply(both.a, x).map((v, i) => v + both.b[i]).forEach((v, i) => near(v, step[i]))
    assert.ok(isOrthogonal(both.a))
    assert.equal(fixedPoints([[1, 0], [0, 1]], [1, 0]).kind, "none")
    assert.equal(cross([1, 0, 0], [0, 1, 0])[2], 1)
  })
})
