import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { equals, fraction, isZero, toNumber, type Fraction } from "../algebra/fraction.ts"
import { parseMatrix, type Matrix } from "../algebra/matrix.ts"
import { compileField, fieldFromNode, parseExpression, tex, type CompiledField, type Node } from "../numeric/expression.ts"
import { differentiate, simplify } from "../numeric/symbolic.ts"
import { checkFactor, checkPotential, exactField, exactness, homogeneity, riccati, separate } from "./first-order.ts"
import { planarOrbit, solutionFamily } from "./integrate.ts"
import { analyzeLinearOde, parseLinearOperator, parsePolynomial, particularSolution, resonance } from "./linear-constant.ts"
import { evaluateExponential, expmNumeric, functionMatrixTex, matrixExponential } from "./matrix-exponential.ts"
import { findEquilibria, zeroSet } from "./phase.ts"
import { ascendingTex, errorBound, exactIterates, grid, picardIterates, rectangleBounds } from "./picard.ts"
import { analyzePlanar, linearFlow, linearOrbit, parsePoints, type SurdMatrix } from "./planar.ts"
import { add as addS, mul as mulS, surdTex, type Surd } from "./surd.ts"

// Las referencias numéricas salen de SymPy (`exp(Matrix(A)·t)`, la forma de coeficientes indeterminados
// resuelta con `solve`, los iterantes con `integrate`), no de este código.

const matrix = (text: string): Matrix => (parseMatrix(text) as { ok: true; value: Matrix }).value
const field = (text: string): CompiledField => (compileField(text) as { ok: true; value: CompiledField }).value
const node = (text: string): Node => (parseExpression(text, ["x", "y"], "") as { ok: true; value: Node }).value
const close = (actual: number, expected: number, tolerance = 1e-10) => assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${actual} ≠ ${expected}`)
const window = { x: [-3, 3] as [number, number], y: [-3, 3] as [number, number] }

function multiply(a: SurdMatrix, b: SurdMatrix, r: bigint): SurdMatrix {
  return a.map((row) => b[0].map((_, j) => row.reduce<Surd>((total, value, k) => addS(total, mulS(value, b[k][j], r)), { a: fraction(0), b: fraction(0) })))
}

suite("campos lineales en el plano", () => {
  const cases: [string, string, boolean, string][] = [
    ["1 2\n3 0", "Silla", true, "neither"],
    ["-3 1\n1 -3", "Nodo estable", true, "attractor"],
    ["1 1\n1 2", "Nodo inestable", true, "repeller"],
    ["-1 -2\n2 -1", "Foco estable", true, "attractor"],
    ["1 -1\n2 -1", "Centro", false, "neither"],
    ["3 0\n0 3", "Nodo de transición estrella inestable", true, "repeller"],
    ["-2 1\n0 -2", "Nodo de transición estable", true, "attractor"],
    ["1 2\n2 4", "Recta de puntos singulares repulsora", false, "neither"],
    ["-1 0\n0 0", "Recta de puntos singulares atractora", false, "neither"],
    ["0 1\n0 0", "Cero doble", false, "neither"],
    ["0 0\n0 0", "Campo nulo", false, "neither"],
  ]
  for (const [text, name, hyperbolic, behaviour] of cases) {
    test(`${text.replace("\n", "; ")}: ${name}`, () => {
      const result = analyzePlanar(matrix(text))
      assert.equal(result.classification.name, name)
      assert.equal(result.classification.hyperbolic, hyperbolic)
      assert.equal(result.classification.behaviour, behaviour)
    })
  }

  test("P·J·P⁻¹ = A de forma exacta, también con raíces cuadradas", () => {
    for (const text of ["1 2\n3 0", "1 1\n1 2", "-1 -2\n2 -1", "0 1\n-2 0", "1 -1\n2 -1", "-2 1\n0 -2", "1 2\n2 4", "0 1\n0 0", "2 5\n-1 0", "1/2 1\n-1 1/3"]) {
      const a = matrix(text)
      const { jordan, radicand } = analyzePlanar(a)
      const product = multiply(multiply(jordan.P, jordan.J, radicand), jordan.Pinv, radicand)
      product.forEach((row, i) => row.forEach((value, j) => assert.ok(equals(value.a, a[i][j]) && isZero(value.b), `${text} (${i}, ${j})`)))
    }
  })

  test("autovalores exactos", () => {
    const irrational = analyzePlanar(matrix("1 1\n1 2"))
    assert.equal(irrational.eigen.kind, "real")
    if (irrational.eigen.kind === "real") assert.deepEqual(irrational.eigen.values.map((value) => surdTex(value, irrational.radicand)), ["\\frac{3}{2}+\\frac{\\sqrt{5}}{2}", "\\frac{3}{2}-\\frac{\\sqrt{5}}{2}"])
    const complex = analyzePlanar(matrix("0 1\n-2 0"))
    assert.equal(complex.eigen.kind, "complex")
    if (complex.eigen.kind === "complex") assert.equal(surdTex(complex.eigen.im, complex.radicand), "\\sqrt{2}")
    assert.equal(complex.rotation, "horario")
    assert.equal(analyzePlanar(matrix("-1 -2\n2 -1")).rotation, "antihorario")
  })

  test("subespacios invariantes", () => {
    const saddle = analyzePlanar(matrix("1 2\n3 0"))
    assert.equal(saddle.subspaces.stable.dim, 1)
    assert.equal(saddle.subspaces.unstable.dim, 1)
    // λ = −2: (2, −3); λ = 3: (1, 1)
    assert.deepEqual(saddle.subspaces.stable.vectors[0].map((x) => toNumber(x.a)), [2, -3])
    assert.deepEqual(saddle.subspaces.unstable.vectors[0].map((x) => toNumber(x.a)), [1, 1])
    const line = analyzePlanar(matrix("1 2\n2 4"))
    assert.equal(line.subspaces.center.dim, 1)
    assert.equal(line.subspaces.unstable.dim, 1)
    assert.equal(analyzePlanar(matrix("-1 -2\n2 -1")).subspaces.stable.dim, 2)
  })

  test("la solución explícita coincide con e^{tA} numérica", () => {
    for (const text of ["1 2\n3 0", "-1 -2\n2 -1", "2 1\n0 2", "1 -1\n2 -1"]) {
      const a = matrix(text).map((row) => row.map(toNumber))
      const flow = linearFlow(a)
      const reference = expmNumeric(a, 0.7)
      const [x, y] = flow(1, -2, 0.7)
      close(x, reference[0][0] - 2 * reference[0][1], 1e-12)
      close(y, reference[1][0] - 2 * reference[1][1], 1e-12)
    }
  })

  test("las órbitas de un centro se cierran y las de un foco estable van al origen", () => {
    const center = linearOrbit([[1, -1], [2, -1]], 1, 0, 3)
    const last = center.points[center.points.length - 1]
    close(last.x, 1)
    close(last.y, 0)
    const focus = linearOrbit([[-1, -2], [2, -1]], 2, 0, 3)
    const end = focus.points[focus.points.length - 1]
    assert.ok(Math.hypot(end.x, end.y) < 0.01)
  })

  test("puntos escritos a mano", () => {
    assert.deepEqual(parsePoints("1 0,5; -2 1;; x 2; 3"), [{ x: 1, y: 0.5 }, { x: -2, y: 1 }])
  })
})

suite("exponencial de una matriz", () => {
  // e^{(7/10)A} con SymPy.
  const references: [string, number[][]][] = [
    ["1 2\n3 0", [[4.9983407331172325, 3.1678291794504174], [4.751743769175627, 3.4144261433920238]]],
    ["2 1\n0 2", [[4.0551999668446745, 2.838639976791272], [0, 4.0551999668446745]]],
    ["1 1\n1 2", [[2.672945986988891, 2.2109044654420016], [2.2109044654420016, 4.8838504524308926]]],
    ["1 -1\n2 -1", [[1.4090598745221794, -0.644217687237691], [1.288435374475382, 0.12062450004679737]]],
    ["0 1 0\n0 0 1\n-2 -1 -2", [[0.9188802175109885, 0.644217687237691, 0.15403803022650003], [-0.30807606045300007, 0.7648421872844884, 0.336141626784691], [-0.672283253569382, -0.644217687237691, 0.09255893371510644]]],
    ["1 1 0\n0 1 1\n0 0 1", [[2.0137527074704766, 1.4096268952293336, 0.49336941333026674], [0, 2.0137527074704766, 1.4096268952293336], [0, 0, 2.0137527074704766]]],
    ["2 0 0\n0 0 -3\n0 3 0", [[4.0551999668446745, 0, 0], [0, -0.5048461045998575, -0.8632093666488738], [0, 0.8632093666488738, -0.5048461045998575]]],
    ["0 1 0 0\n-1 0 1 0\n0 0 0 1\n0 0 -1 0", [[0.7648421872844884, 0.644217687237691, 0.22547619053319187, 0.05441407806927458], [-0.644217687237691, 0.7648421872844884, 0.5898036091684165, 0.22547619053319187], [0, 0, 0.7648421872844884, 0.644217687237691], [0, 0, -0.644217687237691, 0.7648421872844884]]],
  ]
  for (const [text, expected] of references) {
    test(text.replace(/\n/g, "; "), () => {
      const result = matrixExponential(matrix(text))
      assert.ok(result.exact)
      if (!result.exact) return
      assert.ok(result.verified, "Φ′ = AΦ y Φ(0) = I")
      evaluateExponential(result.basis, result.coefficients, 0.7).forEach((row, i) => row.forEach((value, j) => close(value, expected[i][j], 1e-12)))
      expmNumeric(matrix(text).map((row) => row.map(toNumber)), 0.7).forEach((row, i) => row.forEach((value, j) => close(value, expected[i][j], 1e-12)))
    })
  }

  test("forma cerrada legible", () => {
    const rotation = matrixExponential(matrix("0 1\n-4 0"))
    assert.ok(rotation.exact)
    if (rotation.exact) assert.equal(functionMatrixTex(rotation.coefficients, rotation.basis), "\\begin{pmatrix}\\cos(2t) & \\frac{1}{2}\\sin(2t)\\\\[4pt]-2\\sin(2t) & \\cos(2t)\\end{pmatrix}")
    const jordan = matrixExponential(matrix("2 1\n0 2"))
    if (jordan.exact) assert.equal(functionMatrixTex(jordan.coefficients, jordan.basis), "\\begin{pmatrix}e^{2t} & te^{2t}\\\\[4pt]0 & e^{2t}\\end{pmatrix}")
  })

  test("sin forma cerrada si hay un factor cúbico irreducible", () => {
    assert.equal(matrixExponential(matrix("1 2 3\n0 1 4\n5 6 0")).exact, false)
  })
})

suite("EDO lineal con coeficientes constantes", () => {
  test("lectura del operador y del polinomio", () => {
    const operator = parseLinearOperator("3y'''+y^(4) - 1/2 y")
    assert.ok(operator.ok)
    if (operator.ok) assert.deepEqual(operator.value.map(toNumber), [-0.5, 0, 0, 3, 1])
    const prime = parseLinearOperator("y′′ + 4y")
    assert.ok(prime.ok)
    const poly = parsePolynomial("2t^2 - t + 1/2")
    assert.ok(poly.ok)
    if (poly.ok) assert.deepEqual(poly.value.map(toNumber), [0.5, -1, 2])
    assert.equal(parseLinearOperator("y'' + sin").ok, false)
    assert.equal(parseLinearOperator("4y").ok, false)
  })

  test("base de la homogénea con raíces múltiples y complejas", () => {
    const solutions = (text: string) => analyzeLinearOde((parseLinearOperator(text) as { ok: true; value: Fraction[] }).value).solutions.flatMap((item) => item.functions)
    assert.deepEqual(solutions("y'' - 2y' + y"), ["e^{t}", "te^{t}"])
    assert.deepEqual(solutions("y^(4) + 2y'' + y"), ["\\cos(t)", "\\sin(t)", "t\\cos(t)", "t\\sin(t)"])
    assert.deepEqual(solutions("y''' - y"), ["e^{t}", "e^{-\\frac{1}{2}t}\\cos(\\frac{\\sqrt{3}}{2}\\,t)", "e^{-\\frac{1}{2}t}\\sin(\\frac{\\sqrt{3}}{2}\\,t)"])
    assert.deepEqual(solutions("y'' - 2y"), ["e^{\\sqrt{2}\\,t}", "e^{-\\sqrt{2}\\,t}"])
    assert.deepEqual(solutions("y''' - y''"), ["e^{t}", "1", "t"])
  })

  // [operador, P(t), a, b, trig, s, y_p(9/10)] con SymPy.
  const cases: [string, string, number, number, "cos" | "sin", number, number][] = [
    ["y'' - 2y' + y", "t", 1, 0, "cos", 2, 0.2988417780055694],
    ["y'' + y", "1", 0, 1, "cos", 1, 0.3524971093323675],
    ["y''", "1", 0, 1, "sin", 0, -0.7833269096274834],
    ["y'' + y", "t", 0, 1, "sin", 1, 0.05037253609137421],
    ["y^(4) + 2y'' + y", "1", 0, 1, "cos", 2, -0.06293800928740477],
    ["y'' + 4y' + 13y", "1", -2, 3, "sin", 1, 0.022416317992129276],
    ["y''' - y", "t^2", 0, 0, "cos", 0, -0.81],
    ["y'' - 3y' + 2y", "3t^2 - 1", 0, 2, "cos", 0, 0.12397250466928886],
    ["y'' + y'", "t", 0, 0, "cos", 1, -0.495],
  ]
  for (const [text, P, a, b, trig, s, expected] of cases) {
    test(`${text} = (${P})e^{${a}t}${trig}(${b}t)`, () => {
      const operator = (parseLinearOperator(text) as { ok: true; value: Fraction[] }).value
      const polynomial = (parsePolynomial(P) as { ok: true; value: Fraction[] }).value
      const particular = particularSolution(operator, { polynomial, a: fraction(a), b: fraction(b), trig })
      assert.ok(particular)
      if (!particular) return
      assert.equal(particular.s, s)
      assert.equal(resonance(operator, fraction(a), fraction(b)), s)
      const t = 0.9
      const evaluate = (p: Fraction[]) => p.reduceRight((value, c) => value * t + toNumber(c), 0)
      const value = Math.exp(a * t) * (evaluate(particular.cosPart) * Math.cos(b * t) + evaluate(particular.sinPart) * Math.sin(b * t))
      close(value, expected, 1e-12)
    })
  }
})

suite("derivación simbólica", () => {
  test("se simplifica como a mano", () => {
    const d = (text: string, name: string) => tex(simplify(differentiate(node(text), name)))
    assert.equal(d("3x*y + y^2", "y"), "3x+2y")
    assert.equal(d("x^2 + x*y", "x"), "2x+y")
    assert.equal(d("x^3 sin(x y)", "y"), "x^{4}\\cos\\left(xy\\right)")
    assert.equal(d("exp(x^2)", "x"), "2xe^{x^{2}}")
  })
})

suite("ecuaciones de primer orden", () => {
  test("exacta y factor integrante", () => {
    const result = exactness(node("3x*y + y^2"), node("x^2 + x*y"), window)
    assert.equal(result.exact.verdict, "no")
    assert.equal(result.factorX.works.verdict, "yes")
    assert.equal(result.factorY.works.verdict, "no")
    assert.equal(tex(result.factorX.g), "\\frac{x+y}{x^{2}+xy}")
    assert.equal(checkFactor(node("x"), node("3x*y + y^2"), node("x^2 + x*y"), window).verdict, "yes")
    assert.equal(checkFactor(node("y"), node("3x*y + y^2"), node("x^2 + x*y"), window).verdict, "no")
    assert.equal(checkPotential(node("x^3 y + x^2 y^2 / 2"), node("x(3x*y + y^2)"), node("x(x^2 + x*y)"), window).verdict, "yes")
    assert.equal(exactness(node("2x*y"), node("x^2 - 1"), window).exact.verdict, "yes")
    assert.equal(exactness(node("y"), node("2x - y*e^y"), window).factorY.works.verdict, "yes")
  })

  test("variables separadas", () => {
    const split = separate(node("x^2 y / (1 + x)"), window)
    assert.equal(split.numeric.verdict, "yes")
    assert.equal(split.split && tex(split.split.g), "\\frac{x^{2}}{x+1}")
    assert.equal(split.split && tex(split.split.h), "y")
    assert.equal(separate(node("x + y"), window).numeric.verdict, "no")
    const hidden = separate(node("exp(x + y)"), window)
    assert.equal(hidden.numeric.verdict, "yes")
    assert.equal(hidden.split, null)
  })

  test("homogénea", () => {
    const result = homogeneity(node("(x^2 + y^2)/(x*y)"), window)
    assert.equal(result.check.verdict, "yes")
    assert.equal(tex(result.reduced), "\\frac{u^{2}+1}{u}")
    assert.equal(homogeneity(node("x + y"), window).check.verdict, "no")
  })

  test("la familia de soluciones evita una vertical donde la pendiente no está definida", () => {
    const curves = solutionFamily(fieldFromNode(exactField(node("3x*y + y^2"), node("x^2 + x*y"))).value, window)
    assert.ok(curves.length >= 10)
    assert.ok(curves.some((curve) => curve[0].x < 0) && curves.some((curve) => curve[curve.length - 1].x > 0))
    assert.equal(solutionFamily((x, y) => x - y, window).every((curve) => curve.length > 300), true)
  })

  test("Riccati", () => {
    const right = riccati(node("1"), node("-2x"), node("x^2 + 1"), node("x"), window)
    assert.equal(right.isSolution.verdict, "yes")
    assert.equal(tex(right.linearCoefficient), "0")
    assert.equal(riccati(node("1"), node("-2x"), node("x^2 + 1"), node("x^2"), window).isSolution.verdict, "no")
  })
})

suite("iterantes de Picard", () => {
  test("exactos (SymPy)", () => {
    const iterates = exactIterates(node("x^2 + y^2"), 0, 0, 4)
    assert.ok(iterates)
    assert.deepEqual(iterates!.slice(1).map((p) => ascendingTex(p)), [
      "\\frac{1}{3}x^{3}",
      "\\frac{1}{3}x^{3}+\\frac{1}{63}x^{7}",
      "\\frac{1}{3}x^{3}+\\frac{1}{63}x^{7}+\\frac{2}{2079}x^{11}+\\frac{1}{59535}x^{15}",
      "\\frac{1}{3}x^{3}+\\frac{1}{63}x^{7}+\\frac{2}{2079}x^{11}+\\frac{13}{218295}x^{15}+\\frac{82}{37328445}x^{19}+\\frac{662}{10438212015}x^{23}+\\frac{4}{3341878155}x^{27}+\\frac{1}{109876902975}x^{31}",
    ])
    assert.deepEqual(exactIterates(node("2x(1 + y)"), 1, 0.5, 3)!.map((p) => ascendingTex(p)), ["\\frac{1}{2}", "-1+\\frac{3}{2}x^{2}", "-\\frac{1}{4}+\\frac{3}{4}x^{4}", "-\\frac{1}{2}+\\frac{3}{4}x^{2}+\\frac{1}{4}x^{6}"])
    assert.equal(exactIterates(node("sin(y)"), 0, 0, 2), null)
  })

  test("numéricos, cotas del teorema e intervalo", () => {
    const f = field("x^2 + y^2")
    const bounds = rectangleBounds(f, 0, 0, 1, 1)
    assert.equal(bounds.M, 2)
    assert.equal(bounds.L, 2)
    assert.equal(bounds.h, 0.5)
    close(errorBound(2, 2, 0.5, 3), 1 / 24)
    const xs = grid(0, -1, 1)
    const iterates = picardIterates(f.value, 0, 0, xs, 3)
    const at = xs.findIndex((x) => Math.abs(x - 0.5) < 1e-12)
    close(iterates[3][at], 0.5 ** 3 / 3 + 0.5 ** 7 / 63 + (2 * 0.5 ** 11) / 2079 + 0.5 ** 15 / 59535, 1e-5)
  })
})

suite("sistemas no lineales", () => {
  const F = field("x(3 - x - 2y)")
  const G = field("y(2 - x - y)")
  test("equilibrios del modelo de competencia y su tipo", () => {
    const found = findEquilibria(F, G, { x: [-0.5, 3.5], y: [-0.5, 2.5] })
    assert.deepEqual(found.map((point) => [point.x, point.y, point.classification.name]), [
      [0, 0, "Nodo inestable"],
      [0, 2, "Nodo estable"],
      [1, 1, "Silla"],
      [3, 0, "Nodo estable"],
    ])
    const saddle = found[2]
    close(saddle.eigenvalues[0].re, Math.SQRT2 - 1, 1e-9)
    close(saddle.eigenvalues[1].re, -Math.SQRT2 - 1, 1e-9)
  })

  test("el péndulo amortiguado: focos estables y sillas", () => {
    const found = findEquilibria(field("y"), field("-sin(x) - 0.3y"), { x: [-4, 4], y: [-2, 2] })
    assert.deepEqual(found.map((point) => point.classification.name), ["Silla", "Foco estable", "Silla"])
  })

  test("una órbita periódica se cierra y las nulclinas salen", () => {
    const orbit = planarOrbit((x, y) => [y, -x], { x: 1, y: 0 }, { x: [-2, 2], y: [-2, 2] })
    assert.ok(orbit.closed)
    assert.ok(zeroSet((x, y) => x - y, { x: [-1, 1], y: [-1, 1] }, 20).length >= 20)
  })
})
