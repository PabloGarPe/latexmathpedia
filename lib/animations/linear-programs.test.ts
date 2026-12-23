import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { fraction, toNumber } from "../tools/algebra/fraction.ts"
import { basicSolutions, standardForm } from "../tools/optimization/basic-solutions.ts"
import type { LinearProgram } from "../tools/optimization/lp.ts"
import { solveSimplex } from "../tools/optimization/simplex.ts"
import { above, amountsFor, COLUMNS, cornersOf, costRange, crossing, edgeStep, fractionText, holding, inCone, isInside, levelCut, lowest, mixOf, NEED, OPEN_ROWS, pairsOf, PRICED, PUSHED, regionOf, rowsFor, SYSTEMS, valueOf, variablesAt, WEDGE, type Row, type Vec } from "./linear-programs.ts"

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-7, `${a} ≠ ${b}`)
const program = (c: Vec, rows: Row[]): LinearProgram => ({ sense: "min", c: c.map((v) => fraction(v)), constraints: rows.map(({ a, b }) => ({ a: a.map((v) => fraction(v)), rel: "<=", b: fraction(b) })) })
const solved = (c: Vec, rows: Row[]) => solveSimplex(program(c, rows), { method: "two-phase", rule: "bland" })
const grid = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const area = (polygon: Vec[]) => polygon.reduce((sum, [x, y], i) => sum + (x * polygon[(i + 1) % polygon.length][1] - polygon[(i + 1) % polygon.length][0] * y) / 2, 0)

describe("empujar la recta", () => {
  it("el ejemplo de los apuntes acaba en (4/3, 14/3)", () => {
    const best = lowest(PUSHED.c, cornersOf(PUSHED.rows))
    assert.equal(best.corners.length, 1)
    assert.deepEqual(best.corners[0].at.map(fractionText), ["4/3", "14/3"])
    assert.equal(fractionText(best.value), "−46/3")
  })
  it("el mejor vértice es el óptimo del símplex en cualquier dirección", () => {
    for (const a of grid(-4, 4)) for (const b of grid(-4, 4)) near(lowest([a, b], cornersOf(PUSHED.rows)).value, toNumber(solved([a, b], PUSHED.rows).objective!))
  })
  it("hay empate si se empuja contra una arista de frente", () => {
    for (const { a } of PUSHED.rows) assert.equal(lowest([-a[0], -a[1]], cornersOf(PUSHED.rows)).corners.length, 2)
  })
  it("sin la primera restricción no hay mínimo, pero hacia el otro lado sí", () => {
    assert.equal(solved(PUSHED.c, OPEN_ROWS).status, "unbounded")
    assert.equal(solved([1, 3], OPEN_ROWS).status, "optimal")
  })
  it("la región es el polígono de sus vértices", () => {
    near(area(regionOf(PUSHED.rows, [9, 9])), 18 - (2 * (4 / 3)) / 2)
    for (const { at } of cornersOf(PUSHED.rows)) assert.ok(regionOf(PUSHED.rows, [9, 9]).some((p) => Math.hypot(p[0] - at[0], p[1] - at[1]) < 1e-7))
  })
  it("la recta corta la región hasta el óptimo y después ya no", () => {
    const region = regionOf(PUSHED.rows, [9, 9])
    assert.equal(levelCut(region, PUSHED.c, -15.4), null)
    const [p, q] = levelCut(region, PUSHED.c, -46 / 3)!
    near(Math.hypot(p[0] - q[0], p[1] - q[1]), 0)
    for (const z of [0, -3, -9, -13, -15]) for (const end of levelCut(region, PUSHED.c, z)!) {
      near(valueOf(PUSHED.c, end), z)
      assert.ok(isInside(PUSHED.rows, end))
    }
    assert.deepEqual(levelCut(region, [-1, -1], -6)!.flat().map(fractionText).sort(), ["0", "14/3", "4/3", "6"])
  })
  it("la cuña de los apuntes solo llega a la altura 7/3", () => {
    const problem = (k: number) => solveSimplex({ ...program([-2, 3], WEDGE), constraints: [...program([-2, 3], WEDGE).constraints, { a: [fraction(0), fraction(1)], rel: ">=", b: fraction(Math.round(k * 300), 300) }] }, { method: "two-phase", rule: "bland" }).status
    for (const k of [0, 1, 2, 7 / 3]) assert.notEqual(problem(k), "infeasible")
    for (const k of [2.35, 3, 4]) {
      assert.equal(problem(k), "infeasible")
      assert.equal(regionOf([...WEDGE, above(k)], [9, 9]).length, 0)
    }
    assert.deepEqual(crossing(WEDGE, [2, 3])?.map(fractionText), ["8/3", "7/3"])
  })
})

describe("el símplex por las aristas", () => {
  it("cada paso va de un vértice a otro y z cambia lo que dice el coste reducido", () => {
    for (const { zeros, at } of cornersOf(PUSHED.rows)) for (const entering of zeros) {
      const step = edgeStep(PUSHED.rows, PUSHED.c, zeros, entering)
      const end = crossing(PUSHED.rows, step.zeros)!
      assert.ok(isInside(PUSHED.rows, end))
      near(valueOf(PUSHED.c, end), valueOf(PUSHED.c, at) + step.rate * step.reach)
      near(variablesAt(PUSHED.rows, end)[entering], step.reach)
    }
  })
  it("sin costes reducidos negativos se está en el óptimo, y solo ahí", () => {
    for (const a of grid(-3, 3)) for (const b of grid(-3, 3)) {
      const c: Vec = [a + 0.1, b + 0.23]
      const best = lowest(c, cornersOf(PUSHED.rows)).value
      for (const { zeros, at } of cornersOf(PUSHED.rows)) assert.equal(zeros.every((j) => edgeStep(PUSHED.rows, c, zeros, j).rate >= 0), Math.abs(valueOf(c, at) - best) < 1e-7)
    }
  })
})

describe("espacio de requerimientos", () => {
  it("b está en el cono si y solo si el sistema tiene solución", () => {
    for (const x of grid(-6, 6)) for (const y of grid(-6, 6)) {
      const feasible = solved([0, 0], rowsFor([x, y])).status !== "infeasible"
      assert.equal(inCone(COLUMNS, [x, y]), feasible, `${x},${y}`)
      assert.equal(regionOf(rowsFor([x, y]), [9, 9]).length > 0, feasible)
    }
    assert.ok(inCone(COLUMNS, SYSTEMS.uno))
    assert.ok(!inCone(COLUMNS, SYSTEMS.dos))
  })
  it("las parejas que encierran b son las soluciones básicas factibles", () => {
    const exact = basicSolutions(standardForm(program([0, 0], rowsFor(SYSTEMS.uno))))
    assert.ok("solutions" in exact)
    assert.deepEqual(holding(COLUMNS, SYSTEMS.uno), exact.solutions.filter((s) => s.feasible).map((s) => s.basis))
    for (const { basis: [i, j], point, x } of exact.solutions) {
      const amounts = amountsFor(COLUMNS[i], COLUMNS[j], SYSTEMS.uno)!
      near(amounts[0], toNumber(x[i]))
      near(amounts[1], toNumber(x[j]))
      const zeros = grid(0, 3).filter((k) => k !== i && k !== j) as [number, number]
      crossing(rowsFor(SYSTEMS.uno), zeros)!.forEach((value, k) => near(value, toNumber(point[k])))
      const all = grid(0, 3).map((k) => (k === i ? amounts[0] : k === j ? amounts[1] : 0))
      mixOf(COLUMNS, all).forEach((value, k) => near(value, SYSTEMS.uno[k]))
    }
    assert.equal(pairsOf(4).length, exact.solutions.length)
  })
  it("el corte del cono con coste da el mínimo", () => {
    assert.deepEqual(costRange("menor"), [-4, 0])
    assert.deepEqual(costRange("mayor"), [-Infinity, -3])
    for (const id of ["menor", "mayor"] as const) for (const z of grid(-20, 5)) assert.equal(inCone(PRICED[id], [z, NEED]), z >= costRange(id)[0] && z <= costRange(id)[1], `${id} ${z}`)
    near(toNumber(solved([-2, -3], [{ a: [1, 2], b: 2 }]).objective!), -4)
  })
})
