import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { fraction } from "../algebra/fraction.ts"
import * as r from "./real-line.ts"

const parse = (text: string) => {
  const set = r.parseLineSet(text)
  if (!set.ok) throw new Error(`${text}: ${set.error}`)
  return set.value
}
const ids = r.LINE_TOPOLOGIES.map((item) => item.id)
const operators = { int: r.interior, cl: r.closure, fr: r.boundary, der: r.derived }

// Todos los conjuntos con cortes en 0, 1 y 2: 2⁷.
const ALL = Array.from({ length: 128 }, (_, code): r.LineSet => ({ cuts: [0, 1, 2].map((x) => fraction(x)), cells: Array.from({ length: 7 }, (_, i) => ((code >> i) & 1) === 1) }))

suite("lectura y escritura", () => {
  test("ida y vuelta", () => {
    for (const [text, expected] of [
      ["(0,1] ∪ {3} U [4, inf)", "(0, 1] ∪ {3} ∪ [4, ∞)"],
      ["R \\ {0}", "(−∞, 0) ∪ (0, ∞)"],
      ["(0; 1,5)", "(0, 3/2)"],
      ["{1, 2, 3}", "{1, 2, 3}"],
      ["[0,1) ∪ {1}", "[0, 1]"],
      ["(-∞, -1/2]", "(−∞, −1/2]"],
      ["(1, 1)", "∅"],
      ["(-∞,0) u [0,∞)", "ℝ"],
    ]) assert.equal(r.lineText(parse(text)), expected, text)
    for (const set of ALL) if (!r.isEmpty(set)) assert.ok(r.sameSet(parse(r.lineText(set)), set))
  })
  test("errores", () => {
    for (const text of ["", "(0,1,5)", "(2,1)", "[−∞, 0)", "{∞}", "(0,1) (2,3)", "(0,1) ∪", "∪ (0,1)", "hola", "(a, 1)"]) assert.equal(r.parseLineSet(text).ok, false, text)
  })
})

suite("operadores", () => {
  test("ejemplos conocidos con A = (0, 1] ∪ {3}", () => {
    const a = parse("(0,1] ∪ {3}")
    const expected: Record<r.LineTopology, [string, string, string]> = {
      usual: ["(0, 1)", "[0, 1] ∪ {3}", "[0, 1]"],
      sorgenfrey: ["(0, 1)", "[0, 1] ∪ {3}", "[0, 1)"],
      superior: ["(0, 1]", "(0, 1] ∪ {3}", "(0, 1]"],
      derechas: ["∅", "(−∞, 3]", "(−∞, 3)"],
      izquierdas: ["∅", "(0, ∞)", "(0, ∞)"],
      semirrectas: ["∅", "(−∞, 3]", "(−∞, 3)"],
      cofinita: ["∅", "ℝ", "ℝ"],
      discreta: ["(0, 1] ∪ {3}", "(0, 1] ∪ {3}", "∅"],
      indiscreta: ["∅", "ℝ", "ℝ"],
    }
    for (const id of ids) assert.deepEqual([r.interior(a, id), r.closure(a, id), r.derived(a, id)].map(r.lineText), expected[id], id)
  })

  test("axiomas de Kuratowski, dualidad y relación con la frontera, en los 128 conjuntos y las 9 topologías", () => {
    for (const id of ids) {
      assert.ok(r.isEmpty(r.closure(r.EMPTY, id)))
      for (const a of ALL) {
        const closed = r.closure(a, id)
        assert.ok(r.isEmpty(r.difference(a, closed)))
        assert.ok(r.isClosed(closed, id))
        assert.ok(r.isOpen(r.interior(a, id), id))
        assert.ok(r.sameSet(closed, r.union(a, r.derived(a, id))))
        assert.ok(r.sameSet(r.interior(a, id), r.difference(a, r.boundary(a, id))))
        assert.equal(r.isOpen(a, id), r.isClosed(r.complement(a), id))
      }
      for (let i = 0; i < ALL.length; i += 5) for (let j = 0; j < ALL.length; j += 3) {
        assert.ok(r.sameSet(r.closure(r.union(ALL[i], ALL[j]), id), r.union(r.closure(ALL[i], id), r.closure(ALL[j], id))))
      }
    }
  })

  test("una topología más fina tiene más interior y menos clausura", () => {
    for (const a of ids) for (const b of ids) if (r.isCoarser(a, b)) for (const set of ALL) {
      assert.ok(r.isEmpty(r.difference(r.interior(set, a), r.interior(set, b))), `${a} ${b}`)
      assert.ok(!r.isOpen(set, a) || r.isOpen(set, b))
    }
  })

  test("los intervalos básicos son abiertos solo donde toca", () => {
    const opens = (text: string) => ids.filter((id) => r.isOpen(parse(text), id))
    assert.deepEqual(opens("(0,1)"), ["usual", "sorgenfrey", "superior", "discreta"])
    assert.deepEqual(opens("[0,1)"), ["sorgenfrey", "discreta"])
    assert.deepEqual(opens("(0,1]"), ["superior", "discreta"])
    assert.deepEqual(opens("[0,∞)"), ["sorgenfrey", "derechas", "discreta"])
    assert.deepEqual(opens("(0,∞)"), ["usual", "sorgenfrey", "superior", "derechas", "semirrectas", "discreta"])
    assert.deepEqual(opens("ℝ\\{0}"), ["usual", "sorgenfrey", "superior", "cofinita", "discreta"])
  })

  test("todos los operadores dan conjuntos ya simplificados", () => {
    for (const id of ids) for (const operate of Object.values(operators)) for (const a of ALL) {
      const set = operate(a, id)
      assert.deepEqual(r.simplify(set), set)
    }
  })
})

suite("compacidad y conexión", () => {
  test("TG4: en las semirrectas (r, ∞), C₁ y C₂ son compactos y su intersección no", () => {
    const [c1, c2] = [parse("{50} ∪ (100, ∞)"), parse("{75} ∪ (100, ∞)")]
    assert.deepEqual([c1, c2, r.intersection(c1, c2)].map((set) => r.compactness(set, "semirrectas").holds), [true, true, false])
  })
  test("en ℝ usual", () => {
    for (const [text, expected] of [["[0,1] ∪ {3}", true], ["(0,1]", false], ["[0,∞)", false], ["{1,2}", true]] as const) assert.equal(r.compactness(parse(text), "usual").holds, expected, text)
  })
  test("un compacto en una topología lo es en las menos finas, y un conexo también", () => {
    for (const a of ids) for (const b of ids) if (r.isCoarser(a, b)) for (const set of ALL) {
      if (r.isEmpty(set)) continue
      if (r.compactness(set, b).holds) assert.ok(r.compactness(set, a).holds, `${a} ${b} ${r.lineText(set)}`)
      if (r.connection(set, b).holds) assert.ok(r.connection(set, a).holds, `${a} ${b} ${r.lineText(set)}`)
    }
  })
  test("en las topologías T2 los compactos son cerrados", () => {
    for (const id of ids) if (r.LINE_PROPERTIES[id].t2) for (const set of ALL) if (r.compactness(set, id).holds) assert.ok(r.isClosed(set, id))
  })
  test("la desconexión cumple las seis condiciones de la definición 6.3", () => {
    for (const id of ids) for (const set of ALL) {
      if (r.isEmpty(set)) continue
      const { holds, separation } = r.connection(set, id)
      assert.equal(holds, separation === null)
      if (!separation) continue
      const [u, v] = separation
      const where = `${id} ${r.lineText(set)}: ${r.lineText(u)} | ${r.lineText(v)}`
      assert.ok(r.isOpen(u, id) && r.isOpen(v, id), where)
      assert.ok(!r.isEmpty(r.intersection(u, set)) && !r.isEmpty(r.intersection(v, set)), where)
      assert.ok(r.isEmpty(r.difference(set, r.union(u, v))), where)
      assert.ok(r.isEmpty(r.intersection(set, r.intersection(u, v))), where)
    }
  })
  test("las propiedades de la tabla no se contradicen", () => {
    for (const id of ids) {
      const p = r.LINE_PROPERTIES[id]
      assert.ok((!p.t2 || p.t1) && (!p.t1 || p.t0) && (!p.second || (p.first && p.separable && p.lindelof)) && (!p.compact || p.lindelof), id)
      assert.equal(p.compact, r.compactness(r.LINE, id).holds, id)
      assert.equal(p.connected, r.connection(r.LINE, id).holds, id)
      assert.equal(p.t1, r.isClosed(r.point(fraction(0)), id), id)
    }
  })
  test("comparación", () => {
    assert.equal(r.compareTopologies("usual", "sorgenfrey"), "⊊")
    assert.equal(r.compareTopologies("superior", "usual"), "⊋")
    assert.equal(r.compareTopologies("sorgenfrey", "superior"), "—")
    assert.equal(r.compareTopologies("semirrectas", "derechas"), "⊊")
    assert.equal(r.compareTopologies("usual", "derechas"), "—")
    assert.equal(r.compareTopologies("cofinita", "usual"), "⊊")
  })
})
