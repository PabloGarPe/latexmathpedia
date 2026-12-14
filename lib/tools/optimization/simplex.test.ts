// Símplex: valores de referencia a mano (libros de texto) y contraste con una enumeración independiente de
// todas las soluciones básicas factibles, resuelta con fracciones exactas.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { fraction, fractionText, ZERO, ONE, type Fraction, sub, mul, div, isZero, sign, add } from "../algebra/fraction.ts"
import { parseProgram, type LinearProgram } from "./lp.ts"
import { solveSimplex, type SimplexOptions } from "./simplex.ts"

const program = (sense: "max" | "min", objective: string, constraints: string): LinearProgram => {
  const parsed = parseProgram(sense, objective, constraints)
  assert.ok(parsed.ok, parsed.ok ? "" : parsed.error)
  return parsed.value
}
const OPTIONS: SimplexOptions[] = [
  { method: "two-phase", rule: "dantzig" },
  { method: "big-m", rule: "dantzig" },
  { method: "two-phase", rule: "bland" },
  { method: "big-m", rule: "bland" },
]
const texts = (values: Fraction[] | null) => (values ? values.map(fractionText) : null)

suite("lectura del programa", () => {
  test("restricciones con variables en los dos lados y fracciones", () => {
    const lp = program("max", "3x1 + 1/2 x2", "x1 + 2x2 <= 8\n2x1 >= x2 + 1\n x1 = 0,5")
    assert.deepEqual(lp.c.map(fractionText), ["3", "1/2"])
    assert.deepEqual(lp.constraints.map((c) => [c.a.map(fractionText), c.rel, fractionText(c.b)]), [
      [["1", "2"], "<=", "8"],
      [["2", "-1"], ">=", "1"],
      [["1", "0"], "=", "1/2"],
    ])
  })
  test("errores", () => {
    for (const [objective, constraints] of [["3x1 + w", "x1 <= 1"], ["x1", "x1 + x2"], ["x1", "x1 <= 1 <= 2"], ["x1", ""], ["x1 + 3", "x1 <= 1"], ["", "x1<=1"], ["x1", "x1 x2 <= 3"]]) {
      assert.equal(parseProgram("max", objective, constraints).ok, false, `${objective} / ${constraints}`)
    }
  })
  test("alias x, y, z y variables sin mencionar", () => {
    const lp = program("max", "x + y", "x + 2y <= 4\nx4 <= 1")
    assert.equal(lp.c.length, 4)
  })
})

suite("símplex con valores conocidos", () => {
  test("Wyndor Glass (Hillier-Lieberman): máx 3x1+5x2 → (2, 6), z = 36", () => {
    const lp = program("max", "3x1 + 5x2", "x1 <= 4\n2x2 <= 12\n3x1 + 2x2 <= 18")
    const result = solveSimplex(lp, OPTIONS[0])
    assert.equal(result.status, "optimal")
    assert.equal(result.method, "simple")
    assert.deepEqual(texts(result.x), ["2", "6"])
    assert.equal(fractionText(result.objective!), "36")
    assert.equal(result.pivots, 2)
    assert.deepEqual(texts(result.slacks.filter((s): s is Fraction => s !== null)), ["2", "0", "0"])
  })

  test("minimizar con ≥: mín 2x1+3x2 → (3, 1), z = 9, con dos fases y con Big M", () => {
    const lp = program("min", "2x1 + 3x2", "x1 + x2 >= 4\nx1 + 3x2 >= 6")
    for (const options of OPTIONS) {
      const result = solveSimplex(lp, options)
      assert.equal(result.status, "optimal", JSON.stringify(options))
      assert.deepEqual(texts(result.x), ["3", "1"])
      assert.equal(fractionText(result.objective!), "9")
      assert.equal(result.method, options.method)
    }
  })

  test("fase 1: la primera tabla tiene W = suma de las artificiales", () => {
    const lp = program("min", "2x1 + 3x2", "x1 + x2 >= 4\nx1 + 3x2 >= 6")
    const result = solveSimplex(lp, OPTIONS[0])
    const first = result.steps[0]
    assert.equal(first.phase, 1)
    assert.equal(first.valueName, "W")
    assert.equal(fractionText(first.value.k), "10")
    assert.ok(result.steps.some((step) => step.phase === 2))
    assert.ok(!result.steps.filter((step) => step.phase === 2).some((step) => step.columns.some((name) => name.startsWith("a"))))
  })

  test("Big M: la primera tabla lleva M en los costes reducidos", () => {
    const lp = program("min", "2x1 + 3x2", "x1 + x2 >= 4\nx1 + 3x2 >= 6")
    const first = solveSimplex(lp, OPTIONS[1]).steps[0]
    assert.equal(first.phase, 0)
    assert.equal(fractionText(first.reduced[0].m), "-2")
  })

  test("no acotado", () => {
    const result = solveSimplex(program("max", "x1 + x2", "x1 - x2 <= 1"), OPTIONS[0])
    assert.equal(result.status, "unbounded")
    assert.equal(result.unboundedVariable, "x2")
  })

  test("infeasible, con las dos fases y con Big M", () => {
    for (const options of OPTIONS) {
      assert.equal(solveSimplex(program("max", "x1 + x2", "x1 + x2 <= 1\nx1 + x2 >= 3"), options).status, "infeasible", JSON.stringify(options))
    }
  })

  test("óptimos múltiples: la función es paralela a la restricción x1 + 2x2 ≤ 8", () => {
    const result = solveSimplex(program("max", "2x1 + 4x2", "x1 + 2x2 <= 8\nx1 <= 6"), OPTIONS[0])
    assert.equal(result.status, "optimal")
    assert.equal(fractionText(result.objective!), "16")
    assert.ok(result.alternative && !result.alternative.ray)
    const a = texts(result.x)!.join()
    const b = texts(result.alternative!.x)!.join()
    assert.notEqual(a, b)
    // Las dos soluciones están sobre x1 + 2x2 = 8.
    for (const x of [result.x!, result.alternative!.x]) assert.equal(fractionText(add(x[0], mul(fraction(2), x[1]))), "8")
  })

  test("óptimo repetido a lo largo de una semirrecta", () => {
    const result = solveSimplex(program("max", "x1 - x2", "x1 - x2 <= 2"), OPTIONS[0])
    assert.equal(result.status, "optimal")
    assert.equal(fractionText(result.objective!), "2")
    assert.ok(result.alternative?.ray)
  })

  test("igualdad con b negativa: se multiplica la fila por −1", () => {
    const result = solveSimplex(program("min", "x1 + x2", "-x1 - x2 = -4\nx1 <= 3"), OPTIONS[0])
    assert.equal(result.status, "optimal")
    assert.deepEqual(result.flipped, [true, false])
    assert.equal(fractionText(result.objective!), "4")
  })

  test("restricción redundante en la fase 1 (dos veces la misma igualdad)", () => {
    const lp = program("max", "x1 + 2x2", "x1 + x2 = 4\n2x1 + 2x2 = 8\nx1 <= 3")
    const result = solveSimplex(lp, OPTIONS[0])
    assert.equal(result.status, "optimal")
    assert.equal(fractionText(result.objective!), "8")
    assert.equal(result.redundantRows.length, 1)
    assert.equal(solveSimplex(lp, OPTIONS[1]).status, "optimal")
  })

  test("degeneración: un cociente en empate avisa", () => {
    // Dos filas empatan en la primera iteración: la solución es degenerada.
    const result = solveSimplex(program("max", "3x1 + 2x2", "x1 + x2 <= 4\n2x1 + x2 <= 4\nx1 <= 3"), OPTIONS[0])
    assert.equal(result.status, "optimal")
    assert.equal(fractionText(result.objective!), "8")
    assert.ok(result.steps.some((step) => step.notes.some((note) => note.startsWith("Empate"))))
    assert.ok(result.degenerateAtEnd.length > 0)
  })

  test("ejemplo de Beale: con Dantzig cicla, con Bland llega a 5/4", () => {
    const lp = program("max", "3/4 x1 - 20 x2 + 1/2 x3 - 6 x4", "1/4 x1 - 8 x2 - x3 + 9 x4 <= 0\n1/2 x1 - 12 x2 - 1/2 x3 + 3 x4 <= 0\nx3 <= 1")
    assert.equal(solveSimplex(lp, { method: "two-phase", rule: "dantzig" }).status, "cycling")
    const bland = solveSimplex(lp, { method: "two-phase", rule: "bland" })
    assert.equal(bland.status, "optimal")
    assert.equal(fractionText(bland.objective!), "5/4")
  })
})

// ---- Enumeración independiente de las soluciones básicas ----

function solveSquare(matrix: Fraction[][], rhs: Fraction[]): Fraction[] | null {
  const size = rhs.length
  const a = matrix.map((row, i) => [...row, rhs[i]])
  for (let col = 0; col < size; col++) {
    let pivot = col
    while (pivot < size && isZero(a[pivot][col])) pivot++
    if (pivot === size) return null
    ;[a[col], a[pivot]] = [a[pivot], a[col]]
    a[col] = a[col].map((value) => div(value, a[col][col]))
    for (let i = 0; i < size; i++) {
      if (i !== col && !isZero(a[i][col])) {
        const factor = a[i][col]
        a[i] = a[i].map((value, j) => sub(value, mul(factor, a[col][j])))
      }
    }
  }
  return a.map((row) => row[size])
}

// Mejor valor entre todas las soluciones básicas factibles (el problema está acotado por construcción).
function bruteForce(lp: LinearProgram): Fraction | null {
  const n = lp.c.length
  const m = lp.constraints.length
  const slackOf: number[] = []
  let total = n
  lp.constraints.forEach((constraint, i) => {
    slackOf[i] = constraint.rel === "=" ? -1 : total++
  })
  const columns = Array.from({ length: total }, (_, j) => lp.constraints.map((constraint, i) => (j < n ? constraint.a[j] : slackOf[i] === j ? (constraint.rel === "<=" ? ONE : fraction(-1)) : ZERO)))
  const rhs = lp.constraints.map((constraint) => constraint.b)
  let best: Fraction | null = null
  const choose = (start: number, picked: number[]) => {
    if (picked.length === m) {
      const x = solveSquare(
        Array.from({ length: m }, (_, i) => picked.map((j) => columns[j][i])),
        rhs,
      )
      if (!x || x.some((value) => sign(value) < 0)) return
      let value = ZERO
      picked.forEach((j, k) => {
        if (j < n) value = add(value, mul(lp.c[j], x[k]))
      })
      if (best === null || (lp.sense === "max" ? sign(sub(value, best)) > 0 : sign(sub(value, best)) < 0)) best = value
      return
    }
    for (let j = start; j < total; j++) choose(j + 1, [...picked, j])
  }
  choose(0, [])
  return best
}

// Generador pseudoaleatorio con semilla (para que los casos sean los mismos siempre).
function random(seed: number) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

suite("símplex frente a la enumeración de soluciones básicas", () => {
  test("160 programas aleatorios, con las cuatro combinaciones de método y regla", () => {
    const next = random(12345)
    const int = (low: number, high: number) => low + Math.floor(next() * (high - low + 1))
    let optimal = 0
    let infeasible = 0
    for (let trial = 0; trial < 160; trial++) {
      const n = int(2, 4)
      const m = int(2, 4)
      const sense = next() < 0.5 ? "max" : "min"
      const relations = ["<=", ">=", "="] as const
      const constraints = Array.from({ length: m }, () => ({
        a: Array.from({ length: n }, () => fraction(int(-3, 5), int(1, 2))),
        rel: relations[next() < 0.6 ? 0 : next() < 0.7 ? 1 : 2],
        b: fraction(int(-4, 12)),
      }))
      // Acotado: la suma de las variables no pasa de 20.
      constraints.push({ a: Array.from({ length: n }, () => ONE), rel: "<=", b: fraction(20) })
      const lp: LinearProgram = { sense, c: Array.from({ length: n }, () => fraction(int(-4, 6))), constraints }
      const expected = bruteForce(lp)
      for (const options of OPTIONS) {
        const result = solveSimplex(lp, options)
        if (expected === null) {
          assert.equal(result.status, "infeasible", `caso ${trial} ${JSON.stringify(options)}`)
        } else {
          assert.equal(result.status, "optimal", `caso ${trial} ${JSON.stringify(options)}`)
          assert.equal(fractionText(result.objective!), fractionText(expected), `caso ${trial} ${JSON.stringify(options)}`)
          // La solución cumple las restricciones y da ese valor.
          const x = result.x!
          assert.ok(x.every((value) => sign(value) >= 0))
          let value = ZERO
          x.forEach((xj, j) => (value = add(value, mul(lp.c[j], xj))))
          assert.equal(fractionText(value), fractionText(expected))
          for (const constraint of lp.constraints) {
            let lhs = ZERO
            x.forEach((xj, j) => (lhs = add(lhs, mul(constraint.a[j], xj))))
            const gap = sign(sub(lhs, constraint.b))
            assert.ok(constraint.rel === "<=" ? gap <= 0 : constraint.rel === ">=" ? gap >= 0 : gap === 0, `caso ${trial} restricción`)
          }
        }
      }
      if (expected === null) infeasible++
      else optimal++
    }
    // Que el generador de verdad cubra las dos situaciones.
    assert.ok(optimal > 30 && infeasible > 10, `${optimal} óptimos, ${infeasible} infactibles`)
  })
})
