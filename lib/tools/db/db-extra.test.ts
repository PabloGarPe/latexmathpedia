import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { chaseFromText } from "./chase.ts"
import { EXAMPLE, parseModel, toSql, toTables } from "./er.ts"
import { analyze, holds, nameSet, parseTable } from "./instance-keys.ts"

const map = (text: string) => {
  const m = parseModel(text)
  assert.ok(m.ok, m.ok ? "" : m.error)
  return { model: m.value, ...toTables(m.value) }
}
const table = (t: string) => {
  const r = parseTable(t)
  assert.ok(r.ok, r.ok ? "" : r.error)
  return r.value
}

suite("entidad-relación a tablas", () => {
  test("el ejemplo: N:M, 1:N y entidad débil", () => {
    const { tables } = map(EXAMPLE)
    const get = (n: string) => tables.find((t) => t.name === n)!
    assert.deepEqual(get("Matricula").columns.filter((c) => c.pk).map((c) => c.name), ["dni", "codigo"])
    assert.ok(get("Matricula").columns.some((c) => c.name === "nota"))
    const asig = get("Asignatura")
    assert.ok(asig.columns.some((c) => c.name === "id" && c.fk && !c.nullable)) // participación total → NOT NULL
    assert.equal(asig.fks[0].table, "Departamento")
    const grupo = get("Grupo")
    assert.deepEqual(grupo.columns.filter((c) => c.pk).map((c) => c.name), ["codigo", "letra"])
    assert.equal(tables.length, 5)
  })
  test("1:1 pone la clave foránea única donde hay participación total", () => {
    const { tables } = map("entidad Persona(*dni)\nentidad Pasaporte(*num)\nrelacion Tiene(Persona 1, Pasaporte 1!)")
    const p = tables.find((t) => t.name === "Pasaporte")!
    assert.ok(p.columns.some((c) => c.name === "dni" && c.fk && c.unique && !c.nullable))
  })
  test("relación ternaria", () => {
    const { tables } = map("entidad A(*a)\nentidad B(*b)\nentidad C(*c)\nrelacion R(A N, B N, C 1)")
    assert.deepEqual(tables.find((t) => t.name === "R")!.columns.filter((c) => c.pk).map((c) => c.name), ["a", "b", "c"])
  })
  test("SQL generado", () => {
    const { tables, model } = map(EXAMPLE)
    const sql = toSql(tables, model)
    assert.match(sql, /CREATE TABLE Matricula/)
    assert.match(sql, /FOREIGN KEY \(dni\) REFERENCES Alumno\(dni\)/)
    assert.match(sql, /PRIMARY KEY \(codigo, letra\)/)
  })
  test("errores", () => {
    assert.equal(parseModel("entidad A(x)").ok, false)
    assert.equal(parseModel("entidad A(*a)\nrelacion R(A N, B N)").ok, false)
    assert.equal(parseModel("debil G(*l)").ok, false)
  })
})

suite("claves de una instancia", () => {
  const t = table("dni,nombre,dept\n1,Ana,A\n2,Ana,A\n3,Luis,B")
  test("claves candidatas y dependencias", () => {
    const a = analyze(t)
    assert.deepEqual(a.candidateKeys.map((m) => nameSet(m, t.attrs)), ["dni"])
    assert.equal(holds(t, 1, 4), true) // dni → dept
    assert.equal(holds(t, 2, 1), false) // nombre → dni no
    assert.ok(a.fds.some((f) => nameSet(f.lhs, t.attrs) === "dni" && nameSet(f.rhs, t.attrs) === "nombre"))
  })
  test("clave compuesta", () => {
    const u = table("a;b;c\n1;1;x\n1;2;y\n2;1;z")
    assert.deepEqual(analyze(u).candidateKeys.map((m) => nameSet(m, u.attrs)).sort(), ["a, b", "c"].sort())
  })
  test("filas duplicadas y errores", () => {
    assert.equal(analyze(table("a,b\n1,2\n1,2")).duplicates, 1)
    assert.equal(parseTable("a,b\n1").ok, false)
  })
})

suite("descomposición sin pérdida (chase)", () => {
  test("R(ABC), A→B: {AB, AC} sin pérdida y {AB, BC} con pérdida", () => {
    const ok = chaseFromText("ABC", "A -> B", "AB, AC")
    assert.ok(ok.ok && ok.value.result.lossless)
    const bad = chaseFromText("ABC", "A -> B", "AB, BC")
    assert.ok(bad.ok && !bad.value.result.lossless)
  })
  test("ejemplo de libro: R(ABCDE) con A→C, B→C, C→D, DE→C, CE→A", () => {
    const r = chaseFromText("ABCDE", "A->C\nB->C\nC->D\nDE->C\nCE->A", "AD, AB, BE, CDE, AE")
    assert.ok(r.ok && r.value.result.lossless) // Ullman: sin pérdida
  })
  test("sin dependencias útiles solo vale si un esquema es toda R", () => {
    const r = chaseFromText("ABC", "A -> B", "AB, C")
    assert.ok(r.ok && !r.value.result.lossless)
  })
  test("la unión debe cubrir R", () => {
    assert.equal(chaseFromText("ABC", "A -> B", "AB, BA").ok, false)
  })
})
