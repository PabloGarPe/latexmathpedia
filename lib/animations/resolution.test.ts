import assert from "node:assert/strict"
import test from "node:test"
import { clashPath, hint, modelOf, predicateSteps, REASONINGS, resolvent, UNIFICATIONS, unifyFrames, usefulPairs } from "./resolution.ts"
import { refute } from "../tools/logic/consequence.ts"
import { proveEntailment } from "../tools/logic/predicate.ts"
import { parseFormula } from "../tools/logic/propositional.ts"

test("los razonamientos coinciden con la resolución de las herramientas", () => {
  for (const { premises, conclusion, clauses } of REASONINGS) {
    const parse = (text: string) => {
      const parsed = parseFormula(text)
      assert.ok(parsed.ok, text)
      return parsed.value
    }
    const theirs = refute(premises.map(parse), parse(conclusion))
    assert.ok(theirs.ok)
    const plain = (list: string[][]) => list.map((clause) => [...clause].sort().join()).sort()
    assert.deepEqual(plain(clauses), plain(theirs.value.initial.map(({ clause }) => clause.map(({ name, negated }) => `${negated ? "¬" : ""}${name}`))))
    let current = clauses
    for (let guard = 0; guard < 20 && !current.some((clause) => clause.length === 0); guard++) {
      const pair = hint(current)
      if (!pair) break
      current = [...current, resolvent(current[pair[0]], current[pair[1]])!]
    }
    assert.equal(current.some((clause) => clause.length === 0), theirs.value.entails)
    assert.equal(modelOf(clauses) === null, theirs.value.entails)
  }
})

test("juntando cualquier pareja se acaba siempre, y sin pasar de 12 cláusulas", () => {
  for (const { clauses } of REASONINGS) {
    const seen = new Set<string>()
    const visit = (current: string[][]) => {
      const key = current.map((clause) => clause.join("∨")).sort().join()
      if (seen.has(key)) return
      seen.add(key)
      assert.ok(current.length <= 12, key)
      if (current.some((clause) => clause.length === 0)) return
      for (const [i, j] of usefulPairs(current)) visit([...current, resolvent(current[i], current[j])!])
    }
    visit(clauses)
  }
})

test("la unificación de los apuntes, paso a paso", () => {
  const [notes, two, different, inside] = UNIFICATIONS.map(({ terms }) => unifyFrames(terms).frames)
  assert.equal(notes.length, 4)
  assert.match(notes[3].note, /X \/ f\(a\), Z \/ a, U \/ g\(Y\)/)
  assert.deepEqual(notes.map((frame) => frame.path), [[0], [1], [2, 0], null])
  assert.match(two[two.length - 1].note, /X \/ a, Y \/ b/)
  assert.equal(different[different.length - 1].tone, "bad")
  assert.equal(inside[inside.length - 1].tone, "bad")
  assert.equal(clashPath(unifyFrames(["p(a)", "p(a)"]).terms[0], unifyFrames(["p(a)", "p(a)"]).terms[1]), null)
})

test("la resolución con predicados llega a la cláusula vacía", () => {
  assert.deepEqual(predicateSteps(), [
    { left: "r(X) ∨ ¬q(X)", right: "¬r(f(X1))", mu: "{X / f(X1)}", result: "¬q(f(X1))" },
    { left: "q(X2) ∨ ¬p(X2)", right: "¬q(f(X1))", mu: "{X2 / f(X1)}", result: "¬p(f(X1))" },
    { left: "p(f(a))", right: "¬p(f(X1))", mu: "{X1 / a}", result: "☐" },
  ])
  const theirs = proveEntailment(["∀X (q(X) ∨ ¬p(X))", "∀X (r(X) ∨ ¬q(X))", "p(f(a))"], "∃X r(f(X))", "support")
  assert.ok(theirs.ok, theirs.ok ? "" : theirs.error)
  assert.match(JSON.stringify(theirs.value), /"clause":\[\]/)
})
