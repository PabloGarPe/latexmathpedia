// Pruebas del análisis LR: la gramática de expresiones del libro del dragón (12 estados SLR), conflictos clásicos
// y el analizador contra CYK sobre la forma normal de Chomsky.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { parseGrammar, type Grammar } from "./cfg.ts"
import { actionText, analyzeLr, cellKey, parseLr } from "./lr.ts"

const grammar = (text: string): Grammar => {
  const g = parseGrammar(text)
  assert.ok(g.ok, g.ok ? "" : g.error)
  return g.value
}
const EXPR = "E -> E + T | T\nT -> T * F | F\nF -> ( E ) | i"

suite("colección canónica", () => {
  test("expresiones del libro del dragón: 12 estados", () => {
    const lr = analyzeLr(grammar(EXPR), "slr")
    assert.equal(lr.states.length, 12)
    assert.equal(lr.augmented.start, "E'")
    assert.equal(lr.states[0].items.length, 7, "E'→•E, E→•E+T, E→•T, T→•T*F, T→•F, F→•(E), F→•i")
  })
  test("S → A A, A → a A | b: 7 estados", () => {
    assert.equal(analyzeLr(grammar("S -> A A\nA -> a A | b"), "slr").states.length, 7)
  })
  test("no se repiten estados: las transiciones son deterministas y completas", () => {
    const lr = analyzeLr(grammar(EXPR), "slr")
    for (const s of lr.states) for (const [, target] of Object.entries(s.transitions)) assert.ok(target >= 0 && target < lr.states.length)
  })
})

suite("tablas", () => {
  test("expresiones: SLR sin conflictos, LR(0) con conflictos", () => {
    const g = grammar(EXPR)
    assert.equal(analyzeLr(g, "slr").isDeterministic, true)
    assert.equal(analyzeLr(g, "lr0").isDeterministic, false)
  })
  test("el estado de aceptación y un desplazamiento conocido", () => {
    const lr = analyzeLr(grammar(EXPR), "slr")
    const accepting = lr.states.filter((s) => (lr.action.get(cellKey(s.id, "$")) ?? []).some((a) => a.type === "accept"))
    assert.equal(accepting.length, 1)
    assert.equal(actionText((lr.action.get(cellKey(0, "i")) ?? [])[0]), `d${lr.states[0].transitions["i"]}`)
  })
  test("S → A A es LR(0)", () => assert.equal(analyzeLr(grammar("S -> A A\nA -> a A | b"), "lr0").isDeterministic, true))
  test("gramática ambigua: conflicto desplazamiento/reducción", () => {
    const lr = analyzeLr(grammar("E -> E + E | i"), "slr")
    assert.ok(lr.conflicts.some((c) => c.kind === "desplazamiento/reducción" && c.symbol === "+"))
  })
  test("conflicto reducción/reducción: A → a, B → a con el mismo SIGUIENTE", () => {
    const lr = analyzeLr(grammar("S -> A x | B x\nA -> a\nB -> a"), "slr")
    assert.ok(lr.conflicts.some((c) => c.kind === "reducción/reducción"))
  })
  test("el ejemplo L = R de Aho no es SLR(1) (conflicto en «=»)", () => {
    const g = grammar("S -> L = R | R\nL -> * R | i\nR -> L")
    const slr = analyzeLr(g, "slr")
    assert.ok(slr.conflicts.some((c) => c.symbol === "="))
  })
})

// CYK sobre una gramática sin ε ni producciones unitarias, cada producción con rhs ≤ 2 (se evita ésta con una gramática ya en FNC).
function cyk(g: Grammar, word: string): boolean {
  const n = word.length
  if (n === 0) return false
  const table: Set<string>[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => new Set<string>()))
  for (let i = 0; i < n; i++) for (const p of g.productions) if (p.rhs.length === 1 && p.rhs[0] === word[i]) table[i][i].add(p.lhs)
  for (let len = 2; len <= n; len++)
    for (let i = 0; i + len <= n; i++)
      for (let k = i; k < i + len - 1; k++)
        for (const p of g.productions)
          if (p.rhs.length === 2 && table[i][k].has(p.rhs[0]) && table[k + 1][i + len - 1].has(p.rhs[1])) table[i][i + len - 1].add(p.lhs)
  return table[0][n - 1].has(g.start)
}

suite("analizador", () => {
  test("acepta y rechaza palabras de la gramática de expresiones", () => {
    const g = grammar(EXPR)
    const lr = analyzeLr(g, "slr")
    assert.equal(parseLr(g, lr, "i+i*i").accepted, true)
    assert.equal(parseLr(g, lr, "(i+i)*i").accepted, true)
    assert.equal(parseLr(g, lr, "i+").accepted, false)
    assert.equal(parseLr(g, lr, "(i").accepted, false)
    assert.equal(parseLr(g, lr, "").accepted, false)
  })
  test("la traza reduce con las producciones correctas (i+i: 3 + 3 reducciones y la suma)", () => {
    const g = grammar(EXPR)
    const trace = parseLr(g, analyzeLr(g, "slr"), "i+i")
    assert.equal(trace.steps.filter((s) => s.action.startsWith("Reducir")).length, 6)
  })
  test("contra CYK en la gramática de paréntesis S → S S | ( S ) | ( )  (FNC equivalente)", () => {
    const lrGrammar = grammar("S -> S S | ( S ) | ( )")
    const lr = analyzeLr(lrGrammar, "slr")
    const fnc = grammar("S -> S S | L T | L R\nT -> S R\nL -> (\nR -> )")
    // Es ambigua (S → S S): hay conflictos, y se sigue «desplazar antes que reducir»; aun así acepta el lenguaje.
    assert.equal(lr.isDeterministic, false)
    for (let len = 1; len <= 8; len++) for (let m = 0; m < 1 << len; m++) {
      const w = Array.from({ length: len }, (_, i) => ((m >> i) & 1 ? "(" : ")")).join("")
      assert.equal(parseLr(lrGrammar, lr, w).accepted, cyk(fnc, w), w)
    }
  })
  test("el aumentado no choca con símbolos existentes", () => {
    const g = grammar("S' -> a")
    const lr = analyzeLr(g, "slr")
    assert.notEqual(lr.augmented.start, "S'")
  })
})
