// Pruebas de la lógica proposicional: lectura, tablas, clasificación, formas normales y consecuencia lógica.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { consequenceByTable, refute } from "./consequence.ts"
import {
  canonicalForm,
  classify,
  clauseText,
  evaluate,
  formulaText,
  formulaTex,
  normalForm,
  normalFormText,
  parseFormula,
  rowAssignment,
  truthTable,
  variablesOf,
  type Formula,
} from "./propositional.ts"

function parse(text: string): Formula {
  const result = parseFormula(text)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}

const resultColumn = (text: string) => {
  const table = truthTable(parse(text))
  return table.rows.map((row) => (row.values[row.values.length - 1] ? 1 : 0)).join("")
}

suite("lectura de fórmulas", () => {
  test("precedencia: ¬ > ∧ > ∨ > → > ↔", () => {
    assert.equal(formulaText(parse("p | q & r")), "p ∨ (q ∧ r)")
    assert.equal(formulaText(parse("(p | q) & r")), "(p ∨ q) ∧ r")
    assert.equal(formulaText(parse("!p & q")), "¬p ∧ q")
    assert.equal(formulaText(parse("!(p & q)")), "¬(p ∧ q)")
    // → asocia por la derecha: p → (q → r)
    assert.equal(formulaText(parse("p -> q -> r")), "p → (q → r)")
    assert.equal(formulaText(parse("p -> q <-> r")), "(p → q) ↔ r")
  })
  test("símbolos alternativos y constantes", () => {
    assert.equal(formulaText(parse("p ∧ q ∨ ¬r → ⊤")), "((p ∧ q) ∨ ¬r) → ⊤")
    assert.equal(formulaText(parse("p /\\ q \\/ r => 0")), "((p ∧ q) ∨ r) → ⊥")
    assert.equal(formulaTex(parse("p1 -> q")), "p_{1} \\to q")
  })
  test("errores", () => {
    for (const text of ["", "p &", "(p & q", "p & q)", "p q", "p $ q", "-> p"]) {
      assert.equal(parseFormula(text).ok, false, text)
    }
  })
  test("variables ordenadas", () => {
    assert.deepEqual(variablesOf(parse("r & (p -> q)")), ["p", "q", "r"])
  })
})

suite("tablas de verdad", () => {
  // Columnas de resultado calculadas a mano, de arriba abajo (pq = VV, VF, FV, FF).
  test("conectivas", () => {
    assert.equal(resultColumn("p & q"), "1000")
    assert.equal(resultColumn("p | q"), "1110")
    assert.equal(resultColumn("p -> q"), "1011")
    assert.equal(resultColumn("p <-> q"), "1001")
    assert.equal(resultColumn("!(p & q)"), "0111")
  })
  test("orden de las filas", () => {
    assert.deepEqual(rowAssignment(["p", "q"], 1), { p: true, q: false })
    assert.deepEqual(rowAssignment(["p", "q"], 3), { p: false, q: false })
  })
  test("clasificación", () => {
    const kind = (text: string) => {
      const table = truthTable(parse(text))
      return classify(table.rows.map((row) => row.values[row.values.length - 1]))
    }
    assert.equal(kind("(p -> q) & (q -> r) -> (p -> r)"), "tautology")
    assert.equal(kind("p | !p"), "tautology")
    assert.equal(kind("p & !p"), "contradiction")
    assert.equal(kind("p -> q"), "contingency")
    assert.equal(kind("(p -> q) <-> (!q -> !p)"), "tautology")
    assert.equal(kind("1"), "tautology")
  })
  test("columnas: las subfórmulas, sin repetir", () => {
    const table = truthTable(parse("(p & q) -> (p & q) | r"))
    assert.deepEqual(table.columns.map(formulaText), ["p ∧ q", "(p ∧ q) ∨ r", "(p ∧ q) → ((p ∧ q) ∨ r)"])
  })
})

suite("formas normales", () => {
  test("p ↔ q", () => {
    const f = parse("p <-> q")
    assert.equal(normalFormText(normalForm(f, "cnf")!, "cnf"), "(p ∨ ¬q) ∧ (¬p ∨ q)")
    assert.equal(normalFormText(normalForm(f, "dnf")!, "dnf"), "(p ∧ q) ∨ (¬p ∧ ¬q)")
  })
  test("forma canónica por la tabla", () => {
    const table = truthTable(parse("p -> q"))
    // Falsa solo en p = V, q = F: maxtérmino ¬p ∨ q. Verdadera en VV, FV, FF.
    assert.equal(normalFormText(canonicalForm(table, "cnf"), "cnf"), "¬p ∨ q")
    assert.equal(normalFormText(canonicalForm(table, "dnf"), "dnf"), "(p ∧ q) ∨ (¬p ∧ q) ∨ (¬p ∧ ¬q)")
  })
  test("constantes", () => {
    assert.equal(normalFormText(normalForm(parse("p | !p"), "cnf")!, "cnf"), "⊤")
    assert.equal(normalFormText(normalForm(parse("p & !p"), "dnf")!, "dnf"), "⊥")
    assert.equal(normalFormText(normalForm(parse("p & !p"), "cnf")!, "cnf"), "p ∧ ¬p")
  })
  test("absorción", () => {
    assert.equal(normalFormText(normalForm(parse("p & (p | q)"), "cnf")!, "cnf"), "p")
  })
  // Comprobación independiente: la forma normal obtenida vale lo mismo que la fórmula en todas las filas.
  test("FNC y FND equivalentes a la original", () => {
    const formulas = [
      "(p -> q) & (q -> r) -> (p -> r)",
      "!(p & q) <-> (!p | !q)",
      "(p <-> q) <-> r",
      "p & (q | r & !s) -> t | !p",
      "!(p -> (q -> r)) | (s <-> !t)",
      "(p | q) & (r | s) & (t | !p)",
    ]
    for (const text of formulas) {
      const f = parse(text)
      const variables = variablesOf(f)
      for (const kind of ["cnf", "dnf"] as const) {
        const sets = normalForm(f, kind)!
        for (let row = 0; row < 2 ** variables.length; row++) {
          const values = rowAssignment(variables, row)
          const holds = (literal: { name: string; negated: boolean }) => values[literal.name] !== literal.negated
          const result = kind === "cnf" ? sets.every((set) => set.some(holds)) : sets.some((set) => set.every(holds))
          assert.equal(result, evaluate(f, values), `${text} ${kind} fila ${row}`)
        }
      }
    }
  })
})

suite("consecuencia lógica por tablas", () => {
  const check = (premises: string[], conclusion: string) => {
    const result = consequenceByTable(premises.map(parse), parse(conclusion))
    assert.ok(result.ok)
    return result.value
  }
  test("modus ponens y modus tollens", () => {
    assert.equal(check(["p -> q", "p"], "q").holds, true)
    assert.equal(check(["p -> q", "!q"], "!p").holds, true)
  })
  test("falacias con contraejemplo", () => {
    const affirming = check(["p -> q", "q"], "p")
    assert.equal(affirming.holds, false)
    // Único contraejemplo: p = F, q = V (fila 2: VV, VF, FV, FF).
    assert.deepEqual(affirming.counterexamples, [2])
    assert.equal(check(["p -> q", "!p"], "!q").holds, false)
  })
  test("silogismo disyuntivo y resolución", () => {
    assert.equal(check(["p | q", "!p"], "q").holds, true)
    assert.equal(check(["p | q", "!p | r"], "q | r").holds, true)
  })
  test("premisas contradictorias implican todo", () => {
    const result = check(["p", "!p"], "q")
    assert.equal(result.holds, true)
    assert.deepEqual(result.models, [])
  })
})

suite("consecuencia lógica por resolución", () => {
  const entails = (premises: string[], conclusion: string) => {
    const result = refute(premises.map(parse), parse(conclusion))
    assert.ok(result.ok)
    return result.value
  }
  test("modus ponens: refutación con cláusula vacía", () => {
    const result = entails(["p -> q", "p"], "q")
    assert.equal(result.entails, true)
    assert.deepEqual(result.initial.map((entry) => clauseText(entry.clause)), ["{¬p, q}", "{p}", "{¬q}"])
    assert.ok(result.proof && result.proof[result.proof.length - 1].clause.length === 0)
  })
  test("no consecuencia: saturación sin ☐", () => {
    assert.equal(entails(["p -> q", "q"], "p").entails, false)
  })
  test("la refutación solo usa cláusulas de las que depende ☐", () => {
    const result = entails(["p | q", "!p | r", "s | t"], "q | r")
    assert.equal(result.entails, true)
    assert.ok(result.proof!.every((entry) => entry.origin.kind !== "premise" || entry.origin.index !== 3))
  })
  // Contraste independiente: la resolución y la tabla de verdad coinciden en una batería de casos.
  test("coincide con las tablas", () => {
    const cases: [string[], string][] = [
      [["p -> q", "q -> r"], "p -> r"],
      [["p -> q", "r -> s", "p | r"], "q | s"],
      [["p -> q", "r -> s", "!q | !s"], "!p | !r"],
      [["p <-> q", "q <-> r"], "p <-> r"],
      [["p -> (q & r)", "!r"], "!p"],
      [["p & q -> r"], "p -> (q -> r)"],
      [["p | q", "r"], "p & r"],
      [["p -> q", "!q -> r"], "p | r"],
      [["(p | q) & !(p & q)", "q -> r"], "p | r"],
      [["p", "p -> q", "q -> !p"], "r"],
      [["s -> (p & q)", "!s -> r", "!p"], "r"],
      [[], "p | !p"],
      [[], "p"],
    ]
    for (const [premises, conclusion] of cases) {
      const table = consequenceByTable(premises.map(parse), parse(conclusion))
      assert.ok(table.ok)
      const refutation = refute(premises.map(parse), parse(conclusion))
      assert.ok(refutation.ok)
      assert.equal(refutation.value.entails, table.value.holds, `${premises.join(", ")} ⊨ ${conclusion}`)
    }
  })
})
