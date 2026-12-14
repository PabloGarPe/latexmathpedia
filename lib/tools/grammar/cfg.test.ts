// Pruebas de las gramáticas: lectura, limpieza, ε, unitarias, forma normal de Chomsky, CYK y derivaciones.
// Como referencia independiente se usa la enumeración por fuerza bruta del lenguaje (derivaciones por la izquierda).
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import {
  cleanGrammar,
  cyk,
  derivation,
  formText,
  generatingSymbols,
  grammarLines,
  isChomsky,
  nullableSymbols,
  parseGrammar,
  parseTree,
  removeEpsilon,
  removeNonGenerating,
  removeUnit,
  removeUnreachable,
  toChomsky,
  treeYield,
  unitPairs,
  type Grammar,
} from "./cfg.ts"

function grammar(text: string): Grammar {
  const result = parseGrammar(text)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}

// Palabras de hasta `max` terminales que deriva la gramática, por búsqueda de formas sentenciales (la longitud de las
// formas se acota para que termine).
function language(g: Grammar, max: number): Set<string> {
  const words = new Set<string>()
  const seen = new Set<string>()
  const queue: string[][] = [[g.start]]
  while (queue.length > 0) {
    const form = queue.shift() as string[]
    const id = form.join("\u0000")
    if (seen.has(id)) continue
    seen.add(id)
    if (form.length > 2 * max + 4) continue
    const at = form.findIndex((s) => g.nonterminals.includes(s))
    if (at < 0) {
      words.add(form.join(""))
      continue
    }
    if (form.filter((s) => !g.nonterminals.includes(s)).length > max) continue
    for (const p of g.productions.filter((q) => q.lhs === form[at])) queue.push([...form.slice(0, at), ...p.rhs, ...form.slice(at + 1)])
  }
  return words
}
const sorted = (words: Set<string>, max = 5) => [...words].filter((word) => word.length <= max).sort()

const ANBN = "S -> aSb | ε"
const ARITH = "E -> E+T | T\nT -> T*F | F\nF -> (E) | a"
const PARENS = "S -> SS | (S) | ε"
const MESSY = "S -> AB | C\nA -> aA | ε\nB -> bB | b\nC -> c | D\nD -> d"
const USELESS = "S -> aA | B\nA -> a\nB -> Bb\nC -> c"

suite("lectura", () => {
  test("producciones, alternativas y símbolos", () => {
    const g = grammar("S -> aSb | ε\nS -> ab")
    assert.equal(g.start, "S")
    assert.deepEqual(g.nonterminals, ["S"])
    assert.deepEqual(g.terminals, ["a", "b"])
    assert.deepEqual(grammarLines(g), ["S → aSb | ab | ε"])
  })
  test("no terminales con dígitos y apóstrofes, y espacios", () => {
    const g = grammar("S -> A1 B' c\nA1 -> a\nB' -> b")
    assert.deepEqual(g.nonterminals, ["S", "A1", "B'"])
    assert.deepEqual(g.productions[0].rhs, ["A1", "B'", "c"])
  })
  test("errores", () => {
    for (const text of ["", "S", "a -> b", "S -> a |", "S -> a -> b"]) assert.equal(parseGrammar(text).ok, false, text)
  })
})

suite("limpieza", () => {
  test("generadores e inaccesibles (en ese orden)", () => {
    const g = grammar(USELESS)
    assert.deepEqual(generatingSymbols(g).symbols, ["S", "A", "C"])
    const [first, second] = cleanGrammar(g)
    assert.deepEqual(grammarLines(first.grammar), ["S → aA", "A → a", "C → c"])
    assert.deepEqual(grammarLines(second.grammar), ["S → aA", "A → a"])
  })
  test("el orden importa: inaccesibles primero no basta", () => {
    // S → a | AB, A → a, B → B: B no genera; tras quitarlo, A queda inaccesible.
    const g = grammar("S -> a | AB\nA -> a\nB -> B")
    const wrong = removeNonGenerating(removeUnreachable(g).grammar).grammar
    // Quitar primero los inaccesibles deja A (que ya no se alcanza) en la gramática.
    assert.ok(wrong.nonterminals.includes("A"))
    const right = cleanGrammar(g)
    assert.deepEqual(grammarLines(right[1].grammar), ["S → a"])
  })
  test("lenguaje vacío", () => {
    const stage = removeNonGenerating(grammar("S -> aS"))
    assert.equal(stage.grammar.productions.length, 0)
  })
  test("el lenguaje no cambia", () => {
    for (const text of [USELESS, MESSY, ANBN]) {
      const g = grammar(text)
      const cleaned = cleanGrammar(g).at(-1)!.grammar
      assert.deepEqual(sorted(language(cleaned, 5)), sorted(language(g, 5)), text)
    }
  })
})

suite("producciones ε y unitarias", () => {
  test("anulables y producciones nuevas", () => {
    const g = grammar(MESSY)
    assert.deepEqual(nullableSymbols(g), ["A"])
    assert.deepEqual(nullableSymbols(grammar("S -> AB\nA -> a | ε\nB -> b | ε")), ["S", "A", "B"])
    const stage = removeEpsilon(grammar("S -> AB\nA -> a | ε\nB -> b | ε"))
    assert.deepEqual(grammarLines(stage.grammar), ["S → AB | A | B | ε", "A → a", "B → b"])
  })
  test("ε con el inicial a la derecha crea un inicial nuevo", () => {
    const stage = removeEpsilon(grammar(ANBN))
    assert.equal(stage.grammar.start, "S'")
    assert.deepEqual(grammarLines(stage.grammar), ["S' → S | ε", "S → aSb | ab"])
  })
  test("pares unitarios y su eliminación", () => {
    const g = grammar("S -> A | b\nA -> B | a\nB -> c")
    assert.deepEqual(
      unitPairs(g).filter(([a, b]) => a !== b),
      [["S", "A"], ["A", "B"], ["S", "B"]],
    )
    assert.deepEqual(grammarLines(removeUnit(g).grammar), ["S → b | a | c", "A → a | c", "B → c"])
  })
  test("el lenguaje se conserva", () => {
    for (const text of [MESSY, ANBN, PARENS, "S -> A | b\nA -> B | a\nB -> c"]) {
      const g = grammar(text)
      assert.deepEqual(sorted(language(removeUnit(removeEpsilon(g).grammar).grammar, 5)), sorted(language(g, 5)), text)
    }
  })
})

suite("forma normal de Chomsky", () => {
  const cases = [ANBN, ARITH, PARENS, MESSY, USELESS, "S -> aSbS | c", "S -> A\nA -> B\nB -> ab | ε"]
  test("el resultado está en FNC", () => {
    for (const text of cases) {
      const result = toChomsky(grammar(text))
      assert.ok(result.empty || isChomsky(result.grammar), `${text}\n${grammarLines(result.grammar).join("\n")}`)
    }
  })
  test("reconoce el mismo lenguaje", () => {
    for (const text of cases) {
      const g = grammar(text)
      const result = toChomsky(g)
      assert.deepEqual(sorted(language(result.grammar, 5)), sorted(language(g, 5)), text)
    }
  })
  test("ejemplo: S → aSb | ε", () => {
    const result = toChomsky(grammar(ANBN))
    assert.equal(result.grammar.start, "S'")
    assert.deepEqual(grammarLines(result.grammar), ["S' → C_a D_1 | C_a C_b | ε", "S → C_a D_1 | C_a C_b", "C_a → a", "C_b → b", "D_1 → S C_b"])
  })
  test("gramática de lenguaje vacío", () => {
    assert.equal(toChomsky(grammar("S -> aS")).empty, true)
  })
})

suite("CYK", () => {
  test("coincide con la enumeración del lenguaje", () => {
    for (const text of [ANBN, PARENS, MESSY, ARITH]) {
      const g = grammar(text)
      const chomsky = toChomsky(g).grammar
      const alphabet = g.terminals
      const known = language(g, 5)
      let words = [""]
      for (let length = 0; length <= 5; length++) {
        for (const word of words) {
          assert.equal(cyk(chomsky, word).accepted, known.has(word), `${text}: «${word}»`)
          assert.equal(parseTree(g, word) != null, known.has(word), `árbol de ${text}: «${word}»`)
        }
        if (length < 5) words = words.flatMap((word) => alphabet.map((symbol) => word + symbol))
        if (words.length > 600) words = words.filter((_, i) => i % Math.ceil(words.length / 600) === 0)
      }
    }
  })
  test("tabla de a a b b con S → AB | AC, C → SB, A → a, B → b", () => {
    const g = grammar("S -> AB | AC\nC -> SB\nA -> a\nB -> b")
    const table = cyk(g, "aabb")
    assert.ok(table.accepted)
    assert.deepEqual(table.cells[0], [["A"], ["A"], ["B"], ["B"]])
    assert.deepEqual(table.cells[1], [[], ["S"], []])
    assert.deepEqual(table.cells[2], [[], ["C"]])
    assert.deepEqual(table.cells[3], [["S"]])
  })
  test("la palabra vacía solo con S → ε", () => {
    assert.equal(cyk(toChomsky(grammar(ANBN)).grammar, "").accepted, true)
    assert.equal(cyk(toChomsky(grammar("S -> ab")).grammar, "").accepted, false)
  })
})

suite("derivaciones y árbol", () => {
  test("S → aSb | ε con aabb", () => {
    const g = grammar(ANBN)
    const tree = parseTree(g, "aabb")!
    assert.equal(treeYield(tree).join(""), "aabb")
    const left = derivation(tree, "left").map((step) => formText(step.form))
    assert.deepEqual(left, ["S", "aSb", "aaSbb", "aabb"])
    assert.deepEqual(derivation(tree, "right").map((step) => formText(step.form)), left)
  })
  test("izquierda y derecha difieren cuando hay dos no terminales", () => {
    const g = grammar("S -> AB\nA -> a\nB -> b")
    const tree = parseTree(g, "ab")!
    assert.deepEqual(derivation(tree, "left").map((step) => formText(step.form)), ["S", "AB", "aB", "ab"])
    assert.deepEqual(derivation(tree, "right").map((step) => formText(step.form)), ["S", "AB", "Ab", "ab"])
  })
  test("recursión por la izquierda y ciclos unitarios", () => {
    const g = grammar(ARITH)
    const tree = parseTree(g, "a+a*a")!
    assert.equal(treeYield(tree).join(""), "a+a*a")
    assert.ok(parseTree(grammar("S -> S | A\nA -> S | a"), "a") != null)
    assert.equal(parseTree(g, "a+"), null)
  })
  test("cada paso de la derivación es una producción aplicable", () => {
    const g = grammar(PARENS)
    const tree = parseTree(g, "(()())")!
    for (const side of ["left", "right"] as const) {
      const steps = derivation(tree, side)
      for (let i = 1; i < steps.length; i++) {
        const before = steps[i - 1].form
        const p = steps[i].production!
        const candidates = before.flatMap((s, at) => (s === p.lhs && [...before.slice(0, at), ...p.rhs, ...before.slice(at + 1)].join("|") === steps[i].form.join("|") ? [at] : []))
        assert.ok(candidates.length > 0, `${side} paso ${i}`)
      }
      assert.equal(formText(steps.at(-1)!.form), "(()())")
    }
  })
})
