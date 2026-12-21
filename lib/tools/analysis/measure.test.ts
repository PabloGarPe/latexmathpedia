import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { equals, fraction, sub, sign, toNumber, ZERO, type Fraction } from "../algebra/fraction.ts"
import { full } from "../topology/finite.ts"
import { parseLineSet } from "../topology/real-line.ts"
import { algebraFromAtoms, atomsOf, canonical, checkAlgebra, completeAtoms, extendedText, incompleteWitness, innerSet, integral, isMeasurable, measurability, measureOf, outerSet, parseValues, restrict, type Extended } from "./finite-measure.ts"
import { cantorMeasure, cantorSteps, dyadicIntervals, dyadicSquares, dyadicTotal, innerCompact, lebesgueMeasure, openCover, PLANE_SHAPES, squaresArea, ternary, type PlaneShape } from "./lebesgue.ts"

const line = (text: string) => {
  const set = parseLineSet(text)
  assert.ok(set.ok)
  return set.value
}
const same = (a: Fraction | null, n: number, d = 1) => assert.ok(a && equals(a, fraction(n, d)), a ? `${a.n}/${a.d}` : "∞")

suite("σ-álgebras en conjuntos finitos", () => {
  test("de todas las familias de 3 puntos, 5 son σ-álgebras (número de Bell)", () => {
    // Una σ-álgebra finita es una partición: con n puntos hay B(n) = 1, 2, 5.
    for (const [n, bell] of [[1, 1], [2, 2], [3, 5]]) {
      let count = 0
      const total = 1 << n
      for (let choice = 1; choice < 2 ** total; choice++) {
        const family = Array.from({ length: total }, (_, set) => set).filter((set) => (choice >> set) & 1)
        // Definición directa: ∅, complementarios y uniones de cualquier subfamilia.
        const direct = family.includes(0) && family.every((a) => family.includes(full(n) & ~a) && family.every((b) => family.includes(a | b)))
        assert.equal(checkAlgebra(family, n).holds, direct)
        if (direct) {
          count++
          assert.deepEqual(algebraFromAtoms(atomsOf(family, n)).sort(), [...family].sort())
        }
      }
      assert.equal(count, bell)
    }
  })

  test("la generada es la menor que contiene a la familia", () => {
    const n = 4
    const all = Array.from({ length: 16 }, (_, set) => set)
    for (let a = 0; a < 16; a++) {
      for (let b = a; b < 16; b++) {
        // Cierre por fuerza bruta.
        let sets = new Set([0, a, b])
        for (;;) {
          const next = new Set(sets)
          for (const x of sets) {
            next.add(full(n) & ~x)
            for (const y of sets) next.add(x | y)
          }
          if (next.size === sets.size) break
          sets = next
        }
        const atoms = atomsOf([a, b], n)
        assert.deepEqual([...sets].sort(), algebraFromAtoms(atoms).sort())
        for (const set of all) assert.equal(isMeasurable(atoms, set), sets.has(set))
      }
    }
  })

  const points = ["a", "b", "c", "d"]
  const read = (text: string, options = {}) => {
    const values = parseValues(text, points, options)
    assert.ok(values.ok, values.ok ? "" : values.error)
    return values.value
  }

  test("medida, compleción, restricción y conjuntos que encajan", () => {
    const weights = read("a=1, b=inf", { infinite: true })
    const atoms = [0b0001, 0b0010, 0b1100]
    assert.equal(extendedText(measureOf(weights, 0b0001)), "1")
    assert.equal(measureOf(weights, 0b0011), "∞")
    assert.deepEqual(incompleteWitness(atoms, weights), { nullSet: 0b1100, subset: 0b0100 })
    assert.deepEqual(completeAtoms(atoms, weights), [1, 2, 4, 8])
    assert.equal(incompleteWitness([1, 2, 4, 8], weights), null)
    assert.deepEqual([innerSet(atoms, 0b0101), outerSet(atoms, 0b0101)], [0b0001, 0b1101])
    assert.deepEqual(restrict(atoms, 0b0101), [0b0001, 0b0100])
  })

  test("función medible, expresión canónica e integral con 0·∞ = 0", () => {
    const f = read("a=2, b=0, c=-1, d=-1", { negative: true }) as Fraction[]
    const atoms = [0b0001, 0b0010, 0b1100]
    assert.ok(measurability(atoms, f).holds)
    assert.equal(measurability([0b0011, 0b1100], f).holds, false)
    assert.deepEqual(canonical(f).map(({ set }) => set), [0b1100, 0b0010, 0b0001])
    const weights = read("a=1/2; b=inf; c=1,5", { infinite: true }) as Extended[]
    const result = integral(f, weights)
    assert.equal(extendedText(result.plus), "1")
    assert.equal(extendedText(result.minus), "3/2")
    assert.ok(result.total && result.total !== "∞" && result.total !== "−∞" && equals(result.total, fraction(-1, 2)))
    assert.equal(integral(f, read("a=inf, c=inf", { infinite: true })).total, null)
    assert.equal(integral(f, read("c=inf", { infinite: true })).total, "−∞")
  })

  test("errores de lectura", () => {
    for (const text of ["z=1", "a=1, a=2", "a", "a=x", "a=-1", "a=inf"]) assert.equal(parseValues(text, points).ok, false, text)
  })
})

suite("medida de Lebesgue en ℝ", () => {
  test("longitudes, puntos sueltos y no acotados", () => {
    same(lebesgueMeasure(line("(0, 1] U {3} U [4, 13/2)")), 7, 2)
    same(lebesgueMeasure(line("{1, 2, 3}")), 0)
    assert.equal(lebesgueMeasure(line("R \\ {0}")), null)
  })

  test("recubrimiento abierto con menos de ε de más y compacto con menos de ε de menos", () => {
    const set = line("(0, 1] U {3} U [4, 5)")
    const epsilon = fraction(1, 10)
    const cover = openCover(set, epsilon)!
    assert.ok(sign(sub(sub(cover.total, fraction(2)), epsilon)) < 0)
    const compact = innerCompact(set, epsilon)!
    assert.ok(sign(sub(compact.lost, epsilon)) < 0)
    assert.equal(compact.runs.length, 3)
    assert.equal(openCover(line("(0, inf)"), epsilon), null)
  })

  test("diádicos de (0, 1): disjuntos, con la clausura dentro y sumando casi 1", () => {
    const list = dyadicIntervals(line("(0, 1)"), 6)
    // Quedan fuera los dos intervalos pegados a los extremos: 2·2⁻⁶.
    same(dyadicTotal(list), 62, 64)
    const segments = list.map(({ order, j }) => [j / 2 ** order, (j + 1) / 2 ** order]).sort((a, b) => a[0] - b[0])
    segments.forEach(([low, high], i) => {
      assert.ok(low > 0 && high < 1)
      if (i > 0) assert.ok(low >= segments[i - 1][1])
    })
  })

  test("cuadrados diádicos: disjuntos, dentro del abierto y tendiendo al área", () => {
    for (const shape of Object.keys(PLANE_SHAPES) as PlaneShape[]) {
      const [few, many] = [dyadicSquares(shape, 3), dyadicSquares(shape, 6)]
      const area = PLANE_SHAPES[shape].area
      assert.ok(squaresArea(few) < squaresArea(many) && squaresArea(many) < area)
      assert.ok(area - squaresArea(many) < 0.16 * area, `${shape}: ${squaresArea(many)} de ${area}`)
      // Área por conteo de celdas del último orden: ninguna se cuenta dos veces.
      const cells = new Set<string>()
      let counted = 0
      for (const { order, i, j } of many) {
        const k = 2 ** (6 - order)
        for (let x = 0; x < k; x++) for (let y = 0; y < k; y++) cells.add(`${i * k + x}|${j * k + y}`)
        counted += k * k
      }
      assert.equal(cells.size, counted)
    }
  })
})

suite("conjuntos de Cantor", () => {
  test("ternario: 2ⁿ intervalos de longitud 3⁻ⁿ", () => {
    const steps = cantorSteps(fraction(1), 5)
    const last = steps[5]
    assert.equal(last.intervals.length, 32)
    for (const { low, high } of last.intervals) assert.ok(equals(sub(high, low), fraction(1, 243)))
    same(last.measure, 32, 243)
    same(cantorMeasure(fraction(1)), 0)
    assert.ok(equals(steps[1].intervals[0].high, fraction(1, 3)))
  })

  test("de medida positiva: 1 − α(1 − (2/3)ⁿ)", () => {
    const alpha = fraction(1, 2)
    const steps = cantorSteps(alpha, 6)
    for (const { step, measure, intervals } of steps) {
      assert.ok(Math.abs(toNumber(measure) - (1 - 0.5 * (1 - (2 / 3) ** step))) < 1e-12)
      const sum = intervals.reduce((total, { low, high }) => total + toNumber(sub(high, low)), 0)
      assert.ok(Math.abs(sum - toNumber(measure)) < 1e-12)
    }
    assert.ok(sign(sub(steps[0].removed, ZERO)) === 0)
  })

  test("pertenencia por el desarrollo en base 3, contra los pasos", () => {
    // 1/4 = 0,(02)₃ está aunque no sea extremo de ningún intervalo.
    assert.ok(ternary(fraction(1, 4)).inCantor)
    const last = cantorSteps(fraction(1), 7)[7].intervals
    for (let d = 1; d <= 27; d++) {
      for (let n = 0; n <= d; n++) {
        const x = fraction(n, d)
        const inside = last.some(({ low, high }) => sign(sub(x, low)) >= 0 && sign(sub(high, x)) >= 0)
        const report = ternary(x)
        // Con denominador ≤ 27, siete pasos bastan salvo coincidencias: estar en el conjunto implica estar en el paso.
        if (report.inCantor) assert.ok(inside, `${n}/${d}`)
        else if (report.digits.length <= 7) assert.ok(!inside, `${n}/${d}`)
      }
    }
  })
})
