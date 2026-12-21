import assert from "node:assert/strict"
import { test } from "node:test"
import { currentFanout, designGate, dual, estimateDelays, layoutNet, maxFanoutForDelay, netlist, noiseMargins, powerBreakdown, rcDelay, seriesDepth, simulateGate, verifyGate, type CmosDesign } from "./cmos.ts"

const design = (text: string) => {
  const result = designGate(text)
  assert.ok(result.ok, result.ok ? "" : result.error)
  assert.ok(verifyGate(result.design, result.expression), `${text} no coincide con su tabla de verdad`)
  return result.design
}

test("recuento de transistores de las puertas clásicas", () => {
  const counts: [string, number, string][] = [
    ["(A·B)'", 4, "directa"], // NAND
    ["(A+B)'", 4, "directa"], // NOR
    ["A'", 2, "directa"], // inversor
    ["A·B", 6, "inversor-salida"], // AND = NAND + NOT
    ["A+B", 6, "inversor-salida"], // OR = NOR + NOT
    ["A", 4, "inversor-salida"], // buffer
    ["(A·B + C)'", 6, "directa"], // AOI21
    ["(A·(B+C))'", 6, "directa"], // OAI21 factorizada
    ["A'B'", 4, "directa"], // NOR por De Morgan, sin inversores
    ["A'+B'", 4, "directa"], // NAND por De Morgan
    ["A⊕B", 12, "general"], // XOR: 4 + 4 + dos inversores
    ["(A·B·C·D)'", 8, "directa"], // NAND4
  ]
  for (const [text, transistors, strategy] of counts) {
    const d = design(text)
    assert.equal(d.transistors, transistors, text)
    assert.equal(d.strategy, strategy, text)
  }
})

test("NAND y NOR: la PDN es serie/paralelo y la PUN su dual, como en los apuntes", () => {
  const nand = design("(A·B)'")
  assert.equal(nand.stages[0].pdn.type, "series")
  assert.equal(nand.stages[0].pun.type, "parallel")
  const nor = design("(A+B)'")
  assert.equal(nor.stages[0].pdn.type, "parallel")
  assert.equal(nor.stages[0].pun.type, "series")
  // Salida de una NAND: 0 solo con A = B = 1.
  for (const [a, b] of [[false, false], [false, true], [true, false], [true, true]]) {
    const out = simulateGate(nand, { A: a, B: b })
    assert.equal(out.value, !(a && b))
    assert.equal(out.trace[0].pdnOn, a && b)
    assert.equal(out.trace[0].punOn, !(a && b))
  }
})

test("dual y profundidad en serie", () => {
  const aoi = design("(A·(B+C))'").stages[0]
  assert.equal(seriesDepth(aoi.pdn), 2)
  assert.equal(seriesDepth(aoi.pun), 2)
  const nand4 = design("(A·B·C·D)'").stages[0]
  assert.equal(seriesDepth(nand4.pdn), 4)
  assert.equal(seriesDepth(nand4.pun), 1)
  assert.deepEqual(dual(dual(aoi.pdn)), aoi.pdn)
})

test("funciones aleatorias de hasta 4 variables: el circuito siempre coincide y nunca cortocircuita", () => {
  let seed = 11
  const random = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648)
  const vars = ["A", "B", "C", "D"]
  const build = (depth: number): string => {
    if (depth === 0 || random() < 0.25) return `${vars[Math.floor(random() * vars.length)]}${random() < 0.3 ? "'" : ""}`
    const op = ["·", "+", "·", "+", "⊕"][Math.floor(random() * 5)]
    const text = `(${build(depth - 1)}${op}${build(depth - 1)})`
    return random() < 0.3 ? `${text}'` : text
  }
  let checked = 0
  for (let trial = 0; trial < 150; trial++) {
    const result = designGate(build(3))
    if (!result.ok) continue // constantes: la propia herramienta lo avisa
    assert.ok(verifyGate(result.design, result.expression), build.toString())
    checked++
  }
  assert.ok(checked > 100)
})

test("funciones constantes se rechazan con un mensaje", () => {
  assert.ok(!designGate("A + A'").ok)
  assert.ok(!designGate("A·A'").ok)
  assert.ok(!designGate("").ok)
  assert.ok(!designGate("A +").ok)
})

test("la lista de transistores: nombres, tipo y puerta", () => {
  const list = netlist(design("(A·B)'"))
  assert.deepEqual(list.map((t) => `${t.name}:${t.kind}:${t.gate}:${t.role}`), ["MP1:PMOS:A:PUN", "MP2:PMOS:B:PUN", "MN1:NMOS:A:PDN", "MN2:NMOS:B:PDN"])
  const xor = netlist(design("A⊕B"))
  assert.equal(xor.length, 12)
  assert.equal(xor.filter((t) => t.role === "inversor").length, 4)
})

test("trazado: cada transistor ocupa su sitio y no se solapan", () => {
  for (const text of ["(A·B)'", "(A·(B+C))'", "A⊕B", "(A·B + C·D)'"]) {
    const d: CmosDesign = design(text)
    for (const stage of d.stages) {
      for (const net of [stage.pdn, stage.pun]) {
        const layout = layoutNet(net)
        assert.equal(layout.leaves.length, netlist({ ...d, inverters: [], stages: [{ ...stage, pdn: net, pun: { type: "leaf", signal: "x" } }] }).filter((t) => t.role === "PDN").length)
        const centres = layout.leaves.map((l) => `${Math.round(l.x)},${Math.round(l.y)}`)
        assert.equal(new Set(centres).size, centres.length, `${text}: dos transistores en el mismo sitio`)
        for (const leaf of layout.leaves) assert.ok(leaf.x >= 0 && leaf.x <= layout.width && leaf.y >= 0 && leaf.y + 66 <= layout.height + 1e-9)
      }
    }
  }
})

test("potencia, retardos, fan-out y márgenes de ruido", () => {
  // P = α·(C_pd + C_L)·V²·f con α = 1 (la fórmula de los apuntes): (10 pF + 40 pF)·25·10 MHz = 12,5 mW.
  const power = powerBreakdown({ alpha: 1, cInternal: 10e-12, cLoad: 40e-12, vdd: 5, frequency: 10e6, leakage: 1e-6 })
  assert.ok(Math.abs(power.dynamic - 12.5e-3) < 1e-12)
  assert.ok(Math.abs(power.staticPower - 5e-6) < 1e-15)
  // Con α = 0,1 solo se mueve la décima parte.
  assert.ok(Math.abs(powerBreakdown({ alpha: 0.1, cInternal: 10e-12, cLoad: 40e-12, vdd: 5, frequency: 10e6, leakage: 0 }).dynamic - 1.25e-3) < 1e-12)
  // Duplicar V_DD cuadruplica la potencia dinámica.
  const quad = powerBreakdown({ alpha: 1, cInternal: 10e-12, cLoad: 40e-12, vdd: 10, frequency: 10e6, leakage: 0 })
  assert.ok(Math.abs(quad.dynamic / power.dynamic - 4) < 1e-12)

  const margins = noiseMargins(0, 1.5, 3.5, 5)
  assert.equal(margins.low, 1.5)
  assert.equal(margins.high, 1.5)
  assert.ok(margins.consistent)
  assert.ok(!noiseMargins(0, 3, 2, 5).consistent)

  // Fan-out de TTL: min(400 µA/40 µA, 16 mA/1,6 mA) = 10.
  const ttl = currentFanout(400e-6, 40e-6, 16e-3, 1.6e-3)
  assert.ok(Math.abs(ttl.high - 10) < 1e-9 && Math.abs(ttl.low - 10) < 1e-9)
  assert.equal(ttl.fanout, 10)

  // Retardo RC: ln 2 · 10 kΩ · 1 pF = 6,93 ns, y una NAND de 4 entradas tiene 4 NMOS en serie en la PDN.
  assert.ok(Math.abs(rcDelay(10e3, 1e-12) - 6.931e-9) < 1e-12)
  const delays = estimateDelays(design("(A·B·C·D)'"), 10e3, 20e3, 1e-12)
  assert.equal(delays.depthPdn, 4)
  assert.ok(Math.abs(delays.tphl - 4 * rcDelay(10e3, 1e-12)) < 1e-18)
  assert.ok(Math.abs(delays.tplh - rcDelay(20e3, 1e-12)) < 1e-18)
  assert.ok(Math.abs(delays.tp - (delays.tphl + delays.tplh) / 2) < 1e-18)
  // Fan-out máximo con un presupuesto de 10 ns y 5 fF de entrada: se comprueba despejando.
  const n = maxFanoutForDelay(10e-9, 10e3, 5e-15, 20e-15)
  assert.ok(rcDelay(10e3, n * 5e-15 + 20e-15) <= 10e-9 && rcDelay(10e3, (n + 1) * 5e-15 + 20e-15) > 10e-9)
})
