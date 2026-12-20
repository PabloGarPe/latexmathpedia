import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { abbreviations, abs, app, boundVariables, churchValue, freeVariables, key, parseTerm, reduce, show, v, type Strategy, type Term } from "./lambda.ts"

const parse = (source: string, defs = ""): Term => {
  const result = parseTerm(source, defs)
  if (!result.ok) throw new Error(`${source}: ${result.error}`)
  return result.value.term
}
const normal = (source: string, strategy: Strategy = "normal", maxSteps = 500) => {
  const run = reduce(parse(source), strategy, maxSteps)
  return { run, last: run.steps[run.steps.length - 1].term }
}

suite("lectura y escritura", () => {
  test("asociatividad y alcance de la λ", () => {
    assert.equal(show(parse("a b c")), "a b c")
    assert.equal(key(parse("a b c")), key(app(app(v("a"), v("b")), v("c"))))
    assert.equal(show(parse("a (b c)")), "a (b c)")
    assert.equal(show(parse("λx.x y")), "λx.x y")
    assert.equal(key(parse("λx.x y")), key(abs("x", app(v("x"), v("y")))))
    assert.equal(show(parse("(λx.x) y")), "(λx.x) y")
    assert.equal(show(parse("λx y z.x")), "λx y z.x")
    assert.equal(key(parse("\\x.\\y.x")), key(parse("λxy.x")))
    assert.equal(show(parse("f λx.x")), "f (λx.x)")
  })
  test("nombres, numerales y definiciones del usuario", () => {
    assert.equal(churchValue(parse("3")), 3)
    assert.equal(churchValue(parse("0")), 0)
    assert.equal(key(parse("TRUE")), key(parse("λa b.a")))
    assert.equal(key(parse("DOBLE 3", "DOBLE = λn.PLUS n n")), key(parse("(λn.PLUS n n) 3")))
    assert.equal(key(parse("TRUE", "TRUE = λx y.y")), key(parse("FALSE")))
  })
  test("el término se vuelve a leer igual (propiedad con términos al azar)", () => {
    let seed = 12345
    const random = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff
    const names = ["x", "y", "z", "f", "x'", "y1"]
    const gen = (depth: number): Term => {
      const r = random()
      if (depth === 0 || r < 0.25) return v(names[Math.floor(random() * names.length)])
      if (r < 0.6) return abs(names[Math.floor(random() * names.length)], gen(depth - 1))
      return app(gen(depth - 1), gen(depth - 1))
    }
    for (let i = 0; i < 300; i++) {
      const term = gen(5)
      const text = show(term)
      assert.equal(key(parse(text)), key(term), text)
    }
  })
  test("errores", () => {
    for (const source of ["", "λ.x", "λx x", "(x", "x )", "λx.", "x $", "FOO", "999"]) {
      assert.equal(parseTerm(source, "").ok, false, source)
    }
    assert.equal(parseTerm("A", "A = B\nB = A").ok, false)
    assert.equal(parseTerm("x", "mal").ok, false)
  })
})

suite("variables", () => {
  test("libres y ligadas", () => {
    const t = parse("λx.x y (λy.y z)")
    assert.deepEqual([...freeVariables(t)].sort(), ["y", "z"])
    assert.deepEqual(boundVariables(t), ["x", "y"])
    assert.equal(freeVariables(parse("PLUS")).size, 0)
  })
})

// Normalizador de referencia con índices de De Bruijn y orden normal, escrito aparte.
type DB = { k: "v"; i: number } | { k: "f"; n: string } | { k: "l"; b: DB } | { k: "a"; f: DB; x: DB }
const toDB = (t: Term, env: string[] = []): DB => {
  if (t.t === "var") {
    const at = env.lastIndexOf(t.name)
    return at >= 0 ? { k: "v", i: env.length - 1 - at } : { k: "f", n: t.name }
  }
  if (t.t === "abs") return { k: "l", b: toDB(t.body, [...env, t.param]) }
  return { k: "a", f: toDB(t.fn, env), x: toDB(t.arg, env) }
}
const shift = (t: DB, d: number, c = 0): DB => (t.k === "v" ? (t.i >= c ? { k: "v", i: t.i + d } : t) : t.k === "f" ? t : t.k === "l" ? { k: "l", b: shift(t.b, d, c + 1) } : { k: "a", f: shift(t.f, d, c), x: shift(t.x, d, c) })
const subst = (t: DB, j: number, s: DB): DB => (t.k === "v" ? (t.i === j ? s : t) : t.k === "f" ? t : t.k === "l" ? { k: "l", b: subst(t.b, j + 1, shift(s, 1)) } : { k: "a", f: subst(t.f, j, s), x: subst(t.x, j, s) })
const beta = (lam: DB & { k: "l" }, arg: DB): DB => shift(subst(lam.b, 0, shift(arg, 1)), -1)
function step(t: DB): DB | null {
  if (t.k === "a") {
    if (t.f.k === "l") return beta(t.f, t.x)
    const f = step(t.f)
    if (f) return { k: "a", f, x: t.x }
    const x = step(t.x)
    return x ? { k: "a", f: t.f, x } : null
  }
  if (t.k === "l") {
    const b = step(t.b)
    return b ? { k: "l", b } : null
  }
  return null
}
const dbKey = (t: DB): string => (t.k === "v" ? `#${t.i}` : t.k === "f" ? `v:${t.n}` : t.k === "l" ? `L(${dbKey(t.b)})` : `(${dbKey(t.f)} ${dbKey(t.x)})`)
function referenceNormalForm(t: Term, limit: number): string | null {
  let current = toDB(t)
  for (let i = 0; i < limit; i++) {
    const next = step(current)
    if (!next) return dbKey(current)
    current = next
  }
  return null
}

suite("reducción", () => {
  test("aritmética de Church", () => {
    const cases: [string, number][] = [["PLUS 2 3", 5], ["MULT 3 4", 12], ["POW 2 5", 32], ["SUCC 7", 8], ["PRED 4", 3], ["PRED 0", 0], ["SUB 7 3", 4], ["MULT 0 9", 0]]
    for (const [source, expected] of cases) {
      for (const strategy of ["normal", "applicative"] as const) {
        const { run, last } = normal(source, strategy, 2000)
        assert.equal(run.status, "normal", `${source} ${strategy}`)
        assert.equal(churchValue(last), expected, `${source} ${strategy}`)
      }
    }
  })
  test("booleanos, pares y condicionales", () => {
    assert.equal(key(normal("AND TRUE FALSE").last), key(parse("FALSE")))
    assert.equal(key(normal("OR FALSE TRUE").last), key(parse("TRUE")))
    assert.equal(key(normal("NOT FALSE").last), key(parse("TRUE")))
    assert.equal(key(normal("ISZERO 0").last), key(parse("TRUE")))
    assert.equal(key(normal("ISZERO 3").last), key(parse("FALSE")))
    assert.equal(key(normal("FST (PAIR a b)").last), key(parse("a")))
    assert.equal(key(normal("SND (PAIR a b)").last), key(parse("b")))
    assert.equal(key(normal("IF TRUE a b").last), key(parse("a")))
  })
  test("α-conversión para no capturar", () => {
    const run = reduce(parse("(λx y.x) y"), "normal", 10)
    assert.equal(run.status, "normal")
    assert.deepEqual(run.steps[0].alphas, [{ from: "y", to: "y'" }])
    assert.equal(show(run.steps[1].term), "λy'.y")
    // Sin captura no hay renombrado.
    assert.deepEqual(reduce(parse("(λx y.x) z"), "normal", 10).steps[0].alphas, [])
    // Dos renombrados seguidos no chocan.
    const twice = normal("(λx y.x y) (y y')").last
    assert.equal(key(twice), key(parse("λy''.y y' y''")))
  })
  test("orden normal y aplicativo: K I Ω", () => {
    assert.equal(key(normal("K I OMEGA", "normal").last), key(parse("I")))
    const applicative = normal("K I OMEGA", "applicative", 50)
    assert.equal(applicative.run.status, "loop")
  })
  test("bucle exacto (Ω) y crecimiento sin fin", () => {
    const omega = normal("OMEGA")
    assert.equal(omega.run.status, "loop")
    assert.equal(omega.run.loopTo, 0)
    assert.equal(omega.run.steps.length, 2)
    const grows = normal("(λx.x x x) (λx.x x x)", "normal", 40)
    assert.ok(grows.run.status === "limit" || grows.run.status === "size")
    assert.equal(normal("Y I", "normal", 30).run.status === "normal", false)
  })
  test("recursión con el combinador Y: factorial 3 (solo en orden normal)", () => {
    const fact = "Y (λf n.IF (ISZERO n) 1 (MULT n (f (PRED n)))) 3"
    const run = normal(fact, "normal", 1000)
    assert.equal(run.run.status, "normal")
    assert.equal(churchValue(run.last), 6)
    assert.notEqual(normal(fact, "applicative", 300).run.status, "normal")
  })
  test("coincide con un normalizador de De Bruijn escrito aparte (términos al azar)", () => {
    let seed = 987
    const random = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff
    const names = ["x", "y", "z"]
    const gen = (depth: number, scope: string[]): Term => {
      const r = random()
      if (depth === 0 || r < 0.2) return v(scope.length && random() < 0.85 ? scope[Math.floor(random() * scope.length)] : "w")
      if (r < 0.55) {
        const name = names[Math.floor(random() * names.length)]
        return abs(name, gen(depth - 1, [...scope, name]))
      }
      return app(gen(depth - 1, scope), gen(depth - 1, scope))
    }
    let compared = 0
    for (let i = 0; i < 400; i++) {
      const term = gen(6, [])
      const expected = referenceNormalForm(term, 200)
      const mine = reduce(term, "normal", 200, 3000)
      if (expected == null || mine.status !== "normal") continue
      compared++
      assert.equal(key(mine.steps[mine.steps.length - 1].term), expected, show(term))
      // Church-Rosser: el orden aplicativo, si termina, llega a la misma forma normal.
      const other = reduce(term, "applicative", 400, 3000)
      if (other.status === "normal") assert.equal(key(other.steps[other.steps.length - 1].term), expected, show(term))
    }
    assert.ok(compared > 100, `solo se compararon ${compared}`)
  })
  test("solo se abrevian las definiciones que el usuario ha usado", () => {
    const withK = parseTerm("(λx y.x) y", "")
    assert.ok(withK.ok)
    if (!withK.ok) return
    assert.equal(show(withK.value.term, { fold: abbreviations(withK.value.raw, withK.value.userOrder, withK.value.used) }), "(λx y.x) y")
    const withPlus = parseTerm("PLUS 1 1", "")
    assert.ok(withPlus.ok)
    if (!withPlus.ok) return
    const fold = abbreviations(withPlus.value.raw, withPlus.value.userOrder, withPlus.value.used)
    assert.equal(show(withPlus.value.term, { fold }), "PLUS 1 1")
    assert.ok(withPlus.value.used.has("PLUS") && !withPlus.value.used.has("TRUE"))
  })
  test("la escritura abrevia numerales y definiciones y marca el redex", () => {
    assert.equal(show(parse("PLUS 2 3"), { fold: new Map() }), "(λm n f x.m f (n f x)) 2 3")
    const run = reduce(parse("(λx.x) y"), "normal", 5)
    assert.equal(show(run.steps[0].term, { mark: run.steps[0].redex }), "\u0001(λx.x) y\u0002")
    assert.equal(show(parse("λf x.f (f x)"), { fold: new Map() }), "2")
  })
})
