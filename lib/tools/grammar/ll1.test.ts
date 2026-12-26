// Pruebas del análisis LL(1): PRIMEROS y SIGUIENTES contra una exploración exhaustiva de las derivaciones, y el
// analizador contra CYK sobre la forma normal de Chomsky.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { cyk, parseGrammar, toChomsky, type Grammar } from "./cfg.ts"
import { analyzeLl1, cellKey, END, parseWithTable } from "./ll1.ts"

function grammarOf(text: string): Grammar {
  const result = parseGrammar(text)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}

const EXPRESSIONS = "E -> TX\nX -> +TX | ε\nT -> FY\nY -> *FY | ε\nF -> (E) | i"
// Se usa el apóstrofe de la notación del libro en el nombre de los no terminales.
const DRAGON = "E -> TE'\nE' -> +TE' | ε\nT -> FT'\nT' -> *FT' | ε\nF -> (E) | i"

suite("PRIMEROS, SIGUIENTES y tabla de las expresiones (libro del dragón)", () => {
  const grammar = grammarOf(DRAGON)
  const result = analyzeLl1(grammar)
  test("PRIMEROS", () => {
    assert.deepEqual(result.first.E, ["(", "i"])
    assert.deepEqual(result.first.T, ["(", "i"])
    assert.deepEqual(result.first.F, ["(", "i"])
    assert.deepEqual(result.first["E'"], ["+", "ε"])
    assert.deepEqual(result.first["T'"], ["*", "ε"])
  })
  test("SIGUIENTES", () => {
    assert.deepEqual(result.follow.E, [")", "$"])
    assert.deepEqual(result.follow["E'"], [")", "$"])
    assert.deepEqual(result.follow.T, [")", "+", "$"])
    assert.deepEqual(result.follow["T'"], [")", "+", "$"])
    assert.deepEqual(result.follow.F, [")", "*", "+", "$"])
  })
  test("tabla sin conflictos y con las entradas conocidas", () => {
    assert.ok(result.isLl1)
    assert.equal(result.table.get(cellKey("E", "i"))?.[0].rhs.join(""), "TE'")
    assert.equal(result.table.get(cellKey("E'", ")"))?.[0].rhs.length, 0)
    assert.equal(result.table.get(cellKey("E'", "$"))?.[0].rhs.length, 0)
    assert.equal(result.table.get(cellKey("T'", "+"))?.[0].rhs.length, 0)
    assert.equal(result.table.get(cellKey("F", "(")) ?.[0].rhs.join(""), "(E)")
    assert.equal(result.table.get(cellKey("E", "+")), undefined)
  })
  test("traza de i+i*i", () => {
    const trace = parseWithTable(grammar, result, "i+i*i")
    assert.ok(trace.accepted)
    assert.equal(trace.steps[0].action, "Expandir E → T E'")
    assert.equal(trace.steps[trace.steps.length - 1].action, "Aceptar")
    assert.equal(parseWithTable(grammar, result, "i+*i").accepted, false)
    assert.equal(parseWithTable(grammar, result, "(i").accepted, false)
  })
})

suite("conflictos y recursión", () => {
  test("recursión por la izquierda", () => {
    const result = analyzeLl1(grammarOf("E -> E+T | T\nT -> i"))
    assert.deepEqual(result.leftRecursive, ["E"])
    assert.equal(result.isLl1, false)
  })
  test("recursión indirecta y a través de un anulable", () => {
    assert.deepEqual(analyzeLl1(grammarOf("A -> Ba\nB -> Ab | c")).leftRecursive, ["A", "B"])
    assert.deepEqual(analyzeLl1(grammarOf("A -> BAa | a\nB -> ε")).leftRecursive, ["A"])
  })
  test("factor común: conflicto PRIMEROS/PRIMEROS", () => {
    const result = analyzeLl1(grammarOf("S -> aB | aC\nB -> b\nC -> c"))
    assert.equal(result.isLl1, false)
    assert.deepEqual(result.conflicts.map((c) => [c.nonterminal, c.terminal, c.productions.length]), [["S", "a", 2]])
  })
  test("else ambiguo: conflicto PRIMEROS/SIGUIENTES", () => {
    const result = analyzeLl1(grammarOf("S -> iEtSA | a\nA -> eS | ε\nE -> b"))
    assert.deepEqual(result.conflicts.map((c) => [c.nonterminal, c.terminal]), [["A", "e"]])
  })
})

// Referencia independiente: todas las formas sentenciales de hasta `limit` símbolos, por derivación por la izquierda.
function forms(grammar: Grammar, from: string[], limit: number): string[][] {
  const seen = new Set<string>([from.join("\u0001")])
  const queue = [from]
  const all: string[][] = []
  while (queue.length > 0 && all.length < 300000) {
    const form = queue.shift()!
    all.push(form)
    for (let i = 0; i < form.length; i++) {
      if (!grammar.nonterminals.includes(form[i])) continue
      for (const p of grammar.productions.filter((q) => q.lhs === form[i])) {
        const next = [...form.slice(0, i), ...p.rhs, ...form.slice(i + 1)]
        const key = next.join("\u0001")
        if (next.length <= limit && !seen.has(key)) (seen.add(key), queue.push(next))
      }
    }
  }
  return all
}

suite("PRIMEROS y SIGUIENTES contra la exploración de derivaciones", () => {
  const samples = [
    "S -> aSb | ε",
    "S -> AB\nA -> aA | ε\nB -> bB | c",
    "E -> TX\nX -> +TX | ε\nT -> i | (E)",
    "S -> ABC\nA -> a | ε\nB -> b | ε\nC -> c | ε",
    "S -> aS | bA\nA -> cA | ε",
  ]
  for (const text of samples) {
    test(text.split("\n")[0] + "…", () => {
      const grammar = grammarOf(text)
      const result = analyzeLl1(grammar)
      const isNt = (s: string) => grammar.nonterminals.includes(s)
      for (const n of grammar.nonterminals) {
        const expected = new Set<string>()
        for (const form of forms(grammar, [n], 9)) {
          const firstTerminal = form.find((s) => !isNt(s))
          if (form.every((s) => !isNt(s))) expected.add(form.length === 0 ? "ε" : form[0])
          else if (form.length > 0 && !isNt(form[0])) expected.add(firstTerminal!)
        }
        assert.deepEqual(new Set(result.first[n]), expected, `PRIMEROS(${n})`)
      }
      const follow = new Map<string, Set<string>>(grammar.nonterminals.map((n) => [n, new Set<string>()]))
      for (const form of forms(grammar, [grammar.start], 9)) {
        form.forEach((symbol, i) => {
          if (isNt(symbol)) follow.get(symbol)!.add(i === form.length - 1 ? END : isNt(form[i + 1]) ? "" : form[i + 1])
        })
      }
      for (const n of grammar.nonterminals) {
        follow.get(n)!.delete("")
        assert.deepEqual(new Set(result.follow[n]), follow.get(n), `SIGUIENTES(${n})`)
      }
    })
  }
})

function words(alphabet: string[], max: number): string[] {
  let level = [""]
  const all = [""]
  for (let length = 1; length <= max; length++) {
    level = level.flatMap((w) => alphabet.map((a) => w + a))
    all.push(...level)
  }
  return all
}

suite("el analizador acepta lo mismo que CYK", () => {
  for (const text of [DRAGON, EXPRESSIONS, "S -> aSb | ε", "S -> aS | bA\nA -> cA | ε", "S -> AB\nA -> aA | ε\nB -> bB | c"]) {
    test(text.split("\n")[0] + "…", () => {
      const grammar = grammarOf(text)
      const analysis = analyzeLl1(grammar)
      assert.ok(analysis.isLl1, "la muestra tiene que ser LL(1)")
      const chomsky = toChomsky(grammar)
      const alphabet = grammar.terminals.slice(0, 5)
      for (const word of words(alphabet, alphabet.length > 3 ? 4 : 6)) {
        const reference = chomsky.empty ? false : cyk(chomsky.grammar, word).accepted
        assert.equal(parseWithTable(grammar, analysis, word).accepted, reference, `«${word}»`)
      }
    })
  }
})
