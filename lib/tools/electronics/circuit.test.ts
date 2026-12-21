import assert from "node:assert/strict"
import { test } from "node:test"
import { add, equals, fraction, isZero, mul, ZERO, type Fraction } from "../algebra/fraction.ts"
import { deactivate, equivalent, loadFromEquivalent, parseCircuit, solveCircuit, superposition, totalPower, voltageBetween, type Component } from "./circuit.ts"
import { formatSI, parseSI, parseSIFraction } from "./si.ts"

const parse = (text: string) => {
  const result = parseCircuit(text)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.components
}
const solve = (components: Component[]) => {
  const result = solveCircuit(components)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.solution
}
const fr = (n: number, d = 1) => fraction(n, d)

test("prefijos del SI: 4k7, 2,2k, 10m, 100n, 1M, 1meg", () => {
  assert.equal(parseSI("4k7"), 4700)
  assert.equal(parseSI("2,2k"), 2200)
  assert.equal(parseSI("10m"), 0.01)
  assert.equal(parseSI("100n"), 1e-7)
  assert.equal(parseSI("1M"), 1e6)
  assert.equal(parseSI("1meg"), 1e6)
  assert.equal(parseSI("5 kΩ"), 5000)
  assert.equal(parseSI("20mA"), 0.02)
  assert.equal(parseSI("-3,3V"), -3.3)
  assert.equal(parseSI("hola"), null)
  // Exactitud: 0,1 es 1/10, no un double.
  assert.ok(equals(parseSIFraction("100m")!, fr(1, 10)))
  assert.equal(formatSI(9300, "Ω"), "9,3 kΩ")
  assert.equal(formatSI(0.0033333, "A"), "3,333 mA")
  assert.equal(formatSI(0, "V"), "0 V")
  assert.equal(formatSI(-0.5, "V"), "−500 mV")
})

test("el ejemplo de superposición de los apuntes: Va = Vcc·R2/(R1+R2) + Icc·(R1‖R2)", () => {
  // Vcc = 10 V, R1 = 1k, R2 = 4k, Icc = 2 mA inyectando en a: 8 V + 2 mA · 800 Ω = 9,6 V.
  const components = parse("V1 vcc 0 10\nR1 vcc a 1k\nI1 0 a 2m\nR2 a 0 4k")
  const solution = solve(components)
  assert.ok(equals(solution.voltage.get("a")!, fr(48, 5)))
  const sp = superposition(components, "a", "0")
  assert.ok(!("error" in sp))
  if ("error" in sp) return
  assert.ok(equals(sp.contributions[0].voltage.get("a")!, fr(8)))
  assert.ok(equals(sp.contributions[1].voltage.get("a")!, fr(8, 5)))
  assert.ok(equals(sp.total.get("a")!, solution.voltage.get("a")!))
})

test("divisor de tensión, puente de Wheatstone y signos de corriente y potencia", () => {
  const divider = solve(parse("V1 in 0 12\nR1 in out 2k\nR2 out 0 4k"))
  assert.ok(equals(divider.voltage.get("out")!, fr(8)))
  // La fuente entrega: su corriente por dentro (de + a −) es negativa y su potencia, −36 mW.
  assert.ok(equals(divider.current.get("V1")!, fr(-2, 1000)))
  assert.ok(equals(divider.power.get("V1")!, fr(-24, 1000)))
  assert.ok(isZero(totalPower(divider)))

  // Puente: Va = 10·R3/(R1+R3), Vb = 10·R4/(R2+R4).
  const bridge = solve(parse("V1 s 0 10\nR1 s a 100\nR3 a 0 200\nR2 s b 300\nR4 b 0 600\nR5 a b 1k"))
  // Puente equilibrado (100/200 = 300/600): por R5 no pasa corriente.
  assert.ok(isZero(bridge.current.get("R5")!))
  assert.ok(equals(voltageBetween(bridge, "a", "b"), ZERO))
})

test("Thévenin y Norton: la carga da lo mismo con el equivalente que con el circuito entero", () => {
  const base = "V1 s 0 12\nR1 s a 100\nR2 a 0 300\nI1 0 a 10m\nR3 a b 50"
  const components = parse(base)
  const eq = equivalent(components, "b", "0")
  assert.ok(eq.ok)
  if (!eq.ok || !eq.rth || !eq.isc) return assert.fail("sin equivalente")
  // Norton: I_N = V_TH / R_TH, aunque salga de un cortocircuito real.
  assert.ok(equals(eq.isc, mul(eq.vth, { n: eq.rth.d, d: eq.rth.n })))
  for (const load of ["10", "75", "1k", "3k3"]) {
    const direct = solve(parse(`${base}\nRL b 0 ${load}`))
    const l = parseSIFraction(load)!
    const viaEquivalent = loadFromEquivalent(eq.vth, eq.rth, l)
    assert.ok(equals(direct.voltage.get("b")!, viaEquivalent.voltage), `V en ${load}`)
    assert.ok(equals(direct.current.get("RL")!, viaEquivalent.current), `I en ${load}`)
  }
  // R_TH a mano: R3 + (R1 ‖ R2) = 50 + 75 = 125 Ω.
  assert.ok(equals(eq.rth, fr(125)))
})

test("circuitos aleatorios: Kirchhoff, Tellegen y superposición", () => {
  let seed = 7
  const random = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648)
  for (let trial = 0; trial < 60; trial++) {
    const nodes = ["0", "a", "b", "c", "d"].slice(0, 3 + Math.floor(random() * 3))
    const lines: string[] = []
    // Árbol que recorre todos los nudos (con resistencias) + ramas extra, para que haya solución única.
    nodes.slice(1).forEach((node, i) => lines.push(`R${i + 1} ${nodes[Math.floor(random() * (i + 1))]} ${node} ${1 + Math.floor(random() * 90)}`))
    for (let k = 0; k < 3; k++) {
      const a = nodes[Math.floor(random() * nodes.length)]
      const b = nodes[Math.floor(random() * nodes.length)]
      if (a !== b) lines.push(`R${10 + k} ${a} ${b} ${1 + Math.floor(random() * 90)}`)
    }
    lines.push(`I1 ${nodes[1]} ${nodes[nodes.length - 1] === nodes[1] ? "0" : nodes[nodes.length - 1]} ${1 + Math.floor(random() * 9)}m`)
    lines.push(`V1 vv 0 ${1 + Math.floor(random() * 20)}`, `R20 vv ${nodes[1]} ${1 + Math.floor(random() * 50)}`)
    const components = parse(lines.join("\n"))
    const solution = solve(components)
    assert.ok(isZero(totalPower(solution)), "Tellegen")
    // KCL en cada nudo.
    for (const node of solution.voltage.keys()) {
      let sum: Fraction = ZERO
      for (const c of components) {
        const i = solution.current.get(c.name)!
        if (c.a === node) sum = add(sum, i)
        if (c.b === node) sum = add(sum, mul(i, fr(-1)))
      }
      assert.ok(isZero(sum), `KCL en ${node}`)
    }
    const sp = superposition(components)
    assert.ok(!("error" in sp))
    if ("error" in sp) return
    for (const [node, value] of solution.voltage) assert.ok(equals(sp.total.get(node) ?? ZERO, value), `superposición en ${node}`)
  }
})

test("errores: nudo flotante, lazo de fuentes de tensión, sintaxis y nombres repetidos", () => {
  assert.ok(!solveCircuit(parse("V1 a 0 5\nR1 a b 1k\nR2 c d 1k\nR3 c d 2k")).ok)
  assert.ok(!solveCircuit(parse("V1 a 0 5\nV2 a 0 6\nR1 a 0 1k")).ok)
  assert.ok(!solveCircuit(parse("I1 0 a 1m\nI2 a 0 1m")).ok)
  assert.ok(!parseCircuit("R1 a 1k").ok)
  assert.ok(!parseCircuit("X1 a 0 1k").ok)
  assert.ok(!parseCircuit("R1 a a 1k").ok)
  assert.ok(!parseCircuit("R1 a 0 0").ok)
  assert.ok(!parseCircuit("R1 a b 1k").ok, "sin nudo 0")
  assert.ok(!parseCircuit("R1 a 0 1k\nr1 a 0 2k").ok)
  // Thévenin entre dos nudos desconectados del resto: R_TH infinita.
  const open = equivalent(parse("V1 a 0 5\nR1 a 0 1k\nR2 d 0 1k\nR3 d e 1k\nR4 e 0 1k"), "a", "d")
  assert.ok(!open.ok || open.rth !== null)
})

test("deactivate: fuentes de tensión a 0 V y de corriente fuera", () => {
  const dead = deactivate(parse("V1 a 0 5\nI1 0 a 1m\nR1 a 0 1k"))
  assert.equal(dead.length, 2)
  assert.ok(dead.find((c) => c.name === "V1" && isZero(c.value)))
})
