// Pruebas de la minimización, la equivalencia, Thompson y la eliminación de estados.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { acceptsWord, compareDfas, minimizeDfa, reachableStates, toCompleteDfa, type CompleteDfa } from "./dfa.ts"
import { parseAutomaton, run, type Automaton } from "./fa.ts"
import { parseRegex, regexText, stateElimination, thompson, type Regex } from "./regex.ts"

function build(transitions: string, start: string, accepting: string): Automaton {
  const result = parseAutomaton(transitions, start, accepting)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}
function complete(automaton: Automaton, alphabet?: string[]): CompleteDfa {
  const result = toCompleteDfa(automaton, alphabet)
  assert.ok(result.ok)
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
function regex(text: string): Regex {
  const result = parseRegex(text)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}
// Expresión regular de JavaScript equivalente (la unión + pasa a |, ε a un grupo vacío y ∅ a una clase vacía).
const toJs = (text: string) => new RegExp(`^(?:${text.replace(/\+/g, "|").replace(/ε/g, "(?:)").replace(/∅/g, "[]")})$`)

// Palabras con un número par de aes, con cada estado duplicado: el mínimo tiene 2 estados (comprobado a mano).
const DUPLICATED = build(["e0, a -> o0", "e0, b -> e1", "e1, a -> o1", "e1, b -> e0", "o0, a -> e0", "o0, b -> o1", "o1, a -> e1", "o1, b -> o0"].join("\n"), "e0", "e0, e1")

// Referencia independiente de la partición: dos estados son equivalentes si aceptan las mismas palabras de hasta
// |Q| símbolos (si no, una palabra más corta que |Q| ya los distingue).
function bruteForceClasses(dfa: CompleteDfa): number {
  const from = (state: string, word: string) => {
    let current = state
    for (const symbol of word) current = dfa.delta[current][symbol]
    return dfa.accepting.includes(current)
  }
  const states = reachableStates(dfa)
  const probes = words(dfa.alphabet, states.length)
  const signature = (state: string) => probes.map((word) => (from(state, word) ? "1" : "0")).join("")
  return new Set(states.map(signature)).size
}

// Generador pseudoaleatorio con semilla (para que la batería sea reproducible).
function random(seed: number) {
  let value = seed
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296
    return value / 4294967296
  }
}
function randomDfa(next: () => number): CompleteDfa {
  const size = 2 + Math.floor(next() * 8)
  const states = Array.from({ length: size }, (_, i) => `s${i}`)
  const delta: CompleteDfa["delta"] = {}
  for (const state of states) delta[state] = { a: states[Math.floor(next() * size)], b: states[Math.floor(next() * size)] }
  return { alphabet: ["a", "b"], states, start: "s0", accepting: states.filter(() => next() < 0.4), delta, sink: null }
}

suite("AFD completo", () => {
  test("se completa con un sumidero", () => {
    const dfa = complete(build("q0, a -> q1\nq1, b -> q1", "q0", "q1"))
    assert.equal(dfa.sink, "∅")
    assert.equal(dfa.delta["q0"]["b"], "∅")
    assert.equal(dfa.delta["∅"]["a"], "∅")
  })
  test("un AFND pasa antes por subconjuntos", () => {
    const dfa = complete(build("q0, a -> q0, q1\nq0, b -> q0\nq1, b -> q2", "q0", "q2"))
    assert.ok(acceptsWord(dfa, "aab"))
    assert.ok(!acceptsWord(dfa, "aba"))
  })
})

suite("minimización", () => {
  const result = minimizeDfa(complete(DUPLICATED))
  test("ejemplo de seis estados: el mínimo tiene {a,b}, {c,d,e} y {f}", () => {
    const dfa = complete(build(["a, 0 -> b", "a, 1 -> c", "b, 0 -> a", "b, 1 -> d", "c, 0 -> e", "c, 1 -> f", "d, 0 -> e", "d, 1 -> f", "e, 0 -> e", "e, 1 -> f", "f, 0 -> f", "f, 1 -> f"].join("\n"), "a", "c, d, e"))
    const minimized = minimizeDfa(dfa)
    assert.deepEqual(minimized.minimal.states, ["{a,b}", "{c,d,e}", "f"])
    assert.deepEqual(minimized.rounds, [[["a", "b", "f"], ["c", "d", "e"]], [["a", "b"], ["f"], ["c", "d", "e"]]])
  })
  test("los estados duplicados se fusionan", () => {
    assert.deepEqual(result.minimal.states, ["{e0,e1}", "{o0,o1}"])
    assert.equal(result.minimal.start, "{e0,e1}")
    assert.deepEqual(result.minimal.accepting, ["{e0,e1}"])
    assert.deepEqual(result.unreachable, [])
  })
  test("la primera partición separa finales y no finales", () => {
    assert.deepEqual(result.rounds[0], [["o0", "o1"], ["e0", "e1"]])
    assert.equal(result.rounds.length, 1)
  })
  test("quita los estados inaccesibles", () => {
    const dfa = complete(build("p, a -> q\nq, a -> p\nz, a -> p", "p", "q"))
    const minimized = minimizeDfa(dfa)
    assert.deepEqual(minimized.unreachable, ["z"])
    assert.equal(minimized.minimal.states.length, 2)
  })
  test("el mínimo ya mínimo no cambia", () => {
    assert.equal(minimizeDfa(result.minimal).minimal.states.length, 2)
  })
  test("las particiones se refinan hasta estabilizarse", () => {
    // Palabras que terminan en «ab»: q0, q1 (vio a) y q2 (vio ab), con q3 = copia de q0.
    const dfa = complete(build("q0, a -> q1\nq0, b -> q3\nq1, a -> q1\nq1, b -> q2\nq2, a -> q1\nq2, b -> q0\nq3, a -> q1\nq3, b -> q0", "q0", "q2"))
    const minimized = minimizeDfa(dfa)
    assert.equal(minimized.rounds.length, 2)
    assert.deepEqual(minimized.rounds[1], [["q0", "q3"], ["q1"], ["q2"]])
    assert.equal(minimized.minimal.states.length, 3)
  })
  test("autómatas aleatorios: el mínimo tiene los bloques de la referencia y el mismo lenguaje", () => {
    const next = random(12345)
    for (let i = 0; i < 60; i++) {
      const dfa = randomDfa(next)
      const { minimal } = minimizeDfa(dfa)
      assert.equal(minimal.states.length, bruteForceClasses(dfa), `autómata ${i}`)
      for (const word of words(["a", "b"], 8)) assert.equal(acceptsWord(minimal, word), acceptsWord(dfa, word), `autómata ${i}, ${word}`)
    }
  })
})

suite("equivalencia de dos AFD", () => {
  test("el original y su mínimo son equivalentes", () => {
    const dfa = complete(DUPLICATED)
    assert.equal(compareDfas(dfa, minimizeDfa(dfa).minimal).equivalent, true)
  })
  test("termina en ab frente a termina en b: contraejemplo «b»", () => {
    const first = complete(build("q0, a -> q1\nq0, b -> q0\nq1, a -> q1\nq1, b -> q2\nq2, a -> q1\nq2, b -> q0", "q0", "q2"))
    const second = complete(build("p0, a -> p0\np0, b -> p1\np1, a -> p0\np1, b -> p1", "p0", "p1"))
    const result = compareDfas(first, second)
    assert.equal(result.counterexample, "b")
    assert.equal(result.acceptedBy, "second")
  })
  test("distintos: el contraejemplo es el más corto y lo acepta uno solo", () => {
    // Número par de aes frente a número impar de aes: la palabra vacía ya los distingue.
    const even = complete(build("e, a -> o\no, a -> e\ne, b -> e\no, b -> o", "e", "e"))
    const odd = complete(build("e, a -> o\no, a -> e\ne, b -> e\no, b -> o", "e", "o"), ["a", "b"])
    const result = compareDfas(even, odd)
    assert.equal(result.equivalent, false)
    assert.equal(result.counterexample, "")
    const other = complete(build("x, a -> y\ny, a -> x\nx, b -> x\ny, b -> y", "x", "x"))
    assert.equal(compareDfas(even, other).equivalent, true)
  })
  test("el contraejemplo distingue de verdad", () => {
    const first = complete(build("q0, a -> q1\nq1, a -> q2\nq2, a -> q2", "q0", "q2"))
    const second = complete(build("q0, a -> q1\nq1, a -> q2\nq2, a -> q3\nq3, a -> q3", "q0", "q3"))
    const result = compareDfas(first, second)
    assert.equal(result.equivalent, false)
    // a^2 lo acepta el primero y no el segundo.
    assert.equal(result.counterexample, "aa")
    assert.equal(result.acceptedBy, "first")
    assert.notEqual(acceptsWord(first, "aa"), acceptsWord(second, "aa"))
  })
  test("alfabetos distintos: se compara sobre la unión", () => {
    const onlyA = complete(build("q0, a -> q0", "q0", "q0"), ["a", "b"])
    const both = complete(build("q0, a -> q0\nq0, b -> q1\nq1, a -> q1\nq1, b -> q1", "q0", "q0"))
    assert.equal(compareDfas(onlyA, both).equivalent, true)
    const result = compareDfas(onlyA, complete(build("q0, a -> q0\nq0, b -> q0", "q0", "q0")))
    assert.equal(result.equivalent, false)
    assert.equal(result.counterexample, "b")
  })
})

suite("expresiones regulares", () => {
  test("lectura y escritura", () => {
    assert.equal(regexText(regex("a(b+c)*")), "a(b+c)*")
    assert.equal(regexText(regex("(a|b)*abb")), "(a+b)*abb")
    assert.equal(regexText(regex("ab?")), "a(ε+b)")
    assert.equal(regexText(regex("a+∅")), "a")
    assert.equal(regexText(regex("(ab)*")), "(ab)*")
  })
  test("errores", () => {
    for (const text of ["", "(a", "a)", "*a", "a++b", "a+", "()"]) assert.equal(parseRegex(text).ok, false, text)
  })
  // Thompson contra el motor de expresiones regulares de JavaScript como referencia independiente.
  test("Thompson acepta lo mismo que RegExp", () => {
    for (const text of ["(a+b)*abb", "a*b*", "(ab+ba)*", "a(b+c)*", "(a+ε)b", "∅", "ε", "(aa)*+b", "((a+b)(a+b))*", "a*(ba*)*"]) {
      const nfa = thompson(regex(text))
      const reference = toJs(regexText(regex(text)))
      for (const word of words(["a", "b", "c"], 6)) {
        assert.equal(run(nfa, word).accepted, reference.test(word), `${text} con «${word}»`)
      }
    }
  })
  test("el AFD mínimo de (a+b)*abb tiene 4 estados", () => {
    const dfa = complete(thompson(regex("(a+b)*abb")))
    assert.equal(minimizeDfa(dfa).minimal.states.length, 4)
  })
  test("Thompson: un único estado final, el inicial es q0 y hay ε", () => {
    const nfa = thompson(regex("a+b"))
    assert.equal(nfa.start, "q0")
    assert.equal(nfa.accepting.length, 1)
    assert.equal(nfa.hasEpsilon, true)
    // Unión de dos símbolos: 2 estados del símbolo ×2 + 2 de la unión = 6.
    assert.equal(nfa.states.length, 6)
  })
})

suite("eliminación de estados", () => {
  test("número par de aes: (b+ab*a)*", () => {
    const { regex: result } = stateElimination(build("e, a -> o\ne, b -> e\no, a -> e\no, b -> o", "e", "e"))
    assert.equal(regexText(result), "(b+ab*a)*")
  })
  test("AFD de «termina en ab»", () => {
    const dfa = build("q0, a -> q1\nq0, b -> q0\nq1, a -> q1\nq1, b -> q2\nq2, a -> q1\nq2, b -> q0", "q0", "q2")
    const { regex: result } = stateElimination(dfa)
    const reference = toJs(regexText(result))
    for (const word of words(["a", "b"], 9)) assert.equal(reference.test(word), run(dfa, word).accepted, `${regexText(result)} con «${word}»`)
  })
  test("coincide con el autómata en una batería de autómatas", () => {
    const automata = [
      build("q0, a -> q1\nq1, b -> q0", "q0", "q0"),
      build("q0, a -> q0, q1\nq0, b -> q0\nq1, b -> q2", "q0", "q2"),
      build("q0, a -> q1\nq0, b -> q2\nq1, a -> q1\nq1, b -> q2\nq2, a -> q2\nq2, b -> q2", "q0", "q1"),
      build("s, ε -> p, q\np, a -> p\nq, b -> q", "s", "p, q"),
      build("q0, a -> q1\nq1, a -> q0\nq1, b -> q1\nq0, b -> q0", "q0", "q0"),
      build("q0, a -> q1", "q0", "q0, q1"),
    ]
    for (const automaton of automata) {
      const { regex: result } = stateElimination(automaton)
      const reference = toJs(regexText(result))
      for (const word of words(["a", "b"], 8)) assert.equal(reference.test(word), run(automaton, word).accepted, `${regexText(result)} con «${word}»`)
    }
  })
  test("ida y vuelta: ER → AFND → ER vuelve a lo mismo", () => {
    for (const text of ["(a+b)*abb", "a*b*", "(ab)*+b"]) {
      const { regex: again } = stateElimination(thompson(regex(text)))
      const reference = toJs(regexText(again))
      const original = toJs(regexText(regex(text)))
      for (const word of words(["a", "b"], 8)) assert.equal(reference.test(word), original.test(word), `${text} → ${regexText(again)} con «${word}»`)
    }
  })
  test("lenguaje vacío", () => {
    assert.equal(regexText(stateElimination(build("q0, a -> q0", "q0", "q9")).regex), "∅")
  })
  test("estados útiles solamente", () => {
    const { steps } = stateElimination(build("q0, a -> q1\nq0, b -> dead\ndead, a -> dead", "q0", "q1"))
    // Se quitan q0 y q1; «dead» no llega a un estado de aceptación.
    assert.equal(steps.length, 3)
  })
})
