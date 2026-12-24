import assert from "node:assert/strict"
import test from "node:test"
import initSqlJs from "sql.js"
import {
  aggregate, AGGREGATES, BUYERS, CITIES, CONDITIONS, earnedSum, EMPLOYEES, existsSteps, existsVerdicts, fanOut, FILTERS, filterInOn, filterInWhere,
  groupBy, JOIN_KINDS, joined, joinSteps, PEOPLE, PURCHASES, runFilter, runPipeline, SELLERS,
} from "./sql.ts"

const SQL = await initSqlJs()
const db = new SQL.Database()
db.run("CREATE TABLE vendedores(nombre, obtenido, id); CREATE TABLE compradores(gastado, id); CREATE TABLE empleados(nombre, salario, departamento, edad); CREATE TABLE ciudades(ciudad); CREATE TABLE personas(nombre, ciudad, edad)")
for (const { name, earned, id } of SELLERS) db.run("INSERT INTO vendedores VALUES (?, ?, ?)", [name, earned, id])
for (const { spent, id } of BUYERS) db.run("INSERT INTO compradores VALUES (?, ?)", [spent, id])
for (const { name, salary, dept, age } of EMPLOYEES) db.run("INSERT INTO empleados VALUES (?, ?, ?, ?)", [name, salary, dept, age])
for (const city of CITIES) db.run("INSERT INTO ciudades VALUES (?)", [city])
for (const { name, city, age } of PEOPLE) db.run("INSERT INTO personas VALUES (?, ?, ?)", [name, city, age])

const query = (sql: string) => (db.exec(sql)[0]?.values ?? []) as (string | number | null)[][]
const sorted = (rows: unknown[][]) => rows.map((row) => JSON.stringify(row)).sort()
const same = (ours: unknown[][], sql: string) => assert.deepEqual(sorted(ours), sorted(query(sql)), sql)

test("cada condición deja las mismas parejas que SQLite", () => {
  for (const { sql, fits } of CONDITIONS) {
    const ours = SELLERS.flatMap((v) => BUYERS.filter((c) => fits(v, c)).map((c) => [v.name, c.id]))
    same(ours, `SELECT v.nombre, c.id FROM vendedores v ${sql}`)
  }
})

test("los cuatro tipos de JOIN dan las filas de SQLite, con sus NULL", () => {
  for (const kind of JOIN_KINDS) {
    const ours = joined(kind).map(({ left, right }) => [left === null ? null : SELLERS[left].name, left === null ? null : SELLERS[left].id, right === null ? null : BUYERS[right].id, right === null ? null : BUYERS[right].spent])
    same(ours, `SELECT v.nombre, v.id, c.id, c.gastado FROM vendedores v ${kind} JOIN compradores c ON v.id = c.id`)
  }
  assert.equal(new Set(JOIN_KINDS.map((kind) => joinSteps(kind).length)).size, 1)
})

test("las filas repetidas y la suma inflada salen igual en SQLite", () => {
  for (const kind of ["INNER", "LEFT"] as const)
    for (let luis = 0; luis <= 3; luis++)
      for (let maria = 0; maria <= 3; maria++) {
        const values = [luis, maria].flatMap((count, seller) => PURCHASES[seller].slice(0, count).map((spent) => `SELECT ${spent} AS gastado, '${SELLERS[seller].id}' AS id`))
        const compras = values.length ? values.join(" UNION ALL ") : "SELECT 0 AS gastado, '' AS id WHERE 0"
        const from = `FROM (SELECT * FROM vendedores WHERE nombre <> 'Pedro') v ${kind} JOIN (${compras}) c ON v.id = c.id`
        const rows = fanOut([luis, maria], kind)
        same(rows.map((row) => [SELLERS[row.seller].name, row.spent]), `SELECT v.nombre, c.gastado ${from}`)
        assert.equal(earnedSum(rows), query(`SELECT COALESCE(SUM(v.obtenido), 0) ${from}`)[0][0])
      }
})

test("filtrar en el ON conserva a los tres; en el WHERE, no", () => {
  for (let limit = 0; limit <= 1200; limit += 100) {
    const names = (rows: ReturnType<typeof filterInOn>) => rows.filter((row) => row.kept).map((row) => [SELLERS[row.seller].name, row.spent])
    same(names(filterInOn(limit)), `SELECT v.nombre, c.gastado FROM vendedores v LEFT JOIN compradores c ON v.id = c.id AND c.gastado > ${limit}`)
    same(names(filterInWhere(limit)), `SELECT v.nombre, c.gastado FROM vendedores v LEFT JOIN compradores c ON v.id = c.id WHERE c.gastado > ${limit}`)
  }
})

test("la consulta entera da lo mismo, y en el mismo orden", () => {
  for (const age of [20, 25, 30]) {
    const ours = runPipeline(age).groups.filter((group) => group.rank >= 0).sort((a, b) => a.rank - b.rank).map((group) => [group.key, group.average])
    assert.deepEqual(ours, query(`SELECT departamento, AVG(salario) AS media FROM empleados WHERE edad >= ${age} GROUP BY departamento HAVING AVG(salario) > 2000 ORDER BY media`))
  }
})

test("los grupos y sus funciones de agregación", () => {
  const all = EMPLOYEES.map((_, i) => i)
  for (const { value, text } of AGGREGATES) {
    same(groupBy(all, (e) => e.dept).map(({ key, members }) => [key, aggregate(value, members)]), `SELECT departamento, ${text} FROM empleados GROUP BY departamento`)
    same(groupBy(all, (e) => e.age).map(({ key, members }) => [Number(key), aggregate(value, members)]), `SELECT edad, ${text} FROM empleados GROUP BY edad`)
  }
})

test("cada filtro vale donde toca", () => {
  for (const filter of FILTERS) {
    const where = runFilter(filter, "WHERE")
    const having = runFilter(filter, "HAVING")
    const rows = (result: typeof where) => (result.ok ? result.groups.map(({ key, members }) => [key, members.length, aggregate("AVG", members)]) : [])
    const select = "SELECT departamento, COUNT(nombre), AVG(salario) FROM empleados"
    if (where.ok) same(rows(where), `${select} WHERE ${filter.text} GROUP BY departamento`)
    else assert.throws(() => query(`${select} WHERE ${filter.text} GROUP BY departamento`), /misuse of aggregate/)
    if (having.ok) same(rows(having), `${select} GROUP BY departamento HAVING ${filter.text}`)
    assert.ok(where.ok || having.ok)
  }
  assert.deepEqual(FILTERS.map((filter) => [runFilter(filter, "WHERE").ok, runFilter(filter, "HAVING").ok]), [[false, true], [true, false], [false, true], [true, true]])
})

test("EXISTS se para en cuanto encuentra a alguien", () => {
  for (const age of [20, 32, 50]) {
    const steps = existsSteps(age)
    const found = existsVerdicts(steps, steps.length - 1)
    const inner = `SELECT * FROM personas p WHERE p.ciudad = c.ciudad AND p.edad > ${age}`
    same(CITIES.filter((_, i) => found[i]).map((city) => [city]), `SELECT * FROM ciudades c WHERE EXISTS (${inner})`)
    same(CITIES.filter((_, i) => found[i] === false).map((city) => [city]), `SELECT * FROM ciudades c WHERE NOT EXISTS (${inner})`)
    for (const [i] of CITIES.entries()) assert.equal(steps.filter((step) => step.city === i && step.done).length, 1)
  }
  assert.deepEqual(existsVerdicts(existsSteps(32), 0), [null, null, null])
  assert.deepEqual(existsVerdicts(existsSteps(32), 99), [false, true, true])
})
