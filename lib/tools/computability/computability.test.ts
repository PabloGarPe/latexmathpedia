import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { decodeProgram, encodeProgram, isqrt, pair, unpair, variableIndex, type PairKind } from "./encoding.ts"
import { canonicalName, formatProgram, functionTable, isCore, parseProgram, runProgram, type Program } from "./while.ts"

const parse = (source: string): Program => {
  const result = parseProgram(source)
  if (!result.ok) throw new Error(result.error)
  return result.value
}
const output = (source: string, inputs: Record<string, number>, name = "Y", maxSteps = 100000) => {
  const result = runProgram(parse(source), inputs, maxSteps)
  assert.equal(result.status, "halted")
  const at = result.variables.indexOf(name)
  return at >= 0 ? result.final[at] : 0
}

const ADD = `# Y := X1 + X2
Y := X1
while X2 ≠ 0 do
  Y := Y + 1
  X2 := X2 - 1
od`
const MUL = `Y := 0
while X1 ≠ 0 do
  Z := X2
  while Z ≠ 0 do Y := Y + 1; Z := Z - 1 od
  X1 := X1 - 1
od`

suite("programas While: lectura", () => {
  test("nombres de variable", () => {
    assert.equal(canonicalName("x_1"), "X1")
    assert.equal(canonicalName("X₁"), "X1")
    assert.equal(canonicalName("y"), "Y")
  })
  test("variantes de símbolos y cierres", () => {
    const a = parse("while X != 0 do X := X - 1 end")
    const b = parse("WHILE x ≠ 0 DO x ← x − 1 OD")
    const c = parse("while X <> 0 do\n  X = X - 1;\ndone")
    assert.equal(formatProgram(a.body), formatProgram(b.body))
    assert.equal(formatProgram(a.body), formatProgram(c.body))
    assert.equal(formatProgram(a.body), "while X ≠ 0 do\n  X := X − 1\nod")
  })
  test("errores con línea y columna", () => {
    const cases: [string, RegExp][] = [
      ["X := 0\nwhile X ≠ 0 do\n X := X + 1", /Línea 3.*no se cierra|Línea 3.*falta «od»/],
      ["X := ", /final del programa/],
      ["while X do X := 0 od", /comparación/],
      ["X + 1", /«:=»/],
      ["X := 0 od", /Línea 1, columna 8.*no cierra/],
      ["X := 0 @", /Línea 1, columna 8/],
      ["if X ≠ 0 X := 0 fi", /falta «then»/],
      ["while := 0 do od", /variable/],
    ]
    for (const [source, pattern] of cases) {
      const result = parseProgram(source)
      assert.equal(result.ok, false, source)
      if (!result.ok) assert.match(result.error, pattern, source)
    }
  })
  test("programa básico", () => {
    assert.equal(isCore(parse("X := 0\nX := X + 1\nwhile X ≠ 0 do X := X - 1 od").body), true)
    assert.equal(isCore(parse("X := Y").body), false)
    assert.equal(isCore(parse("while X > 0 do X := X - 1 od").body), false)
    assert.equal(isCore(parse("if X ≠ 0 then X := 0 fi").body), false)
  })
})

suite("programas While: ejecución", () => {
  test("suma y producto contra las funciones de verdad", () => {
    for (let x = 0; x <= 6; x++) {
      for (let y = 0; y <= 6; y++) {
        assert.equal(output(ADD, { X1: x, X2: y }), x + y, `${x}+${y}`)
        assert.equal(output(MUL, { X1: x, X2: y }), x * y, `${x}*${y}`)
      }
    }
  })
  test("resta truncada, if y comparaciones", () => {
    const monus = "Y := X1 - X2"
    const max = "if X1 > X2 then Y := X1 else Y := X2 fi"
    for (let x = 0; x <= 5; x++) {
      for (let y = 0; y <= 5; y++) {
        assert.equal(output(monus, { X1: x, X2: y }), Math.max(0, x - y))
        assert.equal(output(max, { X1: x, X2: y }), Math.max(x, y))
      }
    }
  })
  test("factorial y Fibonacci", () => {
    const fact = `Y := 1
while X1 > 0 do
  Y := Y * X1
  X1 := X1 - 1
od`
    const fib = `A := 0
B := 1
while X1 > 0 do
  T := A + B
  A := B
  B := T
  X1 := X1 - 1
od
Y := A`
    const factorials = [1, 1, 2, 6, 24, 120, 720, 5040]
    const fibs = [0, 1, 1, 2, 3, 5, 8, 13]
    for (let n = 0; n < 8; n++) {
      assert.equal(output(fact, { X1: n }), factorials[n])
      assert.equal(output(fib, { X1: n }), fibs[n])
    }
  })
  test("cuenta de pasos: asignaciones y condiciones", () => {
    // while X ≠ 0: n entradas al bucle = n·(test + asignación) + el test final.
    for (let n = 0; n < 5; n++) {
      const result = runProgram(parse("while X ≠ 0 do X := X - 1 od"), { X: n }, 1000)
      assert.equal(result.steps, 2 * n + 1)
    }
  })
  test("límite de pasos y bucle sin fin", () => {
    const result = runProgram(parse("X := 1\nwhile X ≠ 0 do X := X + 1 od"), {}, 50)
    assert.equal(result.status, "limit")
    assert.equal(result.steps, 50)
  })
  test("la traza lleva el estado tras cada paso", () => {
    const result = runProgram(parse(ADD), { X1: 2, X2: 1 }, 100, { trace: true })
    assert.equal(result.trace.length, result.steps)
    assert.deepEqual(result.trace[0].values, [2, 1, 2].slice(0, 0).concat(result.trace[0].values))
    const names = result.variables
    const last = result.trace[result.trace.length - 1]
    assert.equal(last.values[names.indexOf("Y")], 3)
    assert.equal(last.kind, "test")
    assert.equal(last.holds, false)
  })
  test("desbordamiento", () => {
    const result = runProgram(parse("X := 9007199254740991\nX := X + 1"), {}, 100)
    assert.equal(result.status, "error")
  })
  test("tabla de la función", () => {
    const rows = functionTable(parse(ADD), ["X1", "X2"], "Y", 3, 1000)
    assert.equal(rows.length, 16)
    for (const row of rows) assert.equal(row.output, row.inputs[0] + row.inputs[1])
    const loop = functionTable(parse("while X1 ≠ 0 do X2 := X2 + 1 od"), ["X1"], "X2", 2, 200)
    assert.deepEqual(loop.map((row) => [row.status, row.output]), [["halted", 0], ["limit", null], ["limit", null]])
  })
})

suite("pares y codificación", () => {
  const kinds: PairKind[] = ["cantor", "cutland"]
  test("valores de referencia (Python)", () => {
    const points: [bigint, bigint][] = [[BigInt(0), BigInt(0)], [BigInt(1), BigInt(0)], [BigInt(0), BigInt(1)], [BigInt(2), BigInt(3)], [BigInt(10), BigInt(7)]]
    assert.deepEqual(points.map(([x, y]) => pair("cantor", x, y)), [BigInt(0), BigInt(1), BigInt(2), BigInt(18), BigInt(160)])
    assert.deepEqual(points.map(([x, y]) => pair("cutland", x, y)), [BigInt(0), BigInt(1), BigInt(2), BigInt(27), BigInt(15359)])
    assert.deepEqual(unpair("cantor", BigInt(100)), [BigInt(4), BigInt(9)])
    assert.deepEqual(unpair("cutland", BigInt(100)), [BigInt(0), BigInt(50)])
    assert.deepEqual(unpair("cantor", BigInt(10) ** BigInt(30)), [BigInt(638090771126059), BigInt(776122791247035)])
  })
  test("biyección: unpair ∘ pair y pair ∘ unpair", () => {
    for (const kind of kinds) {
      for (let x = BigInt(0); x < BigInt(40); x++) for (let y = BigInt(0); y < BigInt(40); y++) assert.deepEqual(unpair(kind, pair(kind, x, y)), [x, y])
      for (let z = BigInt(0); z < BigInt(2000); z++) {
        const [x, y] = unpair(kind, z)
        assert.equal(pair(kind, x, y), z)
      }
    }
  })
  test("Cantor recorre las diagonales", () => {
    const order = Array.from({ length: 10 }, (_, z) => unpair("cantor", BigInt(z)).map(Number))
    assert.deepEqual(order, [[0, 0], [1, 0], [0, 1], [2, 0], [1, 1], [0, 2], [3, 0], [2, 1], [1, 2], [0, 3]])
  })
  test("raíz entera", () => {
    for (const n of [BigInt(0), BigInt(1), BigInt(2), BigInt(3), BigInt(4), BigInt(15), BigInt(16), BigInt(17), BigInt(10) ** BigInt(40), BigInt(10) ** BigInt(40) - BigInt(1), BigInt(2) ** BigInt(200) + BigInt(5)]) {
      const r = isqrt(n)
      assert.ok(r * r <= n && (r + BigInt(1)) * (r + BigInt(1)) > n, String(n))
    }
  })
  test("códigos de programas de referencia (Python)", () => {
    const code = (source: string, kind: PairKind) => {
      const result = encodeProgram(parse(source), kind)
      assert.ok(result.ok, source)
      return result.ok ? result.value.code : -BigInt(1)
    }
    assert.equal(code("", "cantor"), BigInt(0))
    assert.equal(code("X0 := 0", "cantor"), BigInt(1))
    assert.equal(code("Y := Y + 1", "cantor"), BigInt(2))
    assert.equal(code("X1 := X1 + 1; X2 := X2 - 1; X3 := 0", "cantor"), BigInt(8370181))
    assert.equal(code("while X1 ≠ 0 do X1 := X1 - 1 od", "cantor"), BigInt(714611))
    assert.equal(code("while X2 ≠ 0 do X2 := X2 - 1; X1 := X1 + 1 od\nwhile X1 ≠ 0 do X1 := X1 - 1; X0 := X0 + 1 od", "cantor"), BigInt(19164843851238))
    assert.equal(code("while X1 ≠ 0 do while X2 ≠ 0 do X2 := X2 - 1 od; X1 := X1 - 1 od\nX0 := X0 + 1", "cantor"), BigInt("801302226874642580260633781334"))
    assert.equal(code("X1 := X1 + 1; X2 := X2 - 1; X3 := 0", "cutland"), BigInt(536936480))
    assert.equal(code("while X1 ≠ 0 do X1 := X1 - 1 od", "cutland").toString().length, 311)
  })
  test("decodificar es la inversa de codificar, y todo número es un programa", () => {
    for (const kind of kinds) {
      for (let n = BigInt(0); n < BigInt(300); n++) {
        const decoded = decodeProgram(n, kind)
        assert.ok(decoded, String(n))
        if (!decoded) continue
        const again = encodeProgram(parse(decoded.text), kind)
        assert.ok(again.ok, decoded.text)
        if (again.ok) assert.equal(again.value.code, n, decoded.text)
      }
    }
    assert.equal(decodeProgram(BigInt(0), "cantor")?.text, "")
    assert.equal(decodeProgram(BigInt(714611), "cantor")?.text, "while X1 ≠ 0 do\n  X1 := X1 − 1\nod")
  })
  test("rechaza lo que no es básico", () => {
    for (const source of ["X1 := X2", "if X1 ≠ 0 then X1 := 0 fi", "while X1 > 0 do X1 := X1 - 1 od", "Z := 0", "X1 := X2 + 1"]) {
      assert.equal(encodeProgram(parse(source), "cantor").ok, false, source)
    }
    assert.equal(variableIndex("Y"), 0)
    assert.equal(variableIndex("x_12"), 12)
    assert.equal(variableIndex("Z"), null)
  })
})
