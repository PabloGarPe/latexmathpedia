import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { analyze, candidateKeys, closure, decomposeBcnf, minimalCover, parseSchema, projectFds, setToText, synthesize3nf, type Fd } from "./normalization.ts"

function schema(attrs: string, fds: string) {
  const parsed = parseSchema(attrs, fds)
  assert.ok(parsed.ok, parsed.ok ? "" : parsed.error)
  return { ...parsed.value, n: parsed.value.attrs.length }
}
const text = (mask: number, attrs: string[]) => setToText(mask, attrs)

// Búsqueda exhaustiva independiente: superclaves mínimas probando todos los subconjuntos.
function bruteKeys(n: number, fds: Fd[]) {
  const full = (1 << n) - 1
  const supers: number[] = []
  for (let s = 1; s <= full; s++) if (closure(s, fds) === full) supers.push(s)
  return supers.filter((s) => !supers.some((t) => t !== s && (t & s) === t)).sort((a, b) => a - b)
}

describe("normalización", () => {
  test("cierre de atributos", () => {
    const s = schema("ABCDE", "A -> B\nB -> C\nCD -> E")
    assert.equal(text(closure(1, s.fds), s.attrs), "ABC")
    assert.equal(text(closure(0b01001, s.fds), s.attrs), "ABCDE")
  })

  test("claves candidatas a mano: R(A,B,C,D) con A→B, B→C tiene la clave AD", () => {
    const s = schema("ABCD", "A -> B\nB -> C")
    assert.deepEqual(candidateKeys(s.n, s.fds).map((k) => text(k, s.attrs)), ["AD"])
  })

  test("Ullman: R(C,S,Z) con CS→Z y Z→C tiene claves CS y SZ, está en 3FN pero no en BCNF", () => {
    const s = schema("CSZ", "C S -> Z\nZ -> C")
    assert.deepEqual(candidateKeys(s.n, s.fds).map((k) => text(k, s.attrs)).sort(), ["CS", "SZ"])
    const a = analyze(s.n, s.fds, s.attrs)
    assert.equal(a.form, "3FN")
    assert.equal(a.violatesBcnf.length, 1)
  })

  test("2FN: un atributo no primo que depende de parte de la clave", () => {
    const s = schema("ABCD", "A B -> C\nA -> D")
    const a = analyze(s.n, s.fds, s.attrs)
    assert.deepEqual(a.keys.map((k) => text(k, s.attrs)), ["AB"])
    assert.equal(a.form, "1FN")
    assert.equal(a.violates2nf.length, 1)
  })

  test("una dependencia transitiva deja la relación en 2FN", () => {
    const s = schema("ABC", "A -> B\nB -> C")
    assert.equal(analyze(s.n, s.fds, s.attrs).form, "2FN")
  })

  test("recubrimiento mínimo: {A→BC, B→C, A→B, AB→C} → {A→B, B→C}", () => {
    const s = schema("ABC", "A -> B C\nB -> C\nA -> B\nA B -> C")
    const cover = minimalCover(s.fds, s.n).cover
    assert.deepEqual(cover.map((fd) => `${text(fd.lhs, s.attrs)}>${text(fd.rhs, s.attrs)}`).sort(), ["A>B", "B>C"])
  })

  test("el recubrimiento mínimo es equivalente al original", () => {
    const s = schema("ABCDE", "A B -> C D\nC -> D\nD -> E\nA -> C\nB -> E")
    const cover = minimalCover(s.fds, s.n).cover
    for (let m = 1; m < 1 << s.n; m++) assert.equal(closure(m, cover), closure(m, s.fds))
  })

  test("las claves coinciden con una búsqueda exhaustiva (relaciones al azar)", () => {
    let seed = 12345
    const rand = (max: number) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) % max)
    for (let round = 0; round < 60; round++) {
      const n = 3 + rand(4)
      const fds: Fd[] = []
      for (let i = 0; i < 2 + rand(4); i++) {
        const lhs = 1 + rand((1 << n) - 1)
        const rhs = 1 + rand((1 << n) - 1)
        fds.push({ lhs, rhs })
      }
      assert.deepEqual(candidateKeys(n, fds).sort((a, b) => a - b), bruteKeys(n, fds), JSON.stringify({ n, fds }))
    }
  })

  test("síntesis en 3FN: conserva dependencias y cada relación está en 3FN", () => {
    const s = schema("ABCDE", "A -> B C\nC D -> E\nB -> D\nE -> A")
    const d = synthesize3nf(s.n, s.fds, s.attrs)
    assert.equal(d.preservesDependencies, true)
    for (const r of d.schemas) {
      const attrsOf = [...Array(s.n).keys()].filter((i) => r & (1 << i))
      const sub = attrsOf.reduce((m, i) => m | (1 << i), 0)
      // Se proyecta sobre la relación y se comprueba contra una búsqueda de la forma normal con atributos renumerados.
      const projected = projectFds(s.fds, sub)
      const renum = (mask: number) => attrsOf.reduce((m, a, k) => (mask & (1 << a) ? m | (1 << k) : m), 0)
      const local = projected.map((fd) => ({ lhs: renum(fd.lhs), rhs: renum(fd.rhs) }))
      const form = analyze(attrsOf.length, local, attrsOf.map((i) => s.attrs[i])).form
      assert.ok(form === "3FN" || form === "BCNF", `${r}: ${form}`)
    }
  })

  test("descomposición BCNF de R(C,S,Z): pierde CS→Z", () => {
    const s = schema("CSZ", "C S -> Z\nZ -> C")
    const d = decomposeBcnf(s.n, s.fds, s.attrs)
    assert.deepEqual(d.schemas.map((r) => text(r, s.attrs)).sort(), ["CZ", "SZ"])
    assert.equal(d.preservesDependencies, false)
    assert.equal(d.lostFds.length, 1)
  })

  test("una relación ya en BCNF no se descompone", () => {
    const s = schema("ABC", "A -> B C")
    assert.deepEqual(decomposeBcnf(s.n, s.fds, s.attrs).schemas.map((r) => text(r, s.attrs)), ["ABC"])
  })

  test("lectura: nombres largos, flechas y errores", () => {
    const ok = parseSchema("dni, nombre, edad", "dni -> nombre edad")
    assert.ok(ok.ok && ok.value.fds[0].rhs === 0b110)
    for (const bad of [["", "A -> B"], ["A B", ""], ["A B", "A -> Z"], ["A A", "A -> A"], ["A B", "A B"]]) assert.equal(parseSchema(bad[0], bad[1]).ok, false, bad.join("|"))
  })
})
