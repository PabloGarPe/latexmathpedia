import assert from "node:assert/strict"
import { test } from "node:test"
import { addCut, alternating, darboux, evenCuts, FAMILIES, groups, halve, harmonicCount, levelCurve, OBJECTIVES, partialSums, polyline, RATES, rearrange, SERIES, SHAPES, splitGradient, TOUCH, triangle, waiting, waitingForAll, type FamilyId, type ObjectiveId, type RateId, type Vec } from "./analysis2.ts"
import { bernstein, supNorm } from "../tools/analysis/uniform-sequences.ts"

const near = (value: number, expected: number, tolerance = 1e-9) => assert.ok(Math.abs(value - expected) <= tolerance, `${value} no es ${expected}`)
const ids: ObjectiveId[] = ["suma", "silla"]

test("las curvas de nivel están a su altura y los gradientes son las derivadas", () => {
  for (const id of ids) {
    const { f, gradient } = OBJECTIVES[id]
    for (const c of [-1.3, 0, 0.7, 3]) for (const { x, y } of levelCurve(id, c, 3).flat()) near(f([x, y]), c)
    const [p, h]: [Vec, number] = [[0.7, -1.2], 1e-5]
    near(gradient(p)[0], (f([p[0] + h, p[1]]) - f([p[0] - h, p[1]])) / (2 * h), 1e-8)
    near(gradient(p)[1], (f([p[0], p[1] + h]) - f([p[0], p[1] - h])) / (2 * h), 1e-8)
  }
})

test("lo que queda de ∇f a lo largo de la circunferencia es la derivada de f al recorrerla, y se anula en los extremos", () => {
  for (const id of ids) {
    const { f, gradient } = OBJECTIVES[id]
    const at = (t: number): Vec => [Math.cos(t), Math.sin(t)]
    for (const t of [0.2, 1.1, 2.5, 4]) {
      const { along } = splitGradient(gradient(at(t)), [2 * Math.cos(t), 2 * Math.sin(t)])
      near(along[0] * Math.cos(t) + along[1] * Math.sin(t), 0)
      near(-along[0] * Math.sin(t) + along[1] * Math.cos(t), (f(at(t + 1e-5)) - f(at(t - 1e-5))) / 2e-5, 1e-8)
    }
  }
  const { lambda, along } = splitGradient([1, 1], [Math.SQRT2, Math.SQRT2])
  near(Math.hypot(...along), 0)
  near(lambda, Math.SQRT1_2)
})

test("la curva de nivel corta en dos puntos, toca en uno o no llega", () => {
  const constraint = { suma: ([x, y]: Vec) => x * x + y * y - 1, silla: ([x, y]: Vec) => 2 * x - y - 3 }
  for (const id of ids) {
    const { best, at, gradientG, common } = TOUCH[id]
    assert.deepEqual([best - 0.5, best, best + 0.1].map((c) => common(c).length), [2, 1, 0])
    for (const c of [0.3, best - 0.2, best]) for (const p of common(c)) {
      near(constraint[id](p), 0)
      near(OBJECTIVES[id].f(p), c)
    }
    near(common(best)[0][0], at[0])
    near(common(best)[0][1], at[1])
    near(Math.hypot(...splitGradient(OBJECTIVES[id].gradient(at), gradientG).along), 0)
  }
  near(splitGradient(OBJECTIVES.silla.gradient([2, 1]), [2, -1]).lambda, 2)
})

test("dos series se paran en su suma y la armónica pasa de cualquier marca", () => {
  for (const { term, sum } of SERIES.slice(0, 2)) {
    const all = partialSums(term, 5000)
    assert.ok(all.every((value) => value < sum + 1e-12))
    near(all[5000], sum, 2.1e-4)
  }
  assert.deepEqual([2, 3, 5, 10].map(harmonicCount), [4, 11, 83, 12367])
  assert.equal(harmonicCount(20), 272400600)
  const sums = partialSums(SERIES[2].term, 200000)
  const mark = 12.5
  assert.equal(harmonicCount(mark), sums.findIndex((value) => value > mark))
})

test("agrupando de 1, 2, 4, 8…, la armónica da al menos 1/2 cada vez y los cuadrados como mucho 1/2ᵏ", () => {
  const [harmonic, squares] = [groups("armonica", 6), groups("cuadrados", 6)]
  const add = (values: number[]) => values.reduce((sum, value) => sum + value, 0)
  harmonic.forEach(({ terms, bound }) => {
    assert.ok(add(terms) >= 0.5 && terms.every((term) => term >= bound))
    near(bound * terms.length, 0.5)
  })
  squares.forEach(({ terms, bound }, k) => {
    assert.ok(add(terms) <= 2 ** -k && terms.every((term) => term <= bound))
    near(bound * terms.length, 2 ** -k)
  })
  near(1 + add(harmonic.flatMap(({ terms }) => terms)), partialSums(SERIES[2].term, 64)[64])
  near(add(squares.flatMap(({ terms }) => terms)), partialSums(SERIES[1].term, 63)[63])
})

test("reordenar usa cada sumando una vez y llega al número elegido", () => {
  for (const target of [-0.8, 0, 0.7, 1.7]) {
    const steps = rearrange(target, 4000)
    assert.equal(new Set(steps.map(({ n }) => n)).size, 4000)
    const [plus, minus] = [steps.filter(({ n }) => n > 0), steps.filter(({ n }) => n < 0)]
    plus.forEach(({ n }, i) => assert.equal(n, 2 * i + 1))
    minus.forEach(({ n }, i) => assert.equal(n, -2 * (i + 1)))
    near(steps[3999].sum, target, 4e-3)
  }
  near(alternating(4000)[3999].sum, Math.LN2, 2e-4)
  // Las dos sumas de los apuntes, desde 1/3: en su orden y con un positivo por cada dos negativos.
  let [inOrder, other] = [0, 0]
  for (let k = 1; k <= 200000; k++) {
    inOrder += 1 / (2 * k + 1) - 1 / (2 * k + 2)
    other += 1 / (2 * k + 1) - 1 / (4 * k) - 1 / (4 * k + 2)
  }
  near(inOrder, Math.LN2 - 0.5, 1e-5)
  near(other, (Math.LN2 - 1) / 2, 1e-5)
})

test("al refinar, las sumas se acercan; con Dirichlet no se mueven", () => {
  for (const id of ["parabola", "onda", "escalera"] as const) {
    let [cuts, gap] = [addCut(evenCuts(2), 0.3), Infinity]
    let previous = darboux(id, cuts)
    for (let i = 0; i < 6; i++) {
      cuts = halve(cuts)
      const next = darboux(id, cuts)
      assert.ok(next.lower >= previous.lower - 1e-4 && next.upper <= previous.upper + 1e-4 && next.upper - next.lower < gap)
      gap = next.upper - next.lower
      previous = next
    }
    assert.ok(gap < 0.03)
  }
  for (const n of [1, 5, 40]) {
    const { lower, upper } = darboux("parabola", evenCuts(n))
    near(upper - lower, 1 / n)
    near(upper, ((n + 1) * (2 * n + 1)) / (6 * n * n))
    assert.deepEqual([darboux("dirichlet", evenCuts(n)).lower, Math.round(darboux("dirichlet", evenCuts(n)).upper * 1e9) / 1e9], [0, 1])
    near(darboux("escalera", evenCuts(n)).upper - darboux("escalera", evenCuts(n)).lower, 1 / n)
  }
  assert.deepEqual([0, 0.49, 0.5, 0.74, 0.75, 0.875, 1].map(SHAPES.escalera.f), [0, 0, 0.5, 0.5, 0.75, 0.875, 1])
})

test("el área acumulada crece al ritmo de la función", () => {
  for (const id of ["curva", "salto"] as RateId[]) {
    const { to, f, F } = RATES[id]
    near(F(0), 0)
    for (const part of [0.1, 0.3, 0.7, 0.9]) near((F(part * to + 1e-6) - F(part * to - 1e-6)) / 2e-6, f(part * to), 1e-6)
    const n = 60000
    near(Array.from({ length: n }, (_, i) => f(((i + 0.5) * to) / n)).reduce((sum, value) => sum + value, 0) * (to / n), F(to), 1e-4)
  }
})

test("el supremo de cada familia", () => {
  const spans: [FamilyId, number, number, number][] = [["potencia", 0, 0.8, 0.8], ["triangulo", 0, 1, 1], ["cociente", -2, 2, 2]]
  for (const [id, from, to, edge] of spans) for (const n of [1, 3, 10, 50]) near(FAMILIES[id].sup(n, edge), supNorm((x) => FAMILIES[id].f(n, x), from, to, id === "triangulo" ? [1 / n] : []).sup, 1e-3 * n)
  near(triangle(4, 0.25), 4)
  assert.equal(triangle(4, 0.5), 0)
})

test("la espera de cada punto es la primera n que entra en la banda", () => {
  for (const id of ["potencia", "cociente"] as const) for (const epsilon of [0.08, 0.2, 0.35]) for (const x of [0.05, 0.16, 0.4, 0.7, 0.93]) {
    const n = waiting(id, epsilon, x)
    assert.ok(Math.abs(FAMILIES[id].f(n, x)) < epsilon)
    if (n > 1) assert.ok(Math.abs(FAMILIES[id].f(n - 1, x)) >= epsilon - 1e-12)
    assert.ok(n <= waitingForAll(id, epsilon))
  }
  assert.equal(waitingForAll("cociente", 0.1), 26)
})

test("Bernstein se pega a la poligonal, y más con más grado", () => {
  const f = polyline([0.2, 0.9, 0.3, 0.7, 0.1])
  near(f(0.25), 0.9)
  near(f(1), 0.1)
  near(f(0.125), 0.55)
  const errors = [5, 20, 80, 200].map((n) => supNorm((x) => bernstein(f, n, x) - f(x), 0, 1).sup)
  errors.slice(1).forEach((error, i) => assert.ok(error < errors[i]))
  assert.ok(errors[3] < 0.1)
})
