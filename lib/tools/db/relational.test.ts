import assert from "node:assert/strict"
import { describe, test } from "node:test"
import initSqlJs from "sql.js"
import { evaluate, parseProgram, runProgram, toSql, type Expr, type Step, type Table } from "./relational.ts"
import { SAMPLE_DBS, getSampleDb, sampleScript, type Cell } from "./sample-data.ts"

const SQL = await initSqlJs()

const sortedRows = (rows: Cell[][]) => rows.map((row) => JSON.stringify(row)).sort()

// Cada expresión se evalúa con el intérprete y se traduce a SQL para ejecutarla en SQLite de verdad: las
// dos respuestas tienen que dar las mismas filas (el SQLite del navegador es la referencia independiente).
function check(dbId: string, source: string) {
  const db = getSampleDb(dbId)
  const parsed = parseProgram(source)
  assert.ok(parsed.ok, parsed.ok ? "" : parsed.error)
  const statements = parsed.value
  const program = runProgram(statements, db.relations)
  assert.equal(program.error, null, `${source}: ${program.error}`)
  const sqlite = new SQL.Database()
  sqlite.run(sampleScript(db))
  // Las líneas «T ← expr» se convierten en vistas, para que la última se pueda traducir.
  const names = new Set(db.relations.map((r) => r.name.toLowerCase()))
  const env = new Map(program.env)
  const columnsOf = (expr: Expr) => {
    const steps: Step[] = []
    return evaluate(expr, env, steps).columns.map((c) => c.name)
  }
  let finalSql = ""
  for (const [index, statement] of statements.entries()) {
    const sql = toSql(statement.expr, { isBase: (name) => names.has(name.toLowerCase()) || statements.slice(0, index).some((s) => s.name?.toLowerCase() === name.toLowerCase()), columnsOf })
    if (statement.name) {
      sqlite.run(`CREATE VIEW ${statement.name} AS ${sql}`)
      names.add(statement.name.toLowerCase())
    } else finalSql = sql
    if (index === statements.length - 1 && !finalSql) finalSql = `SELECT * FROM ${statement.name}`
  }
  const result = sqlite.exec(finalSql)
  const sqlRows = (result[0]?.values ?? []) as Cell[][]
  const expected = sortedRows(program.result.rows)
  assert.deepEqual(sortedRows(sqlRows), expected, `${source}\n${finalSql}`)
  assert.equal(result[0]?.columns.length ?? program.result.columns.length, program.result.columns.length, `${source}: número de columnas`)
  return program
}

describe("álgebra relacional contra SQLite", () => {
  const cases: [string, string][] = [
    ["empresa", "Empleado"],
    ["empresa", "σ[salario > 2000](Empleado)"],
    ["empresa", "π[nombre, salario](σ[salario >= 2100 ∧ cod_dep = 2](Empleado))"],
    ["empresa", "Empleado ⋈ ρ[cod->cod_dep, nombre->dep](Departamento)"],
    ["empresa", "Empleado ⋈[cod_dep = cod] Departamento"],
    ["empresa", "π[Empleado.nombre, Departamento.nombre](σ[cod_dep = cod](Empleado × Departamento))"],
    ["empresa", "π[cod_dep](Empleado) − π[cod](σ[ciudad = 'Madrid'](Departamento))"],
    ["empresa", "π[cod](σ[ciudad = 'Madrid'](Departamento)) ∪ π[cod](σ[ciudad = 'Oviedo'](Departamento))"],
    ["empresa", "π[cod_dep](σ[salario > 2000](Empleado)) ∩ π[cod_dep](σ[salario < 2200](Empleado))"],
    ["empresa", "π[jefe](Empleado)"],
    ["empresa", "σ[jefe = NULL](Empleado)"],
    ["empresa", "σ[¬(salario > 2000) ∨ nombre = 'Ana'](Empleado)"],
    ["empresa", "π[E.nombre, J.nombre](σ[E.jefe = J.dni](ρ[E](Empleado) × ρ[J](Empleado)))"],
    ["empresa", "ρ[X(a, b, c)](π[dni, nombre, salario](Empleado))"],
    ["empresa", "ALTOS ← σ[salario > 2500](Empleado)\nπ[nombre](ALTOS)"],
    ["universidad", "π[nombre](Alumno ⋈ ρ[id_alumno->id](Matricula) ⋈ ρ[cod->cod_asig, nombre->asig](Asignatura))"],
    ["universidad", "π[id](Alumno) − π[id_alumno](σ[nota >= 5](Matricula))"],
    ["universidad", "σ[nota <> 5 ∧ nota <= 8](Matricula)"],
    ["proveedores", "π[nombre](S ⋈ σ[pn = 'P2'](SP))"],
    ["proveedores", "π[sn](σ[color = 'Rojo'](P ⋈ SP))"],
    ["proveedores", "π[sn](SP) − π[sn](σ[pn <> 'P2'](SP))"],
  ]
  for (const [db, source] of cases) test(`${db}: ${source.replace(/\n/g, " ; ")}`, () => {
    check(db, source)
  })

  test("el resultado intermedio de cada operador queda guardado", () => {
    const program = check("empresa", "π[nombre](σ[salario > 3000](Empleado))")
    assert.deepEqual(program.steps.map((s) => s.operator), ["Selección σ", "Proyección π"])
    assert.deepEqual(program.steps[0].table.rows.length, 2)
    assert.deepEqual(program.result.rows, [["Ana"], ["Elena"]])
  })

  test("la reunión natural quita las filas repetidas y el atributo común", () => {
    const program = check("empresa", "Empleado ⋈ ρ[cod->cod_dep, nombre->dep](Departamento)")
    assert.deepEqual(program.result.columns.map((c) => c.name), ["dni", "nombre", "salario", "cod_dep", "jefe", "dep", "ciudad"])
    assert.equal(program.result.rows.length, 7)
  })

  test("errores del análisis y de la evaluación", () => {
    for (const bad of ["", "σ[](Empleado)", "σ[salario >](Empleado)", "π[nombre](Empleado", "Empleado ∪", "σ[a = 1] Empleado )"]) assert.equal(parseProgram(bad).ok, false, bad)
    const cases = [["Nada", /No existe la relación/], ["π[x](Empleado)", /No existe el atributo x/], ["Empleado ∪ Departamento", /no son compatibles/], ["π[nombre](Empleado × Departamento)", /ambiguo/]] as const
    for (const [source, message] of cases) {
      const parsed = parseProgram(source)
      assert.ok(parsed.ok)
      assert.match(runProgram(parsed.value, getSampleDb("empresa").relations).error ?? "", message, source)
    }
  })

  test("las bases de ejemplo son consistentes", () => {
    for (const db of SAMPLE_DBS) {
      const sqlite = new SQL.Database()
      sqlite.run(sampleScript(db))
      for (const relation of db.relations) assert.equal(sqlite.exec(`SELECT COUNT(*) FROM "${relation.name}"`)[0].values[0][0], relation.rows.length)
    }
  })

  test("σ distingue mayúsculas en el texto y no en los nombres de atributo", () => {
    const program = check("empresa", "σ[NOMBRE = 'Ana'](Empleado)")
    assert.equal(program.result.rows.length, 1)
  })
})

// Tablas sin filas siguen validando los nombres.
test("un atributo inexistente se avisa aunque no haya filas", () => {
  const parsed = parseProgram("σ[zzz = 1](σ[salario > 99999](Empleado))")
  assert.ok(parsed.ok)
  assert.match(runProgram(parsed.value, getSampleDb("empresa").relations).error ?? "", /No existe el atributo zzz/)
  const table: Table = { columns: [], rows: [] }
  assert.equal(table.rows.length, 0)
})
