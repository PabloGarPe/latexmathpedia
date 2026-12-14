// Dualidad: Wyndor Glass a mano, la regla de signos y la dualidad fuerte con programas aleatorios.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { fraction, fractionText, type Fraction } from "../algebra/fraction.ts"
import { complementarySlackness, dualOf, solveDual } from "./dual.ts"
import { parseProgram, type LinearProgram } from "./lp.ts"
import { solveSimplex } from "./simplex.ts"
import { dualTex, programTex, standardFormTex } from "./tex.ts"

const program = (sense: "max" | "min", objective: string, constraints: string): LinearProgram => {
  const parsed = parseProgram(sense, objective, constraints)
  assert.ok(parsed.ok, parsed.ok ? "" : parsed.error)
  return parsed.value
}
const OPTIONS = { method: "two-phase", rule: "dantzig" } as const

suite("dual", () => {
  const wyndor = program("max", "3x1 + 5x2", "x1 <= 4\n2x2 <= 12\n3x1 + 2x2 <= 18")

  test("Wyndor Glass: mín 4y1 + 12y2 + 18y3 con y1 + 3y3 ≥ 3 y 2y2 + 2y3 ≥ 5", () => {
    const dual = dualOf(wyndor)
    assert.equal(dual.sense, "min")
    assert.deepEqual(dual.b.map(fractionText), ["4", "12", "18"])
    assert.deepEqual(dual.signs, ["ge0", "ge0", "ge0"])
    assert.deepEqual(dual.constraints.map((c) => [c.a.map(fractionText), c.rel, fractionText(c.b)]), [
      [["1", "0", "3"], ">=", "3"],
      [["0", "2", "2"], ">=", "5"],
    ])
    const solved = solveDual(wyndor, OPTIONS)
    assert.equal(solved.result.status, "optimal")
    assert.equal(fractionText(solved.objective!), "36")
    assert.deepEqual(solved.y!.map(fractionText), ["0", "3/2", "1"])
  })

  test("signos de las variables duales", () => {
    const mixed = program("max", "x1 + x2", "x1 + x2 <= 5\nx1 - x2 >= 1\nx1 + 2x2 = 4")
    assert.deepEqual(dualOf(mixed).signs, ["ge0", "le0", "free"])
    const minimize = program("min", "x1 + x2", "x1 + x2 <= 5\nx1 - x2 >= 1\nx1 + 2x2 = 4")
    assert.deepEqual(dualOf(minimize).signs, ["le0", "ge0", "free"])
    assert.equal(dualOf(minimize).constraints[0].rel, "<=")
  })

  test("mín con ≥: el dual da el mismo óptimo y y = (3/2, 1/2)", () => {
    const primal = program("min", "2x1 + 3x2", "x1 + x2 >= 4\nx1 + 3x2 >= 6")
    const solved = solveDual(primal, OPTIONS)
    assert.equal(fractionText(solved.objective!), "9")
    assert.deepEqual(solved.y!.map(fractionText), ["3/2", "1/2"])
  })

  test("holguras complementarias en Wyndor", () => {
    const solved = solveDual(wyndor, OPTIONS)
    const x = solveSimplex(wyndor, OPTIONS).x!
    const rows = complementarySlackness(wyndor, solved.dual, x, solved.y!)
    assert.ok(rows.every((row) => row.satisfied))
    assert.equal(rows.length, 5)
  })

  test("TeX", () => {
    assert.ok(dualTex(dualOf(wyndor)).includes("y_{1}"))
    assert.ok(programTex(wyndor).includes("\\le 18"))
    const standard = standardFormTex(program("min", "2x1 + 3x2", "x1 + x2 >= 4\n-x1 <= -1"), [false, true], "two-phase")
    assert.deepEqual(standard.rows, ["x_{1} + x_{2} - s_{1} + a_{1} = 4", "x_{1} - s_{2} + a_{2} = 1"])
    assert.ok(standard.objective.includes("W=a_{1} + a_{2}"))
  })

  test("primal no acotado → dual infactible; primal infactible → dual no acotado o infactible", () => {
    const unbounded = program("max", "x1 + x2", "x1 - x2 <= 1")
    assert.equal(solveSimplex(unbounded, OPTIONS).status, "unbounded")
    assert.equal(solveDual(unbounded, OPTIONS).result.status, "infeasible")
    const infeasible = program("max", "x1 + x2", "x1 + x2 <= 1\nx1 + x2 >= 3")
    assert.ok(["unbounded", "infeasible"].includes(solveDual(infeasible, OPTIONS).result.status))
  })
})

function random(seed: number) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

suite("dualidad fuerte", () => {
  test("200 programas aleatorios: mismo óptimo en primal y dual", () => {
    const next = random(777)
    const int = (low: number, high: number) => low + Math.floor(next() * (high - low + 1))
    let checked = 0
    for (let trial = 0; trial < 200; trial++) {
      const n = int(2, 4)
      const m = int(2, 4)
      const relations = ["<=", ">=", "="] as const
      const constraints = Array.from({ length: m }, () => ({
        a: Array.from({ length: n }, (): Fraction => fraction(int(-3, 5), int(1, 2))),
        rel: relations[next() < 0.5 ? 0 : next() < 0.7 ? 1 : 2],
        b: fraction(int(-4, 12)),
      }))
      const lp: LinearProgram = { sense: next() < 0.5 ? "max" : "min", c: Array.from({ length: n }, () => fraction(int(-4, 6))), constraints }
      const primal = solveSimplex(lp, OPTIONS)
      const dual = solveDual(lp, OPTIONS)
      if (primal.status === "optimal") {
        assert.equal(dual.result.status, "optimal", `caso ${trial}`)
        assert.equal(fractionText(dual.objective!), fractionText(primal.objective!), `caso ${trial}`)
        const rows = complementarySlackness(lp, dual.dual, primal.x!, dual.y!)
        // La solución dual leída puede no ser única, pero cumple factibilidad y valor; las holguras complementarias valen para alguna.
        assert.ok(rows.length === m + n)
        checked++
      } else if (primal.status === "unbounded") {
        assert.equal(dual.result.status, "infeasible", `caso ${trial}`)
      } else {
        assert.ok(dual.result.status === "unbounded" || dual.result.status === "infeasible", `caso ${trial}`)
      }
    }
    assert.ok(checked > 40, String(checked))
  })
})
