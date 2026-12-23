import assert from "node:assert/strict"
import { test } from "node:test"
import { acceptsWord, compareDfas, minimizeDfa } from "../tools/automata/dfa.ts"
import { run } from "../tools/automata/fa.ts"
import { euler } from "../tools/discrete/euler-hamilton.ts"
import { planarity } from "../tools/discrete/planarity.ts"
import { asGraph, bestColors, clashes, confused, countWithStack, crossings, degreesOf, DOUBLED, ENDS_11, EXPRESSIONS, FIGURES, grammarMoves, groupsOf, GUESSERS, KNOTS, landing, layTree, leavesOf, PALETTES, penAt, readWord, ROUNDS, tokens, type GuesserId, type KnotId, type PaletteId } from "./discrete.ts"

const words = (letters: string, longest: number): string[] => {
  const all = [""]
  for (let from = 0, length = 0; length < longest; length++) {
    const layer = all.slice(from)
    from = all.length
    all.push(...layer.flatMap((word) => [...letters].map((letter) => word + letter)))
  }
  return all
}

test("el autómata de los apuntes acepta lo que acaba en 11, y el doble hace lo mismo", () => {
  for (const word of words("01", 8)) {
    assert.equal(acceptsWord(ENDS_11, word), word.endsWith("11"), word)
    assert.equal(DOUBLED.accepting.includes(readWord(DOUBLED, "A", word)), word.endsWith("11"), word)
  }
  assert.ok(compareDfas(ENDS_11, DOUBLED).equivalent)
  assert.equal(minimizeDfa(DOUBLED).minimal.states.length, 3)
  assert.deepEqual(ROUNDS.map((round) => round.map((block) => [...block].sort().join("")).sort()), [["ABCF", "DE"], ["AB", "CF", "DE"]])
})

test("las fichas del no determinista son los estados del determinista", () => {
  const accepts: Record<GuesserId, (word: string) => boolean> = { aa: (word) => word.endsWith("aa"), tercera: (word) => word.at(-3) === "a" }
  for (const id of ["aa", "tercera"] as const) {
    const seen = new Set<string>()
    for (const word of words("ab", 7)) {
      const now = tokens(id, word)
      seen.add([...now].sort().join())
      assert.equal(now.some((state) => GUESSERS[id].accepting.includes(state)), accepts[id](word), word)
      assert.equal(run(GUESSERS[id], word).accepted, accepts[id](word))
    }
    assert.deepEqual([...seen].sort(), groupsOf(id).map((group) => [...group].sort().join()).sort())
  }
  assert.deepEqual([groupsOf("aa").length, groupsOf("tercera").length], [3, 8])
})

test("con k estados, a¹ y aᵏ acaban en el mismo", () => {
  for (let states = 3; states <= 7; states++) {
    const [i, j] = confused(states)
    assert.equal(landing(states, i), landing(states, j))
    assert.equal(new Set(Array.from({ length: states }, (_, read) => landing(states, read))).size, states)
  }
})

test("la pila acepta aⁿbⁿ y nada más", () => {
  for (const word of words("ab", 8)) {
    const n = word.length / 2
    assert.equal(countWithStack(word).verdict === "sí", word === "a".repeat(n) + "b".repeat(n), word)
  }
  assert.deepEqual(countWithStack("aaabbb").heights, [0, 1, 2, 3, 2, 1, 0])
  assert.deepEqual(["aab", "abb", "abab"].map((word) => countWithStack(word).verdict), ["sobran a", "sobran b", "desorden"])
})

test("la gramática lee aⁿbⁿ en 3n pasos", () => {
  for (const n of [1, 2, 3, 4]) {
    const moves = grammarMoves(n)
    assert.equal(moves.length, 3 * n + 1)
    assert.deepEqual([moves.at(-1)?.stack, moves.at(-1)?.read, moves.at(-1)?.rows], ["", 2 * n, n])
  }
})

test("los dos árboles leen la misma expresión y dan resultados distintos", () => {
  for (const { text, trees } of EXPRESSIONS) for (const tree of trees) assert.equal(leavesOf(tree), text)
  assert.deepEqual(EXPRESSIONS.map(({ trees }) => trees.map((tree) => layTree(tree).at(-1)?.value)), [[14, 20], [2, 6]])
  assert.deepEqual(layTree(EXPRESSIONS[0].trees[0]).map(({ at }) => at[0]).sort(), [0, 1, 2, 3, 4])
})

test("los puentes no se pueden, la casa sí, y la estrella vuelve al principio", () => {
  assert.deepEqual(degreesOf(FIGURES.puentes), [3, 5, 3, 3])
  assert.deepEqual([FIGURES.puentes, FIGURES.casa, FIGURES.estrella].map((figure) => euler(asGraph(figure)).kind), ["none", "trail", "circuit"])
  const { path, edgeOrder } = euler(asGraph(FIGURES.casa))
  assert.equal(penAt(FIGURES.casa, path[0], edgeOrder), path.at(-1))
  assert.deepEqual([path[0], path.at(-1)].sort(), [0, 1])
  assert.equal(penAt(FIGURES.casa, 0, [1]), null)
})

test("se desenredan justo los planos", () => {
  const least: Record<KnotId, number> = { cubo: 0, octaedro: 0, k5: 1, k33: 1 }
  for (const id of Object.keys(KNOTS) as KnotId[]) {
    const { edges, at, solved } = KNOTS[id]
    assert.ok(crossings(edges, at).length > 1, id)
    assert.equal(crossings(edges, solved).length, least[id], id)
    assert.equal(planarity(asGraph(KNOTS[id])).planar, least[id] === 0, id)
  }
  assert.deepEqual([KNOTS.cubo, KNOTS.octaedro].map((knot) => planarity(asGraph(knot)).faces), [6, 8])
})

test("los colores que hacen falta", () => {
  const needed: Record<PaletteId, number> = { seis: 2, cinco: 3, rueda: 4, petersen: 3 }
  for (const id of Object.keys(PALETTES) as PaletteId[]) {
    const best = bestColors(id)
    assert.equal(best.number, needed[id], id)
    assert.ok(best.exact && clashes(PALETTES[id], best.colors.map((color) => color + 1)).length === 0)
    assert.ok(needed[id] <= Math.max(...degreesOf(PALETTES[id])) + 1)
  }
})
