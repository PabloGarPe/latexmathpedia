// Pruebas de los autómatas finitos: lectura, simulación, clausura ε y construcción de subconjuntos.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { dfaAccepts, epsilonClosure, move, parseAutomaton, run, toDfa, type Automaton } from "./fa.ts"

function build(transitions: string, start: string, accepting: string): Automaton {
  const result = parseAutomaton(transitions, start, accepting)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}

// Palabras sobre {a, b} que terminan en «ab».
const ENDS_IN_AB = build("q0, a -> q0, q1\nq0, b -> q0\nq1, b -> q2", "q0", "q2")

function words(alphabet: string[], maxLength: number): string[] {
  let level = [""]
  const all = [""]
  for (let length = 1; length <= maxLength; length++) {
    level = level.flatMap((word) => alphabet.map((symbol) => word + symbol))
    all.push(...level)
  }
  return all
}

suite("Lectura del autómata", () => {
  test("estados, alfabeto y tipo", () => {
    assert.deepEqual(ENDS_IN_AB.states, ["q0", "q1", "q2"])
    assert.deepEqual(ENDS_IN_AB.alphabet, ["a", "b"])
    assert.equal(ENDS_IN_AB.deterministic, false)
    assert.equal(ENDS_IN_AB.hasEpsilon, false)
    const dfa = build("s0 a -> s1\ns1 a -> s0\ns0 b -> s0", "s0", "s1")
    assert.equal(dfa.deterministic, true)
  })
  test("formatos admitidos, comentarios y símbolos ε", () => {
    const a = build("# comentario\n\nq0, ε -> q1\nq1 a -> q2 ; q3\nq2,b→q0\n", "q0", "{q2, q3}")
    assert.equal(a.hasEpsilon, true)
    assert.deepEqual(a.states, ["q0", "q1", "q2", "q3"])
    assert.deepEqual(a.accepting, ["q2", "q3"])
    assert.equal(a.transitions.filter((t) => t.from === "q1").length, 2)
    assert.equal(build("q0 eps -> q1", "q0", "q1").hasEpsilon, true)
  })
  test("errores", () => {
    for (const [text, start, accepting, part] of [
      ["q0 a q1", "q0", "q1", "formato"],
      ["q0 -> q1", "q0", "q1", "origen y el símbolo"],
      ["q0, ab -> q1", "q0", "q1", "un solo carácter"],
      ["q0, a ->", "q0", "q1", "destino"],
      ["q0, a -> q1", "", "q1", "estado inicial"],
      ["q0, a -> q1", "q0 q1", "q1", "uno solo"],
    ] as const) {
      const result = parseAutomaton(text, start, accepting)
      assert.ok(!result.ok && result.error.includes(part), `${text}: ${JSON.stringify(result)}`)
    }
  })
})

suite("Simulación", () => {
  test("paso a paso en un AFND", () => {
    const result = run(ENDS_IN_AB, "aab")
    assert.deepEqual(result.steps.map((step) => step.states), [["q0"], ["q0", "q1"], ["q0", "q1"], ["q0", "q2"]])
    assert.equal(result.accepted, true)
    assert.equal(run(ENDS_IN_AB, "aba").accepted, false)
    assert.equal(run(ENDS_IN_AB, "").accepted, false)
  })
  test("símbolos fuera del alfabeto dejan el autómata sin estados", () => {
    const result = run(ENDS_IN_AB, "acb")
    assert.deepEqual(result.steps[2].states, [])
    assert.equal(result.accepted, false)
  })
  test("clausura ε y palabra vacía", () => {
    const a = build("q0, ε -> q1\nq1, ε -> q2\nq2, a -> q3\nq3, ε -> q0", "q0", "q2")
    assert.deepEqual(epsilonClosure(a, ["q0"]), ["q0", "q1", "q2"])
    assert.deepEqual(move(a, ["q0", "q1", "q2"], "a"), ["q3"])
    assert.equal(run(a, "").accepted, true)
    assert.deepEqual(run(a, "a").steps[1].states, ["q0", "q1", "q2", "q3"])
    assert.equal(run(a, "aa").accepted, true)
  })
})

suite("AFND → AFD", () => {
  test("construcción de subconjuntos de «termina en ab»", () => {
    const result = toDfa(ENDS_IN_AB)
    assert.ok(result.ok)
    const dfa = result.value
    assert.deepEqual(dfa.states.map((state) => state.name), ["{q0}", "{q0,q1}", "{q0,q2}"])
    assert.deepEqual(dfa.delta["{q0}"], { a: "{q0,q1}", b: "{q0}" })
    assert.deepEqual(dfa.delta["{q0,q1}"], { a: "{q0,q1}", b: "{q0,q2}" })
    assert.deepEqual(dfa.delta["{q0,q2}"], { a: "{q0,q1}", b: "{q0}" })
    assert.deepEqual(dfa.states.filter((state) => state.accepting).map((state) => state.name), ["{q0,q2}"])
  })
  test("incluye el estado vacío cuando se alcanza", () => {
    const a = build("q0, a -> q1", "q0", "q1")
    const result = toDfa(a)
    assert.ok(result.ok)
    assert.deepEqual(result.value.states.map((state) => state.name), ["{q0}", "{q1}", "∅"])
    assert.equal(result.value.delta["∅"].a, "∅")
  })
  test("el AFD y el AFND aceptan las mismas palabras (con ε también)", () => {
    const withEpsilon = build("q0, ε -> q1, q3\nq1, a -> q2\nq2, ε -> q1\nq3, b -> q3\nq3, a -> q0", "q0", "q2, q3")
    for (const nfa of [ENDS_IN_AB, withEpsilon]) {
      const result = toDfa(nfa)
      assert.ok(result.ok)
      for (const word of words(nfa.alphabet, 7)) assert.equal(dfaAccepts(result.value, word), run(nfa, word).accepted, `«${word}»`)
    }
  })
  test("el tamaño explosivo se corta", () => {
    // «el símbolo a, n posiciones antes del final»: el AFD tiene 2ⁿ estados.
    const n = 10
    const lines = ["q0, a -> q0, q1", "q0, b -> q0", ...Array.from({ length: n }, (_, i) => `q${i + 1}, a -> q${i + 2}\nq${i + 1}, b -> q${i + 2}`)]
    const big = build(lines.join("\n"), "q0", `q${n + 1}`)
    const result = toDfa(big)
    assert.equal(result.ok, false)
  })
})
