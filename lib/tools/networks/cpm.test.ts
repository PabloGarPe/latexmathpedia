import assert from "node:assert/strict"
import { describe as suite, it as test } from "node:test"
import { completionProbability, criticalPath, parseActivities, topologicalOrder, type Activity } from "./cpm.ts"
import { seeded } from "./testing.ts"

function activitiesOf(text: string): Activity[] {
  const parsed = parseActivities(text)
  assert.ok(parsed.ok, parsed.ok ? "" : parsed.error)
  return parsed.value
}

// Oráculo: todos los caminos del DAG (de una actividad sin precedentes a una sin sucesoras). La duración es el del
// camino más largo y la holgura de una actividad, T menos el camino más largo que pasa por ella.
function brutePaths(activities: Activity[]): number[][] {
  const n = activities.length
  const successors = activities.map((_, i) => activities.flatMap((other, j) => (other.preds.includes(i) ? [j] : [])))
  const paths: number[][] = []
  const walk = (path: number[]) => {
    const last = path[path.length - 1]
    if (successors[last].length === 0) paths.push(path)
    for (const s of successors[last]) walk([...path, s])
  }
  for (let i = 0; i < n; i++) if (activities[i].preds.length === 0) walk([i])
  return paths
}

const EXAMPLE = "A 3 -\nB 4 A\nC 2 A\nD 5 B\nE 3 C\nF 2 D,E"

suite("Camino crítico", () => {
  test("ejemplo: duración 14 y camino A-B-D-F", () => {
    const activities = activitiesOf(EXAMPLE)
    const result = criticalPath(activities)
    assert.equal(result.duration, 14)
    assert.deepEqual(result.criticalPaths.map((p) => p.map((i) => activities[i].name).join("")), ["ABDF"])
    const byName = Object.fromEntries(activities.map((a, i) => [a.name, result.rows[i]]))
    assert.deepEqual([byName.C.es, byName.C.ef, byName.C.ls, byName.C.lf, byName.C.slack], [3, 5, 7, 9, 4])
    assert.deepEqual([byName.E.es, byName.E.ef, byName.E.ls, byName.E.lf, byName.E.slack], [5, 8, 9, 12, 4])
    assert.equal(byName.A.critical && byName.B.critical && byName.D.critical && byName.F.critical, true)
    assert.equal(byName.C.critical || byName.E.critical, false)
  })

  test("PERT: duraciones esperadas, varianza del camino y probabilidad", () => {
    const activities = activitiesOf("A 2/4/6 -\nB 3/5/13 A\nC 1/2/3 A\nD 2 B,C")
    assert.equal(activities[0].duration, 4)
    assert.equal(activities[1].duration, 6)
    const result = criticalPath(activities)
    assert.equal(result.duration, 12)
    assert.deepEqual(result.criticalPaths, [[0, 1, 3]])
    assert.ok(Math.abs(result.pathVariance - ((4 / 6) ** 2 + (10 / 6) ** 2)) < 1e-12)
    const half = completionProbability(result, 12)
    assert.ok(half !== null && Math.abs(half - 0.5) < 1e-9)
    assert.equal(completionProbability(criticalPath(activitiesOf(EXAMPLE)), 14), null)
  })

  test("varios caminos críticos", () => {
    const result = criticalPath(activitiesOf("A 2 -\nB 3 A\nC 3 A\nD 1 B,C"))
    assert.equal(result.criticalPaths.length, 2)
  })

  test("errores de lectura", () => {
    assert.equal(parseActivities("A 3 B\nB 2 A").ok, false)
    assert.equal(parseActivities("A 3 Z").ok, false)
    assert.equal(parseActivities("A 3 -\nA 4 -").ok, false)
    assert.equal(parseActivities("A tres -").ok, false)
    assert.equal(parseActivities("A 5/3/9 -").ok, false)
  })

  test("coincide con los caminos exhaustivos en proyectos aleatorios", () => {
    const random = seeded(2024)
    for (let run = 0; run < 200; run++) {
      const n = 2 + Math.floor(random() * 7)
      const lines = Array.from({ length: n }, (_, i) => {
        const preds = Array.from({ length: i }, (_, j) => j).filter(() => random() < 0.35)
        return `T${i} ${1 + Math.floor(random() * 9)} ${preds.length ? preds.map((j) => `T${j}`).join(",") : "-"}`
      })
      const activities = activitiesOf(lines.join("\n"))
      const result = criticalPath(activities)
      const paths = brutePaths(activities)
      const length = (path: number[]) => path.reduce((sum, i) => sum + activities[i].duration, 0)
      const duration = Math.max(...paths.map(length))
      assert.equal(result.duration, duration, `proyecto ${run}`)
      activities.forEach((_, i) => {
        const through = Math.max(...paths.filter((p) => p.includes(i)).map(length))
        assert.equal(result.rows[i].slack, duration - through, `holgura de T${i} en ${run}`)
        const before = Math.max(...paths.filter((p) => p.includes(i)).map((p) => length(p.slice(0, p.indexOf(i)))))
        assert.equal(result.rows[i].es, before, `ES de T${i} en ${run}`)
      })
      // Los caminos críticos devueltos son todos los de longitud igual a la duración.
      const expected = paths.filter((p) => length(p) === duration).map((p) => p.join(",")).sort()
      assert.deepEqual(result.criticalPaths.map((p) => p.join(",")).sort(), expected)
      assert.deepEqual(topologicalOrder(activities).length, n)
    }
  })
})
