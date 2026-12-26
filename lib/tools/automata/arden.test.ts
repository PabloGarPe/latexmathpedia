// Pruebas de la regla de Arden: el resultado debe reconocer el mismo lenguaje que el autómata.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { ardenSolve, equationText } from "./arden.ts"
import { parseAutomaton, run, type Automaton } from "./fa.ts"
import { regexText, stateElimination } from "./regex.ts"

function build(transitions: string, start: string, accepting: string): Automaton {
  const result = parseAutomaton(transitions, start, accepting)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}
function words(alphabet: string[], maxLength: number): string[] {
  let level = [""]
  const all = [""]
  for (let length = 1; length <= maxLength; length++) {
    level = level.flatMap((word) => alphabet.map((symbol) => word + symbol))
    all.push(...level)
  }
  return all
}
// ER de JavaScript equivalente (+ → |, ε → grupo vacío, ∅ → clase vacía).
function toJs(text: string): RegExp {
  const source = text.replace(/\+/g, "|").replace(/ε/g, "(?:)").replace(/∅/g, "[]")
  return new RegExp(`^(?:${source})$`)
}

suite("regla de Arden", () => {
  test("número par de aes", () => {
    const dfa = build("e, a -> o\ne, b -> e\no, a -> e\no, b -> o", "e", "e")
    const { regex } = ardenSolve(dfa)
    for (const word of words(["a", "b"], 9)) assert.equal(toJs(regexText(regex)).test(word), run(dfa, word).accepted, `${regexText(regex)} con «${word}»`)
  })
  test("sistema de partida con sus ecuaciones", () => {
    const dfa = build("e, a -> o\ne, b -> e\no, a -> e\no, b -> o", "e", "e")
    const first = ardenSolve(dfa).steps[0].equations.map(equationText)
    assert.deepEqual(first, ["X_e = a·X_o + b·X_e + ε", "X_o = a·X_e + b·X_o"])
  })
  test("coincide con el autómata y con la eliminación de estados en una batería", () => {
    const automata = [
      build("q0, a -> q1\nq1, b -> q0", "q0", "q0"),
      build("q0, a -> q0, q1\nq0, b -> q0\nq1, b -> q2", "q0", "q2"),
      build("q0, a -> q1\nq0, b -> q2\nq1, a -> q1\nq1, b -> q2\nq2, a -> q2\nq2, b -> q2", "q0", "q1"),
      build("s, ε -> p, q\np, a -> p\nq, b -> q", "s", "p, q"),
      build("q0, a -> q1\nq1, a -> q0\nq1, b -> q1\nq0, b -> q0", "q0", "q0"),
      build("q0, a -> q1", "q0", "q0, q1"),
      build("q0, a -> q1\nq1, b -> q2\nq2, a -> q1\nq2, b -> q0", "q0", "q2"),
    ]
    for (const automaton of automata) {
      const { regex } = ardenSolve(automaton)
      const arden = toJs(regexText(regex))
      const elimination = toJs(regexText(stateElimination(automaton).regex))
      for (const word of words(["a", "b"], 8)) {
        assert.equal(arden.test(word), run(automaton, word).accepted, `${regexText(regex)} con «${word}»`)
        assert.equal(arden.test(word), elimination.test(word))
      }
    }
  })
  test("lenguaje vacío si no se llega a ningún estado de aceptación", () => {
    const { regex } = ardenSolve(build("q0, a -> q1", "q0", "q2"))
    assert.equal(regex.t, "empty")
  })
  test("los pasos van quitando una incógnita cada vez", () => {
    const dfa = build("q0, a -> q1\nq1, b -> q2\nq2, a -> q1\nq2, b -> q0", "q0", "q2")
    const { steps } = ardenSolve(dfa)
    assert.deepEqual(steps.map((step) => step.equations.length), [3, 2, 1, 1])
  })
})
