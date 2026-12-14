// Pruebas de las herramientas de grafos de matemática discreta. Las referencias son búsquedas exhaustivas
// independientes (permutaciones, coloreados, ordenaciones de aristas) sobre grafos aleatorios pequeños con semilla fija.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { adjacencyMatrix, connectedComponents, parseGraph, type Graph } from "../graphs/graph.ts"
import { bipartite, chromaticNumber, greedyColoring, maxClique } from "./coloring.ts"
import { euler, hamilton } from "./euler-hamilton.ts"
import { degreeSummary, reachabilityByPowers, stronglyConnected, warshall } from "./graph-properties.ts"
import { inorder, levelOrder, postorder, preorder, rootedTree, treeMeasures } from "./tree-traversal.ts"

function graph(text: string, directed = false, format: "aristas" | "matriz" = "aristas", weighted = false): Graph {
  const result = parseGraph(text, { format, directed, weighted })
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}

// Generador pseudoaleatorio con semilla (mulberry32).
function random(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function randomGraph(rand: () => number, n: number, p: number, directed: boolean, loops = false): Graph {
  const edges: Graph["edges"] = []
  for (let i = 0; i < n; i++) {
    for (let j = directed ? 0 : i; j < n; j++) {
      if ((i !== j || loops) && rand() < p) edges.push({ from: i, to: j, weight: null })
    }
  }
  return { names: Array.from({ length: n }, (_, i) => String(i + 1)), edges, directed, weighted: false }
}

const permutations = (items: number[]): number[][] => (items.length <= 1 ? [items] : items.flatMap((x, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [x, ...rest])))

suite("lectura", () => {
  test("lista de aristas con varias formas", () => {
    const g = graph("A-B\nB -> C\nC D\nE\nA B")
    assert.deepEqual(g.names, ["A", "B", "C", "D", "E"])
    assert.equal(g.edges.length, 3)
  })
  test("pesos", () => {
    const g = graph("A-B 2,5\nB C 4", false, "aristas", true)
    assert.deepEqual(g.edges.map((e) => e.weight), [2.5, 4])
    assert.equal(parseGraph("A-B", { format: "aristas", directed: false, weighted: true }).ok, false)
  })
  test("A-B y B-A son la misma arista si no es dirigido", () => {
    assert.equal(graph("A-B\nB-A").edges.length, 1)
    assert.equal(graph("A-B\nB-A", true).edges.length, 2)
  })
  test("matriz de adyacencia", () => {
    const g = graph("0 1 1\n1 0 0\n1 0 0", false, "matriz")
    assert.deepEqual(g.names, ["1", "2", "3"])
    assert.deepEqual(adjacencyMatrix(g), [[0, 1, 1], [1, 0, 0], [1, 0, 0]])
    assert.equal(parseGraph("0 1\n0 0", { format: "matriz", directed: false }).ok, false)
    assert.equal(parseGraph("0 1 0\n0 0", { format: "matriz", directed: true }).ok, false)
  })
  test("errores", () => {
    for (const text of ["", "A B C D", "# nada"]) assert.equal(parseGraph(text, { format: "aristas", directed: false }).ok, false, text)
  })
})

suite("grados", () => {
  test("lema del apretón de manos con bucles", () => {
    const rand = random(1)
    for (let t = 0; t < 40; t++) {
      const g = randomGraph(rand, 2 + Math.floor(rand() * 7), 0.4, false, true)
      assert.equal(degreeSummary(g).sum, 2 * g.edges.length)
    }
  })
  test("dirigido: suma de entradas = suma de salidas = aristas", () => {
    const g = graph("A->B\nA->C\nB->C\nC->A\nC->C", true)
    const { rows } = degreeSummary(g)
    assert.equal(rows.reduce((a, r) => a + r.inDegree, 0), 5)
    assert.equal(rows.reduce((a, r) => a + r.outDegree, 0), 5)
    assert.deepEqual(rows.map((r) => [r.inDegree, r.outDegree]), [[1, 2], [1, 1], [3, 2]])
  })
  test("regular y secuencia", () => {
    const k4 = graph("1-2\n1-3\n1-4\n2-3\n2-4\n3-4")
    assert.equal(degreeSummary(k4).regular, 3)
    assert.deepEqual(degreeSummary(graph("A-B\nA-C\nA-D")).sequence, [3, 1, 1, 1])
  })
  test("componentes", () => {
    assert.deepEqual(connectedComponents(graph("A-B\nC-D\nE")), [[0, 1], [2, 3], [4]])
  })
})

suite("accesibilidad", () => {
  // Alcanzabilidad por búsqueda en anchura desde cada nodo (camino de longitud >= 1).
  function bfsReach(g: Graph): boolean[][] {
    const n = g.names.length
    return Array.from({ length: n }, (_, s) => {
      const seen = Array<boolean>(n).fill(false)
      const queue: number[] = []
      const push = (from: number) =>
        g.edges.forEach((e) => {
          if (e.from === from && !seen[e.to]) (seen[e.to] = true), queue.push(e.to)
          if (!g.directed && e.to === from && !seen[e.from]) (seen[e.from] = true), queue.push(e.from)
        })
      push(s)
      for (let i = 0; i < queue.length; i++) push(queue[i])
      return seen
    })
  }
  test("potencias booleanas y Warshall coinciden con la búsqueda en anchura", () => {
    const rand = random(7)
    for (let t = 0; t < 60; t++) {
      const g = randomGraph(rand, 1 + Math.floor(rand() * 7), 0.25, t % 2 === 0, true)
      const expected = bfsReach(g)
      assert.deepEqual(reachabilityByPowers(g).reachability, expected, `potencias ${t}`)
      assert.deepEqual(warshall(g).reachability, expected, `warshall ${t}`)
    }
  })
  test("ejemplo: 1→2→3→1 y 3→4", () => {
    const g = graph("1->2\n2->3\n3->1\n3->4", true)
    const { reachability } = warshall(g)
    assert.deepEqual(reachability[0], [true, true, true, true])
    assert.deepEqual(reachability[3], [false, false, false, false])
    assert.deepEqual(stronglyConnected(g, reachability), [[0, 1, 2], [3]])
  })
  test("Warshall indica qué se añade en cada paso", () => {
    const g = graph("1->2\n2->3", true)
    const steps = warshall(g).steps
    assert.deepEqual(steps[1].added, [[0, 2]])
    assert.equal(steps[0].added.length + steps[2].added.length, 0)
  })
})

suite("Euler", () => {
  // Fuerza bruta: ¿existe un recorrido que use cada arista una vez? Se prueba desde cada nodo.
  function bruteEuler(g: Graph, circuit: boolean): boolean {
    const m = g.edges.length
    const used = Array<boolean>(m).fill(false)
    const walk = (node: number, count: number, start: number): boolean => {
      if (count === m) return !circuit || node === start
      for (let i = 0; i < m; i++) {
        if (used[i]) continue
        const e = g.edges[i]
        let next = -1
        if (e.from === node) next = e.to
        else if (!g.directed && e.to === node) next = e.from
        if (next < 0) continue
        used[i] = true
        const ok = walk(next, count + 1, start)
        used[i] = false
        if (ok) return true
      }
      return false
    }
    return g.names.some((_, start) => walk(start, 0, start))
  }
  test("existencia y recorrido válido frente a la fuerza bruta", () => {
    const rand = random(11)
    for (let t = 0; t < 120; t++) {
      const g = randomGraph(rand, 2 + Math.floor(rand() * 4), 0.55, t % 3 === 0, true)
      if (g.edges.length === 0 || g.edges.length > 9) continue
      const result = euler(g)
      assert.equal(result.kind === "circuit", bruteEuler(g, true), `circuito ${t}`)
      assert.equal(result.kind !== "none", bruteEuler(g, false), `camino ${t}`)
      if (result.kind === "none") continue
      // El recorrido usa cada arista exactamente una vez y es continuo.
      assert.equal(result.path.length, g.edges.length + 1)
      assert.deepEqual([...result.edgeOrder].sort((a, b) => a - b), g.edges.map((_, i) => i))
      result.edgeOrder.forEach((index, step) => {
        const e = g.edges[index]
        const a = result.path[step]
        const b = result.path[step + 1]
        assert.ok((e.from === a && e.to === b) || (!g.directed && e.from === b && e.to === a), `paso ${step} del grafo ${t}`)
      })
      if (result.kind === "circuit") assert.equal(result.path[0], result.path.at(-1))
    }
  })
  test("Königsberg no tiene recorrido; un grafo con dos nodos impares sí", () => {
    const result = euler(graph("A-B\nA-C\nA-D\nB-C\nC-D"))
    // En A-B, A-C, A-D, B-C, C-D los nodos A y C tienen grado 3 y B y D, grado 2.
    assert.equal(result.kind, "trail")
    assert.deepEqual(result.oddNodes, [0, 2])
    const konigsberg: Graph = { names: ["N", "S", "I", "E"], directed: false, weighted: false, edges: [[0, 2], [0, 2], [1, 2], [1, 2], [0, 3], [1, 3], [2, 3]].map(([from, to]) => ({ from, to, weight: null })) }
    assert.equal(euler(konigsberg).kind, "none")
  })
  test("grado par y conexo: circuito", () => {
    assert.equal(euler(graph("A-B\nB-C\nC-A")).kind, "circuit")
    assert.equal(euler(graph("A-B\nB-C\nD-E\nE-F\nF-D\nC-A")).kind, "none")
  })
})

suite("Hamilton", () => {
  function bruteHamilton(g: Graph) {
    const n = g.names.length
    const has = (a: number, b: number) => g.edges.some((e) => (e.from === a && e.to === b) || (!g.directed && e.from === b && e.to === a))
    const paths = permutations([...Array(n).keys()]).filter((p) => p.every((v, i) => i === 0 || (has(p[i - 1], v) && p[i - 1] !== v)))
    const cycleOk = n >= (g.directed ? 2 : 3)
    return { path: paths.length > 0, cycle: cycleOk && paths.some((p) => has(p[n - 1], p[0]) && p[n - 1] !== p[0]) }
  }
  test("existencia frente a todas las permutaciones", () => {
    const rand = random(23)
    for (let t = 0; t < 150; t++) {
      const n = 1 + Math.floor(rand() * 6)
      const g = randomGraph(rand, n, 0.45, t % 2 === 0, true)
      const result = hamilton(g)
      const brute = bruteHamilton(g)
      assert.equal(result.incomplete, false)
      assert.equal(result.path != null, brute.path, `camino ${t}`)
      assert.equal(result.cycle != null, brute.cycle, `ciclo ${t}`)
      if (result.path) assert.equal(new Set(result.path).size, n)
      if (result.cycle) assert.equal(result.cycle.length, n + 1)
    }
  })
  test("el grafo de Petersen tiene camino pero no ciclo", () => {
    const petersen = graph("0-1\n1-2\n2-3\n3-4\n4-0\n0-5\n1-6\n2-7\n3-8\n4-9\n5-7\n7-9\n9-6\n6-8\n8-5")
    const result = hamilton(petersen)
    assert.ok(result.path)
    assert.equal(result.cycle, null)
  })
})

suite("bipartito y coloreado", () => {
  function bruteChromatic(g: Graph): number {
    const n = g.names.length
    // Con un bucle no hay coloreado posible.
    if (g.edges.some((e) => e.from === e.to)) return Infinity
    for (let k = 1; k <= n; k++) {
      const colors = Array<number>(n).fill(0)
      const total = k ** n
      for (let code = 0; code < total; code++) {
        let c = code
        for (let i = 0; i < n; i++) {
          colors[i] = c % k
          c = Math.floor(c / k)
        }
        if (g.edges.every((e) => colors[e.from] !== colors[e.to])) return k
      }
    }
    return 0
  }
  test("bipartito frente a los 2-coloreados posibles", () => {
    const rand = random(31)
    for (let t = 0; t < 120; t++) {
      const g = randomGraph(rand, 1 + Math.floor(rand() * 7), 0.3, false, t % 10 === 0)
      const result = bipartite(g)
      assert.equal(result.bipartite, bruteChromatic(g) <= 2, `grafo ${t}`)
      if (result.sides) assert.ok(g.edges.every((e) => result.side[e.from] !== result.side[e.to]))
      else {
        // El ciclo impar es de verdad un ciclo del grafo.
        const cycle = result.oddCycle!
        assert.equal(cycle.length % 2, 1)
        const has = (a: number, b: number) => g.edges.some((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a))
        cycle.forEach((v, i) => assert.ok(has(v, cycle[(i + 1) % cycle.length]), `ciclo ${t}`))
      }
    }
  })
  test("número cromático exacto y coloreado válido", () => {
    const rand = random(41)
    for (let t = 0; t < 80; t++) {
      const g = randomGraph(rand, 1 + Math.floor(rand() * 7), 0.2 + rand() * 0.6, false)
      const result = chromaticNumber(g)
      assert.equal(result.exact, true)
      assert.equal(result.number, bruteChromatic(g), `grafo ${t}`)
      assert.ok(g.edges.every((e) => result.colors[e.from] !== result.colors[e.to]))
      assert.equal(new Set(result.colors).size, result.number)
      assert.ok(result.lowerBound <= result.number)
    }
  })
  test("el voraz es válido y usa como mucho Δ+1 colores", () => {
    const rand = random(53)
    for (let t = 0; t < 60; t++) {
      const g = randomGraph(rand, 2 + Math.floor(rand() * 9), 0.4, false)
      const maxDegree = degreeSummary(g).max
      for (const order of ["natural", "grado"] as const) {
        const result = greedyColoring(g, order)
        assert.ok(g.edges.every((e) => result.colors[e.from] !== result.colors[e.to]))
        assert.ok(result.count <= maxDegree + 1)
      }
    }
  })
  test("casos conocidos", () => {
    const cycle5 = graph("1-2\n2-3\n3-4\n4-5\n5-1")
    assert.equal(chromaticNumber(cycle5).number, 3)
    assert.equal(bipartite(cycle5).bipartite, false)
    const k4 = graph("1-2\n1-3\n1-4\n2-3\n2-4\n3-4")
    assert.equal(chromaticNumber(k4).number, 4)
    assert.equal(maxClique(k4).length, 4)
    // Corona (K3,3 menos un emparejamiento): bipartito, así que χ = 2.
    const crown = graph("a1-b2\na1-b3\na2-b1\na2-b3\na3-b1\na3-b2")
    assert.equal(bipartite(crown).bipartite, true)
    assert.equal(chromaticNumber(crown).number, 2)
    // Con el orden a1, b1, a2, b2, a3, b3 el voraz natural necesita 3 colores, y por grados también (todos tienen grado 2).
    const ordered = graph("a1\nb1\na2\nb2\na3\nb3\na1-b2\na1-b3\na2-b1\na2-b3\na3-b1\na3-b2")
    assert.equal(greedyColoring(ordered, "natural").count, 3)
    assert.equal(chromaticNumber(ordered).number, 2)
    // Petersen: χ = 3.
    const petersen = graph("0-1\n1-2\n2-3\n3-4\n4-0\n0-5\n1-6\n2-7\n3-8\n4-9\n5-7\n7-9\n9-6\n6-8\n8-5")
    assert.equal(chromaticNumber(petersen).number, 3)
  })
})

suite("árboles", () => {
  const text = "A-B\nA-C\nB-D\nB-E\nC-F\nE-G"
  function tree() {
    const result = rootedTree(graph(text), "A")
    assert.ok(result.ok)
    return result.value
  }
  const names = (t: ReturnType<typeof tree>, order: number[]) => order.map((i) => t.names[i]).join("")
  test("recorridos", () => {
    const t = tree()
    assert.equal(names(t, preorder(t)), "ABDEGCF")
    assert.equal(names(t, postorder(t)), "DGEBFCA")
    assert.equal(names(t, levelOrder(t)), "ABCDEFG")
    assert.equal(names(t, inorder(t)), "DBGEAFC")
    assert.equal(names(t, inorder(t, "right")), "DBEGACF")
  })
  test("medidas", () => {
    const m = treeMeasures(tree())
    assert.equal(m.height, 3)
    assert.equal(m.leaves.length, 3)
    assert.equal(m.maxChildren, 2)
  })
  test("los recorridos son permutaciones y el orden de niveles no decrece en profundidad", () => {
    const rand = random(67)
    for (let t = 0; t < 40; t++) {
      const n = 2 + Math.floor(rand() * 10)
      const edges = Array.from({ length: n - 1 }, (_, i) => `${Math.floor(rand() * (i + 1))}-${i + 1}`).join("\n")
      const result = rootedTree(graph(edges), "0")
      assert.ok(result.ok)
      const tr = result.value
      for (const order of [preorder(tr), postorder(tr), levelOrder(tr)]) assert.deepEqual([...order].sort((a, b) => a - b), [...Array(n).keys()])
      const depths = levelOrder(tr).map((i) => tr.depth[i])
      assert.deepEqual(depths, [...depths].sort((a, b) => a - b))
      // En el preorden, el padre va antes que el hijo; en el postorden, después.
      const pre = preorder(tr)
      const post = postorder(tr)
      tr.parent.forEach((p, i) => {
        if (p >= 0) {
          assert.ok(pre.indexOf(p) < pre.indexOf(i))
          assert.ok(post.indexOf(p) > post.indexOf(i))
        }
      })
    }
  })
  test("dirigido y errores", () => {
    assert.ok(rootedTree(graph("A->B\nA->C", true), "A").ok)
    assert.equal(rootedTree(graph("A->B\nA->C", true), "B").ok, false)
    assert.equal(rootedTree(graph("A-B\nB-C\nC-A"), "A").ok, false)
    assert.equal(rootedTree(graph("A-B\nC-D\nD-E"), "A").ok, false)
    assert.equal(rootedTree(graph("A-B"), "Z").ok, false)
  })
})
