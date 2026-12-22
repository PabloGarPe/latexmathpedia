// Pruebas de la lógica de predicados: unificación, composición, forma de Skolem y resolución general.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import {
  applyTerm,
  clauseText,
  composeSubst,
  parseFormula,
  parseSubstitution,
  parseTerm,
  proveEntailment,
  skolemize,
  skolemNames,
  substText,
  symbolsOf,
  termText,
  unify,
  type Subst,
  type Term,
} from "./predicate.ts"

const term = (text: string): Term => {
  const result = parseTerm(text)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}
const subst = (text: string): Subst => {
  const result = parseSubstitution(text)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}
const umg = (...texts: string[]) => unify(texts.map(term))

suite("unificación", () => {
  test("ejemplos de los apuntes", () => {
    const a = umg("p(X, f(b), a)", "p(a, f(Y), a)")
    assert.ok(a.ok)
    assert.equal(substText(a.mgu), "{X/a, Y/b}")
    const long = umg("p(X, a, f(g(Y)))", "p(f(Z), Z, f(U))")
    assert.ok(long.ok)
    assert.equal(substText(long.mgu), "{X/f(a), Z/a, U/g(Y)}")
    assert.equal(long.steps.length, 4)
  })

  test("fallos: símbolos distintos y comprobación de ocurrencia", () => {
    const clash = umg("p(X)", "q(a)")
    assert.ok(!clash.ok)
    const occurs = umg("p(X, Y)", "p(Y, f(X))")
    assert.ok(!occurs.ok)
    assert.match(occurs.reason, /ocurrencia/)
    assert.ok(!umg("p(X, X)", "p(Y, f(Y))").ok)
    assert.ok(umg("p(X, Y)", "p(Y1, f(X1))").ok)
  })

  test("el unificador hace idénticos todos los términos y es el más general", () => {
    const cases = [
      ["p(X, Y, Z)", "p(f(Y), g(Z), a)"],
      ["q(X, f(X))", "q(Y, Z)"],
      ["r(X, Y)", "r(Y, Z)", "r(a, W)"],
    ]
    for (const texts of cases) {
      const result = umg(...texts)
      assert.ok(result.ok, texts.join(" / "))
      const instances = texts.map((text) => {
        const t = term(text)
        return termText(applyTerm(t, result.mgu))
      })
      assert.equal(new Set(instances).size, 1, instances.join(" | "))
    }
  })
})

suite("composición de sustituciones", () => {
  test("ejemplo de los apuntes: Z queda con g(a, b) porque está en σ₁", () => {
    const result = composeSubst(subst("{Z/g(X, Y)}"), subst("{X/a, Y/b, W/c, Z/d}"))
    assert.equal(substText(result), "{Z/g(a, b), X/a, Y/b, W/c}")
  })

  test("E(σ₁σ₂) = (Eσ₁)σ₂ y se descartan los pares X/X", () => {
    const first = subst("{X/f(Y), Y/Z}")
    const second = subst("{Z/a, Y/b}")
    const expression = term("p(X, Y, Z)")
    assert.equal(termText(applyTerm(expression, composeSubst(first, second))), termText(applyTerm(applyTerm(expression, first), second)))
    assert.equal(substText(composeSubst(subst("{X/Y}"), subst("{Y/X}"))), "{Y/X}")
  })

  test("una sustitución no puede cambiar X por algo que lo contiene", () => {
    assert.ok(!parseSubstitution("{X/f(X)}").ok)
  })
})

suite("forma normal de Skolem", () => {
  const skolem = (text: string) => {
    const formula = parseFormula(text)
    assert.ok(formula.ok, formula.ok ? "" : formula.error)
    const result = skolemize(formula.value, skolemNames(symbolsOf(formula.value)))
    assert.ok(result.ok, result.ok ? "" : result.error)
    return result.value
  }

  test("∀X ∃Y p(X, Y) da una función de Skolem; ∃X ∀Y p(X, Y), una constante", () => {
    assert.deepEqual(skolem("forall X exists Y p(X, Y)").clauses.map(clauseText), ["p(X, f1(X))"])
    assert.deepEqual(skolem("exists X forall Y p(X, Y)").clauses.map(clauseText), ["p(a1, Y)"])
  })

  test("implicación, doble cuantificador y distribución", () => {
    const result = skolem("forall X (p(X) -> exists Y (q(X, Y) & r(Y)))")
    assert.deepEqual(result.clauses.map(clauseText), ["¬p(X) ∨ q(X, f1(X))", "¬p(X) ∨ r(f1(X))"])
  })

  test("la negación cambia los cuantificadores", () => {
    assert.deepEqual(skolem("~forall X (p(X) -> q(X))").clauses.map(clauseText), ["p(a1)", "¬q(a1)"])
  })

  test("los símbolos de Skolem no chocan con los del usuario", () => {
    const result = skolem("exists X (a1(X) & p(X))")
    assert.deepEqual(result.clauses.map(clauseText), ["a1(a2)", "p(a2)"])
  })

  test("una variable sin cuantificar es un error", () => {
    const formula = parseFormula("p(X)")
    assert.ok(formula.ok)
    assert.ok(!skolemize(formula.value, skolemNames(new Set())).ok)
  })

  test("un nombre repetido en dos cuantificadores se renombra", () => {
    const result = skolem("(forall X p(X)) | (forall X q(X))")
    assert.deepEqual(result.clauses.map(clauseText), ["p(X) ∨ q(X1)"])
  })
})

suite("resolución general", () => {
  const prove = (premises: string[], conclusion: string, strategy: "breadth" | "support" = "breadth") => {
    const result = proveEntailment(premises, conclusion, strategy)
    assert.ok(result.ok, result.ok ? "" : result.error)
    return result.value.result
  }

  test("Sócrates", () => {
    const result = prove(["forall X (hombre(X) -> mortal(X))", "hombre(socrates)"], "mortal(socrates)")
    assert.equal(result.refutable, true)
    const last = result.proof![result.proof!.length - 1]
    assert.equal(last.clause.length, 0)
  })

  test("no se sigue: se satura sin la cláusula vacía", () => {
    assert.equal(prove(["p(a)"], "q(a)").refutable, false)
    assert.equal(prove(["forall X exists Y quiere(X, Y)"], "exists Y forall X quiere(X, Y)").refutable, false)
  })

  test("necesita factorización: {p(X), p(Y)} y {¬p(U), ¬p(V)}", () => {
    const result = prove(["forall X forall Y (p(X) | p(Y))", "forall U forall V (~p(U) | ~p(V))"], "")
    assert.equal(result.refutable, true)
  })

  test("la estrategia del conjunto soporte llega a las mismas conclusiones", () => {
    const premises = ["forall X (p(X) -> q(X))", "forall X (q(X) -> r(X))", "p(a)"]
    assert.equal(prove(premises, "r(a)", "support").refutable, true)
    assert.equal(prove(premises, "s(a)", "support").refutable, false)
  })

  test("encadena funciones: ∀X p(X) → p(f(X)), p(a) ⊨ p(f(f(a)))", () => {
    assert.equal(prove(["forall X (p(X) -> p(f(X)))", "p(a)"], "p(f(f(a)))").refutable, true)
  })

  test("cuantificador existencial en la conclusión", () => {
    assert.equal(prove(["forall X (p(X) -> q(X))", "p(a)"], "exists X q(X)").refutable, true)
  })

  test("un conjunto que se expande sin fin se corta", () => {
    const result = prove(["forall X (p(X) -> p(f(X)))", "p(a)"], "q(a)")
    assert.equal(result.refutable, null)
  })
})
