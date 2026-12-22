// Lenguajes regulares (apuntes de AMD): palabras de una expresión regular por longitud, cuántas hay de cada longitud y
// equivalencia de dos expresiones con el contraejemplo más corto (por autómatas completos y el producto de ambos).
import { compareDfas, toCompleteDfa, type CompleteDfa, type Equivalence } from "./dfa.ts"
import type { Parsed } from "./fa.ts"
import { parseRegex, regexSymbols, thompson } from "./regex.ts"

export function dfaOfRegex(text: string, alphabet: string[] = []): Parsed<CompleteDfa> {
  const regex = parseRegex(text)
  if (!regex.ok) return regex
  return toCompleteDfa(thompson(regex.value), [...new Set([...alphabet, ...regexSymbols(regex.value)])].sort())
}

export type EquivalenceResult = { first: CompleteDfa; second: CompleteDfa; result: Equivalence }

export function regexEquivalence(a: string, b: string): Parsed<EquivalenceResult> {
  const left = parseRegex(a)
  if (!left.ok) return { ok: false, error: `Primera expresión: ${left.error}` }
  const right = parseRegex(b)
  if (!right.ok) return { ok: false, error: `Segunda expresión: ${right.error}` }
  const alphabet = [...new Set([...regexSymbols(left.value), ...regexSymbols(right.value)])].sort()
  const first = toCompleteDfa(thompson(left.value), alphabet)
  if (!first.ok) return first
  const second = toCompleteDfa(thompson(right.value), alphabet)
  if (!second.ok) return second
  return { ok: true, value: { first: first.value, second: second.value, result: compareDfas(first.value, second.value) } }
}

// Palabras aceptadas hasta una longitud, en orden de longitud y luego alfabético (se corta al llegar a `limit`).
export function enumerate(dfa: CompleteDfa, maxLength: number, limit: number): { words: string[]; truncated: boolean } {
  const words: string[] = []
  let layer: { word: string; state: string }[] = [{ word: "", state: dfa.start }]
  const alphabet = [...dfa.alphabet].sort()
  for (let length = 0; length <= maxLength; length++) {
    for (const { word, state } of layer) {
      if (dfa.accepting.includes(state)) {
        if (words.length >= limit) return { words, truncated: true }
        words.push(word)
      }
    }
    if (length === maxLength) break
    const next: { word: string; state: string }[] = []
    for (const { word, state } of layer) for (const symbol of alphabet) next.push({ word: word + symbol, state: dfa.delta[state][symbol] })
    if (next.length > 200_000) return { words, truncated: true }
    layer = next
  }
  return { words, truncated: false }
}

// Número de palabras aceptadas de cada longitud 0…maxLength (programación dinámica sobre los estados, con BigInt).
export function countByLength(dfa: CompleteDfa, maxLength: number): bigint[] {
  let counts: Record<string, bigint> = Object.fromEntries(dfa.states.map((s) => [s, BigInt(s === dfa.start ? 1 : 0)]))
  const out: bigint[] = []
  for (let length = 0; length <= maxLength; length++) {
    out.push(dfa.accepting.reduce((sum, s) => sum + counts[s], BigInt(0)))
    const next: Record<string, bigint> = Object.fromEntries(dfa.states.map((s) => [s, BigInt(0)]))
    for (const s of dfa.states) for (const symbol of dfa.alphabet) next[dfa.delta[s][symbol]] += counts[s]
    counts = next
  }
  return out
}
