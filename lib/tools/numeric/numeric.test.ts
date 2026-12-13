// Pruebas del intérprete de expresiones y de los métodos para resolver f(x) = 0. Referencias exactas:
// las primeras iteraciones de x² − 2 son fracciones (bisección 1,5 · 1,25 · 1,375…; Newton 3/2 · 17/12
// · 577/408; secante y falsa posición 4/3 · 7/5) y la raíz de cos x − x es el número de Dottie.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { compileFunction } from "./expression.ts"
import { bisection, bisectionIterations, falsePosition, fixedPoint, newton, secant } from "./roots.ts"

function close(actual: number, expected: number, relative = 1e-12) {
  const tolerance = Math.abs(expected) * relative
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} no es ${expected} (±${tolerance})`)
}

function compile(text: string) {
  const result = compileFunction(text)
  assert.ok(result.ok, `no compila: ${text}`)
  return result.value
}

suite("Expresiones", () => {
  test("valor y derivada exactos", () => {
    const polynomial = compile("2x^2 - 3x + 1").withDerivative(2)
    assert.deepEqual(polynomial, { value: 3, derivative: 5 })
    const product = compile("sin(x)*e^x").withDerivative(1.3)
    close(product.value, Math.sin(1.3) * Math.exp(1.3))
    close(product.derivative, Math.exp(1.3) * (Math.sin(1.3) + Math.cos(1.3)))
    const power = compile("x^x").withDerivative(2)
    close(power.derivative, 4 * (Math.log(2) + 1))
    const quotient = compile("(x+1)/(x-1)").withDerivative(3)
    close(quotient.derivative, -2 / 4)
    const root = compile("sqrt(x)").withDerivative(4)
    assert.deepEqual(root, { value: 2, derivative: 0.25 })
    close(compile("ln(x^2+1)").withDerivative(2).derivative, 4 / 5)
    close(compile("atan(x)").withDerivative(1).derivative, 0.5)
    close(compile("2^x").withDerivative(3).derivative, 8 * Math.LN2)
  })
  test("precedencia y asociatividad", () => {
    assert.equal(compile("-x^2").value(3), -9)
    assert.equal(compile("x^2^3").value(2), 256)
    assert.equal(compile("2^-1").value(0), 0.5)
    assert.equal(compile("8/2/2").value(0), 2)
    assert.equal(compile("2-3-4").value(0), -5)
    assert.equal(compile("--x").value(5), 5)
  })
  test("multiplicación implícita, constantes y decimales con coma", () => {
    assert.equal(compile("3(x+1)").value(1), 6)
    assert.equal(compile("2x").value(4), 8)
    close(compile("x sin(x)").value(Math.PI / 2), Math.PI / 2)
    close(compile("2e").value(0), 2 * Math.E)
    close(compile("pi x").value(2), 2 * Math.PI)
    assert.equal(compile("1,5x").value(2), 3)
    assert.equal(compile("2e3").value(0), 2000)
    assert.equal(compile("(x+1)(x-1)").value(3), 8)
  })
  test("LaTeX de la función", () => {
    assert.equal(compile("2x^2-3x+1").tex, "2x^{2}-3x+1")
    assert.equal(compile("(x+1)/(x-1)").tex, "\\frac{x+1}{x-1}")
    assert.equal(compile("sqrt(x)+exp(x)").tex, "\\sqrt{x}+e^{x}")
    assert.equal(compile("-(x+1)^2").tex, "-\\left(x+1\\right)^{2}")
    assert.equal(compile("1,5x").tex, "1{,}5x")
  })
  test("errores comprensibles", () => {
    for (const [text, part] of [["2+", "falta un valor"], ["(x", "paréntesis"], ["foo(x)", "No conozco"], ["y", "No conozco"], ["sin x", "con paréntesis"], ["x)", "Sobra"], ["", "Escribe"], ["x $ 2", "No entiendo"]] as const) {
      const result = compileFunction(text)
      assert.ok(!result.ok && result.error.includes(part), `${text}: ${JSON.stringify(result)}`)
    }
  })
  test("no ejecuta código", () => {
    for (const text of ["process.exit()", "constructor", "x.constructor", "this", "alert(1)"]) assert.equal(compileFunction(text).ok, false)
  })
})

const options = { tolerance: 1e-6, maxIterations: 100 }
const square = compile("x^2 - 2")

suite("Bisección", () => {
  test("primeras iteraciones exactas de x² − 2 en [1, 2]", () => {
    const r = bisection(square.value, 1, 2, options)
    assert.deepEqual(r.rows.slice(0, 4).map((row) => row[3]), [1.5, 1.25, 1.375, 1.4375])
    assert.deepEqual(r.rows.slice(0, 2).map((row) => row[5]), [0.5, 0.25])
    close(r.rows[0][4], 0.25)
    assert.ok(r.converged)
    close(r.root ?? NaN, Math.SQRT2, 1e-6)
  })
  test("el nº de iteraciones es el de la cota (b − a)/2ⁿ < tol", () => {
    const r = bisection(square.value, 1, 2, options)
    assert.equal(r.rows.length, 20)
    assert.equal(bisectionIterations(1, 2, 1e-6), 20)
    assert.equal(bisectionIterations(0, 1, 1e-3), 10)
  })
  test("los extremos que son raíz y el signo", () => {
    const exact = bisection(square.value, -2, 0, { tolerance: 1e-9, maxIterations: 100 })
    close(exact.root ?? NaN, -Math.SQRT2, 1e-8)
    const same = bisection(square.value, 2, 3, options)
    assert.equal(same.root, null)
    assert.match(same.problem ?? "", /mismo signo/)
    assert.match(bisection(square.value, 2, 1, options).problem ?? "", /menor que b/)
  })
  test("se queda sin iteraciones", () => {
    const r = bisection(square.value, 1, 2, { tolerance: 1e-12, maxIterations: 5 })
    assert.equal(r.converged, false)
    assert.equal(r.rows.length, 5)
    assert.match(r.problem ?? "", /iteraciones/)
  })
})

suite("Falsa posición", () => {
  test("4/3 y 7/5 en [1, 2]", () => {
    const r = falsePosition(square.value, 1, 2, options)
    close(r.rows[0][3], 4 / 3)
    close(r.rows[1][3], 1.4)
    assert.ok(r.converged)
    close(r.root ?? NaN, Math.SQRT2, 1e-6)
  })
})

suite("Newton-Raphson", () => {
  test("3/2, 17/12 y 577/408 desde x₀ = 1", () => {
    const r = newton(square.withDerivative, 1, options)
    close(r.rows[0][4], 1.5)
    close(r.rows[1][4], 17 / 12)
    close(r.rows[2][4], 577 / 408)
    assert.ok(r.converged)
    close(r.root ?? NaN, Math.SQRT2, 1e-12)
    assert.ok(r.rows.length <= 6)
  })
  test("cos x − x: número de Dottie", () => {
    const f = compile("cos(x) - x")
    const r = newton(f.withDerivative, 1, { tolerance: 1e-12, maxIterations: 50 })
    close(r.rows[0][4], 0.7503638678402439, 1e-12)
    close(r.root ?? NaN, 0.7390851332151607, 1e-12)
  })
  test("derivada nula y divergencia", () => {
    const flat = newton(square.withDerivative, 0, options)
    assert.equal(flat.root, null)
    assert.match(flat.problem ?? "", /horizontal/)
    const away = newton(compile("atan(x)").withDerivative, 2, { tolerance: 1e-9, maxIterations: 12 })
    assert.equal(away.converged, false)
  })
  test("raíz doble: converge pero despacio", () => {
    const r = newton(compile("(x-1)^2").withDerivative, 2, { tolerance: 1e-6, maxIterations: 100 })
    assert.ok(r.converged)
    assert.ok(r.rows.length > 15)
  })
})

suite("Secante", () => {
  test("4/3 y 7/5 desde 1 y 2", () => {
    const r = secant(square.value, 1, 2, options)
    close(r.rows[0][4], 4 / 3)
    close(r.rows[1][4], 1.4)
    assert.ok(r.converged)
    close(r.root ?? NaN, Math.SQRT2, 1e-9)
  })
  test("puntos iguales y secante horizontal", () => {
    assert.match(secant(square.value, 1, 1, options).problem ?? "", /distintos/)
    assert.match(secant(compile("x^2").value, -1, 1, options).problem ?? "", /horizontal/)
  })
})

suite("Punto fijo", () => {
  const strict = { tolerance: 1e-9, maxIterations: 100 }
  test("cos x converge al número de Dottie (referencia: Python, 1e-9 desde 1)", () => {
    const r = fixedPoint(compile("cos(x)").withDerivative, 1, strict)
    assert.ok(r.converged)
    assert.equal(r.rows.length, 52)
    close(r.root ?? NaN, 0.7390851332151607, 1e-8)
    close(r.rows[0][2], Math.cos(1))
    close(r.rows[0][3], Math.sin(1)) // |g′(1)| = |−sin 1|
  })
  test("(x + 2/x)/2 reproduce 3/2 y 17/12 (Newton para x² − 2)", () => {
    const r = fixedPoint(compile("(x + 2/x)/2").withDerivative, 1, strict)
    close(r.rows[0][2], 3 / 2)
    close(r.rows[1][2], 17 / 12)
    close(r.root ?? NaN, Math.SQRT2, 1e-9)
  })
  test("si |g′| ≥ 1 no converge y lo explica", () => {
    const r = fixedPoint(compile("-1.5*x").withDerivative, 1, { tolerance: 1e-9, maxIterations: 20 })
    assert.equal(r.converged, false)
    assert.match(r.problem ?? "", /No converge/)
  })
  test("diverge a infinito y sale del dominio", () => {
    assert.match(fixedPoint(compile("x^2").withDerivative, 2, { tolerance: 1e-9, maxIterations: 200 }).problem ?? "", /diverge/)
    assert.match(fixedPoint(compile("ln(x - 5)").withDerivative, 1, strict).problem ?? "", /dominio/)
  })
})
