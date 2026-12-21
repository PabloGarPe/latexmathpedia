import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import * as t from "./finite.ts"

const value = <T,>(parsed: t.Parsed<T>): T => {
  if (!parsed.ok) throw new Error(parsed.error)
  return parsed.value
}
const letters = (n: number) => [..."abcdefg"].slice(0, n)
const subsets = (n: number) => Array.from({ length: 1 << n }, (_, i) => i)

// Todas las topologías de n puntos: se recorren todas las familias que contienen a ∅ y X.
function allTopologies(n: number): t.Space[] {
  const middle = subsets(n).filter((set) => set !== 0 && set !== t.full(n))
  const spaces: t.Space[] = []
  for (let code = 0; code < 2 ** middle.length; code++) {
    const family = [0, ...middle.filter((_, i) => (code >> i) & 1), t.full(n)]
    if (t.checkTopology(family, n).holds) spaces.push(t.generate(letters(n), family))
  }
  return spaces
}
const SPACES = [1, 2, 3, 4].map(allTopologies)

// Las definiciones de los apuntes, con todos los abiertos y sin U_x.
const naive = (space: t.Space) => {
  const n = space.points.length
  const at = (x: number) => space.opens.filter((set) => t.has(set, x))
  const pick = (test: (x: number) => boolean) => space.points.reduce((set, _, x) => (test(x) ? set | (1 << x) : set), 0)
  return {
    interior: (a: number) => pick((x) => at(x).some((u) => (u & ~a) === 0)),
    closure: (a: number) => pick((x) => at(x).every((u) => (u & a) !== 0)),
    boundary: (a: number) => pick((x) => at(x).every((u) => (u & a) !== 0 && (u & ~a & t.full(n)) !== 0)),
    derived: (a: number) => pick((x) => at(x).every((u) => (u & ~(1 << x) & a) !== 0)),
    isolated: (a: number) => pick((x) => t.has(a, x) && at(x).some((u) => (u & a) === 1 << x)),
    connected: (a: number) => !space.opens.some((u) => space.opens.some((v) => (u & a) !== 0 && (v & a) !== 0 && (u & v & a) === 0 && (a & ~(u | v)) === 0)),
  }
}

suite("topologías finitas", () => {
  test("número de topologías, de topologías T0, conexas y de clases de homeomorfía (OEIS A000798, A001035, A001929 y A001930)", () => {
    assert.deepEqual(SPACES.map((list) => list.length), [1, 4, 29, 355])
    assert.deepEqual(SPACES.map((list) => list.filter((space) => t.separation(space)[0].holds).length), [1, 3, 19, 219])
    assert.deepEqual(SPACES.map((list) => list.filter((space) => t.components(space).length === 1).length), [1, 3, 19, 233])
    const classes = SPACES.map((list) => {
      const representatives: t.Space[] = []
      for (const space of list) if (!representatives.some((other) => t.homeomorphisms(space, other).count > 0)) representatives.push(space)
      return representatives.length
    })
    assert.deepEqual(classes, [1, 3, 9, 33])
  })

  test("los conjuntos destacados coinciden con sus definiciones en las 389 topologías de hasta 4 puntos", () => {
    for (const space of SPACES.flat()) {
      const slow = naive(space)
      for (const a of subsets(space.points.length)) {
        assert.equal(t.interior(space, a), slow.interior(a))
        assert.equal(t.closure(space, a), slow.closure(a))
        assert.equal(t.boundary(space, a), slow.boundary(a))
        assert.equal(t.derived(space, a), slow.derived(a))
        assert.equal(t.isolated(space, a), slow.isolated(a))
        if (a) assert.equal(t.components(space, a).length === 1, slow.connected(a))
      }
    }
  })

  test("las componentes forman una partición en conexos y no se pueden juntar", () => {
    for (const space of SPACES.flat()) {
      const parts = t.components(space)
      assert.equal(parts.reduce((x, y) => x + y, 0), t.full(space.points.length))
      const slow = naive(space)
      for (const part of parts) {
        assert.ok(slow.connected(part))
        for (const other of parts) if (other !== part) assert.ok(!slow.connected(part | other))
      }
    }
  })

  test("separación: con la definición, y en un espacio finito T1 es discreto", () => {
    for (const space of SPACES.flat()) {
      const n = space.points.length
      const points = letters(n).map((_, i) => i)
      const result = Object.fromEntries(t.separation(space).map((item) => [item.id, item.holds]))
      const pairs = points.flatMap((x) => points.filter((y) => y !== x).map((y) => [x, y]))
      const separated = (a: number, b: number) => space.opens.some((u) => t.contains(u, a) && space.opens.some((v) => t.contains(v, b) && (u & v) === 0))
      const closed = t.closedSets(space)
      assert.equal(result.T0, pairs.every(([x, y]) => space.opens.some((u) => t.has(u, x) !== t.has(u, y))))
      assert.equal(result.T1, pairs.every(([x, y]) => space.opens.some((u) => t.has(u, x) && !t.has(u, y))))
      assert.equal(result.T2, pairs.every(([x, y]) => separated(1 << x, 1 << y)))
      assert.equal(result.regular, closed.every((c) => points.every((x) => t.has(c, x) || separated(1 << x, c))))
      assert.equal(result.normal, closed.every((c) => closed.every((d) => (c & d) !== 0 || separated(c, d))))
      assert.equal(result.T1, space.opens.length === 2 ** n)
    }
  })

  test("en el retículo de abiertos cada línea une dos filas seguidas", () => {
    for (const space of SPACES.flat()) {
      const { rows, covers } = t.latticeRows(space)
      const row = (set: number) => rows.findIndex((list) => list.includes(set))
      assert.deepEqual([rows[0], rows[rows.length - 1]], [[0], [t.full(space.points.length)]])
      for (const [small, big] of covers) assert.equal(row(big), row(small) + 1)
    }
  })

  test("la base mínima genera la topología y toda base la contiene", () => {
    for (const space of SPACES[2]) {
      const base = t.minimalBase(space)
      assert.ok(t.checkBase(base, 3).holds)
      assert.ok(t.sameOpens(t.generate(space.points, base), space))
      for (const removed of base) {
        const rest = space.opens.filter((set) => set !== removed)
        const union = rest.filter((set) => t.contains(removed, set)).reduce((x, y) => x | y, 0)
        assert.notEqual(union, removed)
      }
    }
  })
})

suite("aplicaciones y construcciones", () => {
  const maps = (n: number, m: number) => Array.from({ length: m ** n }, (_, code) => Array.from({ length: n }, (_, i) => Math.floor(code / m ** i) % m))

  test("cuatro caracterizaciones de la continuidad y las definiciones, en todas las aplicaciones de 3 a 2 y de 2 a 3 puntos", () => {
    for (const [a, b] of [[2, 1], [1, 2], [2, 2]] as const) {
      for (const x of SPACES[a]) for (const y of SPACES[b]) for (const map of maps(a + 1, b + 1)) {
        const report = t.analyseMap(x, y, map)
        const pre = (set: number) => map.reduce((mask, image, i) => (t.has(set, image) ? mask | (1 << i) : mask), 0)
        assert.equal(report.continuous, y.opens.every((v) => x.opens.includes(pre(v))))
        assert.equal(report.continuous, t.closedSets(y).every((c) => t.isClosed(x, pre(c))))
        assert.equal(report.continuous, subsets(a + 1).every((w) => t.contains(t.closure(y, t.image(map, w)), t.image(map, t.closure(x, w)))))
        assert.equal(report.continuous, report.continuousAt === t.full(a + 1))
        if (report.homeomorphism) assert.ok(report.embedding && report.identification && report.closed)
        if (report.continuous && report.surjective && report.open) assert.ok(report.identification)
        const imageSpace = t.subspace(y, t.image(map, t.full(a + 1)))
        const inside = t.members(t.image(map, t.full(a + 1)))
        const corestricted = t.analyseMap(x, imageSpace, map.map((image) => inside.indexOf(image)))
        assert.equal(report.embedding, corestricted.homeomorphism)
      }
    }
  })

  test("subespacio, producto, suma, cociente e inicial contra su definición con abiertos", () => {
    for (const x of SPACES[2]) {
      for (const set of subsets(3).slice(1)) {
        const kept = t.members(set)
        const expected = new Set(x.opens.map((u) => kept.map((i) => (t.has(u, i) ? "1" : "0")).join("")))
        const sub = t.subspace(x, set)
        assert.deepEqual(new Set(sub.opens.map((u) => kept.map((_, i) => (t.has(u, i) ? "1" : "0")).join(""))), expected)
      }
      for (const y of SPACES[1]) {
        const xy = t.product(x, y)
        const boxes = x.opens.flatMap((u) => y.opens.map((v) => t.members(u).flatMap((i) => t.members(v).map((j) => 1 << (i * 2 + j))).reduce((p, q) => p | q, 0)))
        assert.ok(t.sameOpens(xy, t.generate(xy.points, boxes)))
        assert.equal(t.components(xy).length, t.components(x).length * t.components(y).length)
        const total = t.sum(x, y)
        assert.equal(total.opens.length, x.opens.length * y.opens.length)
        // El producto es la topología inicial de las proyecciones.
        const p1 = xy.points.map((_, k) => Math.floor(k / 2))
        const p2 = xy.points.map((_, k) => k % 2)
        assert.ok(t.sameOpens(xy, t.initialTopology(xy.points, [{ map: p1, target: x }, { map: p2, target: y }]).space))
      }
      for (const partition of [[0b011, 0b100], [0b101, 0b010], [0b111], [1, 2, 4]]) {
        const { space, saturatedOpens } = t.quotient(x, partition)
        assert.equal(space.opens.length, saturatedOpens.length)
        if (t.components(x).length === 1) assert.equal(t.components(space).length, 1)
      }
    }
  })
})

suite("ejemplos de los apuntes", () => {
  const abcde = letters(5)
  const parse = (text: string, points = abcde) => value(t.parseFamily(text, points))
  const text = (set: number, points = abcde) => t.setText(set, points)

  test("PA 24: tal como está escrita no es una topología, falta {a, c, d, e}", () => {
    const check = t.checkTopology(parse("{X, ∅, {a}, {c, d}, {a, c, d}, {c, d, e}}"), 5)
    assert.equal(check.holds, false)
    assert.equal(text(check.union!.result), "{a, c, d, e}")
    assert.equal(check.intersection, null)
  })

  test("PA 26: falta {1}, y {1, 2, 3} no es entorno de 3", () => {
    const points = ["1", "2", "3", "4", "5"]
    const family = parse("τ = {∅, X, {1,2}, {1,2,5}, {1,3,4}, {1,2,3,4}}", points)
    const check = t.checkTopology(family, 5)
    assert.equal(text(check.intersection!.result, points), "{1}")
    const space = t.generate(points, family)
    assert.deepEqual(t.neighbourhoods(space, 2).map((set) => text(set, points)), ["{1, 3, 4}", "{1, 2, 3, 4}", "{1, 3, 4, 5}", "X"])
  })

  test("PA 52: A = {a, d, e} no es conexo", () => {
    const space = t.generate(abcde, parse("{X, ∅, {a,b,c}, {c,d,e}, {c}}"))
    assert.equal(t.checkTopology(space.opens, 5).holds, true)
    assert.deepEqual(t.components(space, value(t.parseSubset("{a, d, e}", abcde))).map((set) => text(set)), ["{a}", "{d, e}"])
  })

  test("tema 4: la suma tiene 9 abiertos, y la saturación de {a, d} es todo", () => {
    const x = t.generate(["a", "b"], [1])
    const y = t.generate(["c", "d"], [1])
    assert.equal(t.sum(x, y).opens.length, 9)
    const partition = value(t.parsePartition("{a, b, c}, {d, e}", abcde))
    assert.equal(text(t.saturation(partition, value(t.parseSubset("a d", abcde)))), "X")
    assert.equal(text(t.saturation(partition, value(t.parseSubset("a", abcde)))), "{a, b, c}")
  })

  test("Sierpinski: T0, no T1, conexo", () => {
    const space = t.generate(["0", "1"], [2])
    assert.deepEqual(t.separation(space).filter((item) => item.holds).map((item) => item.id), ["T0", "normal"])
    assert.equal(t.components(space).length, 1)
  })
})

suite("lectura", () => {
  test("familias con y sin llaves exteriores", () => {
    const points = letters(3)
    for (const text of ["∅, X, {a}", "{∅, X, {a}}", "τ = {∅, {a}, X}", "{a} ∅ X", "{{a}, X, {}}", "{X, ∅, {a}}"]) assert.deepEqual(value(t.parseFamily(text, points)), [0, 1, 7], text)
    assert.deepEqual(value(t.parseFamily("{a, b}", points)), [3])
    assert.deepEqual(value(t.parseFamily("{X, ∅}", points)), [0, 7])
    assert.deepEqual(value(t.parseFamily("{a, b}, {c}", points)), [4, 3])
    assert.deepEqual(value(t.parseFamily("", points)), [])
  })
  test("errores", () => {
    const points = letters(3)
    assert.equal(t.parseFamily("{a, z}", points).ok, false)
    assert.equal(t.parseFamily("a, b", points).ok, false)
    assert.equal(t.parsePoints("a b a").ok, false)
    assert.equal(t.parsePoints("a b c d e f g h").ok, false)
    assert.equal(t.parseMap("a→1", ["a", "b"], ["1"]).ok, false)
    assert.equal(t.parseMap("a→1, a→2, b→1", ["a", "b"], ["1", "2"]).ok, false)
    assert.equal(t.parsePartition("{a, b}, {b, c}", points).ok, false)
  })
  test("aplicaciones", () => {
    for (const text of ["a→1, b→2", "a->1 b->2", "a ↦ 1; b ↦ 2", "a=1, b=2"]) assert.deepEqual(value(t.parseMap(text, ["a", "b"], ["1", "2"])), [0, 1], text)
  })
})
