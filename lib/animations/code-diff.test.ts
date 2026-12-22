import assert from "node:assert/strict"
import { test } from "node:test"
import { diffLines } from "./code-diff.ts"

test("el primer paso no tiene marcas", () => {
  assert.deepEqual(diffLines(null, "a\nb"), { marks: [null, null], added: 0, moved: 0, removed: 0 })
})

test("la sangría no es un cambio y las líneas vacías no se marcan", () => {
  assert.deepEqual(diffLines("a;\nb;", "if (x) {\n  a;\n\n  b;\n}").marks, ["new", null, null, null, null])
})

test("una línea llevada a otro sitio es movida, no nueva ni quitada", () => {
  const diff = diffLines("uno();\ndos();\ntres();", "dos();\ntres();\nuno();")
  assert.deepEqual(diff, { marks: [null, null, "moved"], added: 0, moved: 1, removed: 0 })
})

test("una línea cambiada es una nueva y una quitada; las repetidas se cuentan una a una", () => {
  assert.deepEqual(diffLines("f(a, b);", "f(a);"), { marks: ["new"], added: 1, moved: 0, removed: 1 })
  assert.deepEqual(diffLines("x();\ny();", "y();\nx();\nx();"), { marks: [null, "moved", "new"], added: 1, moved: 1, removed: 0 })
})

test("extraer un método: el cuerpo es movido, y el cierre va con la cabecera nueva", () => {
  const before = "class A {\n  void f() {\n    uno();\n    dos();\n    fin();\n  }\n}"
  const after = "class A {\n  void f() {\n    g();\n    fin();\n  }\n\n  void g() {\n    uno();\n    dos();\n  }\n}"
  const { marks, added, moved, removed } = diffLines(before, after)
  assert.deepEqual(marks.slice(0, 5), [null, null, "new", null, null])
  assert.deepEqual(marks.slice(6, 9), ["new", "moved", "moved"])
  assert.deepEqual(marks.slice(9), ["new", null])
  assert.deepEqual([added, moved, removed], [3, 2, 0])
})

test("en textos al azar, lo conservado, lo nuevo y lo quitado cuadran", () => {
  let seed = 7
  const random = (n: number) => (seed = (seed * 16807) % 2147483647) % n
  for (let round = 0; round < 300; round++) {
    const text = () => Array.from({ length: 1 + random(9) }, () => "abcdef"[random(6)]).join("\n")
    const [before, after] = [text(), text()]
    const { marks, added, moved, removed } = diffLines(before, after)
    assert.equal(marks.length, after.split("\n").length)
    const kept = marks.filter((mark) => mark === null).length
    assert.equal(kept + added + moved, marks.length)
    assert.equal(kept + moved + removed, before.split("\n").length)
    const pool = before.split("\n")
    const fresh = after.split("\n").filter((line) => {
      const at = pool.indexOf(line)
      if (at >= 0) pool.splice(at, 1)
      return at < 0
    })
    assert.deepEqual([added, removed], [fresh.length, pool.length])
  }
})
