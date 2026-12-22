import { test } from "node:test"
import assert from "node:assert/strict"
import { seededRandom } from "../random.ts"
import { lowRank, svd } from "../tools/numeric/orthogonal.ts"
import {
  angleBetween, apply, bestLine, COLUMNS, crossing, DATA, determinant, distance, dot3, errorsAlong, errorsOf, iteration, jacobiRadius, length, multiply,
  NEARLY_PARALLEL, onFloor, partialMatrix, picture, pictureLayers, powerSteps, reach, residual, residualRegion, shearing, SIZE, solve, spinning, squares,
  stepsPerDigit, turn, turnStretchTurn, view, WELL_CROSSED, withAxes, type Mat, type System, type Vec,
} from "./matrices.ts"

const close = (a: number, b: number, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} ≠ ${b}`)
const closeAll = (a: number[], b: number[], tolerance?: number) => a.forEach((value, i) => close(value, b[i], tolerance))
const random = seededRandom(7)
const matrices: Mat[] = Array.from({ length: 60 }, () => [[random() * 6 - 3, random() * 6 - 3], [random() * 6 - 3, random() * 6 - 3]])

test("giro, estiramiento y giro: recompone la matriz y coincide con la SVD", () => {
  const { sigma } = turnStretchTurn([[3, 0], [4, 5]])
  closeAll(sigma, [3 * Math.sqrt(5), Math.sqrt(5)])
  for (const a of matrices) {
    const { sigma } = turnStretchTurn(a)
    closeAll([sigma[0], Math.abs(sigma[1])], svd(a).s)
    assert.equal(sigma[1] < 0, determinant(a) < 0)
    closeAll(partialMatrix(a, 3).flat(), a.flat())
    closeAll(partialMatrix(a, 0).flat(), [1, 0, 0, 1])
    // Tras el primer giro las longitudes no han cambiado.
    close(length(apply(partialMatrix(a, 1), [1, 2])), Math.sqrt(5))
  }
})

test("solo las direcciones singulares siguen siendo perpendiculares, y σ₁ es el mayor estiramiento", () => {
  const a: Mat = [[3, 0], [4, 5]]
  const { sigma, first } = turnStretchTurn(a)
  close(angleBetween(apply(a, apply(turn(-first), [1, 0])), apply(a, apply(turn(-first), [0, 1]))), 90, 1e-6)
  const longest = Math.max(...Array.from({ length: 3600 }, (_, i) => length(apply(a, [Math.cos(i / 572.9), Math.sin(i / 572.9)]))))
  close(longest, sigma[0], 1e-5)
})

test("imágenes: el tablero tiene rango 2, el gato se aproxima pronto y el ruido no", () => {
  assert.equal(pictureLayers("tablero").rank, 2)
  const share = (id: "gato" | "ruido", k: number) => squares(pictureLayers(id).s.slice(k)) / squares(pictureLayers(id).s.slice(1))
  assert.ok(share("gato", 12) < 0.02)
  assert.ok(share("ruido", 12) > 0.4)
  const cat = picture("gato")
  assert.ok(cat.flat().every((value) => value >= 0 && value <= 1))
  // Eckart-Young: el error de Aₖ, en norma 2, es σₖ₊₁.
  const [layers, k] = [pictureLayers("gato"), 5]
  const near = lowRank(layers, k)
  close(svd(cat.map((row, i) => row.map((value, j) => value - near[i][j]))).s[0], layers.s[k], 1e-8)
  assert.equal(cat.length, SIZE)
})

test("el sistema de los apuntes salta de (1, 1) a (−1, 0) al mover b una centésima", () => {
  closeAll(solve(NEARLY_PARALLEL), [1, 1])
  closeAll(solve({ ...NEARLY_PARALLEL, b: [-1, 0.99] }), [-1, 0])
  closeAll(solve(WELL_CROSSED), [1, 1])
  assert.ok(distance(solve({ ...WELL_CROSSED, b: [-1, 2.99] }), [1, 1]) < 0.01)
  for (const system of [NEARLY_PARALLEL, WELL_CROSSED]) for (const corner of residualRegion(system, 0.05)) close(residual(system, corner), 0.05)
})

test("rombo de soluciones: sus esquinas y el número de condición", () => {
  for (const degrees of [4, 20, 60, 90]) {
    const { half, kappa, long, short } = crossing(degrees, 0.1)
    // Normales unitarias de las rectas de pendiente ±tan(θ/2).
    const a: Mat = [[-Math.sin(half), Math.cos(half)], [Math.sin(half), Math.cos(half)]]
    const { s } = svd(a)
    close(kappa, s[0] / s[1], 1e-8)
    const corners = residualRegion({ a, b: [0, 0] }, 0.1)
    close(Math.max(...corners.map(([x]) => x)), long)
    close(Math.max(...corners.map(([, y]) => y)), short)
  }
})

test("mínimos cuadrados: el ejemplo de los apuntes y el error perpendicular a las columnas", () => {
  const points: Vec[] = [[0, 0], [1, 2], [2, 1]]
  const line = bestLine(points)
  closeAll([line.slope, line.intercept], [0.5, 0.5])
  close(squares(errorsOf(points, line)), 1.5)
  const error = DATA.map((value, i) => value - reach(line)[i]) as [number, number, number]
  for (const column of COLUMNS) close(dot3(error, column), 0)
  for (const [ds, di] of [[0.1, 0], [0, 0.1], [-0.1, 0.05]]) assert.ok(squares(errorsOf(points, { slope: line.slope + ds, intercept: line.intercept + di })) > 1.5)
  // El suelo es el plano de las columnas, y el cambio de base no cambia longitudes.
  for (const column of COLUMNS) close(onFloor(column)[2], 0)
  close(onFloor(DATA)[2], Math.sqrt(1.5))
  close(Math.hypot(...onFloor(DATA)), Math.sqrt(5))
  closeAll(view([0, 0, 1], 1, 0), [0, 1])
})

test("Jacobi y Gauss-Seidel: en 2 × 2 el radio de uno es el cuadrado del otro", () => {
  const notes: System = { a: [[1, 1], [1, -2]], b: [2, 0] }
  closeAll(solve(notes), [4 / 3, 2 / 3])
  close(jacobiRadius(notes), Math.SQRT1_2)
  const swapped: System = { a: [[1, -2], [1, 1]], b: [0, 2] }
  close(jacobiRadius(swapped), Math.SQRT2)
  for (const system of [notes, { a: [[3, -2], [-2, 3]], b: [1, 1] } as System]) {
    const [exact, rho] = [solve(system), jacobiRadius(system)]
    const gap = (method: "jacobi" | "gauss-seidel", k: number) => distance(iteration(system, method, [-1, 0.3], k)[k].x, exact)
    close(gap("jacobi", 12) / gap("jacobi", 10), rho ** 2, 1e-9)
    close(gap("gauss-seidel", 8) / gap("gauss-seidel", 7), rho ** 2, 1e-9)
  }
})

test("radio espectral: por debajo de 1 acaba encogiendo, aunque antes crezca", () => {
  const sizes = errorsAlong(shearing(0.7), [0, 1], 40).map(length)
  assert.ok(Math.max(...sizes) > 1.5 && sizes[40] < 1e-3)
  close(length(errorsAlong(spinning(0.7), [0, 1], 10)[10]), 0.7 ** 10)
  assert.ok(length(errorsAlong(spinning(1.1), [0, 1], 20)[20]) > 6)
  close(stepsPerDigit(0.1), 1)
  assert.equal(stepsPerDigit(1), Infinity)
})

test("método de la potencia: el ángulo se reduce por λ₂/λ₁ y parado si sale sobre v₂", () => {
  const [axis, second] = [0.5, 1.2]
  const a = withAxes(axis, second)
  closeAll(apply(a, [Math.cos(axis), Math.sin(axis)]), [2 * Math.cos(axis), 2 * Math.sin(axis)])
  const slope = ({ x }: { x: Vec }) => Math.tan((angleBetween(x, [Math.cos(axis), Math.sin(axis)]) * Math.PI) / 180)
  const rows = powerSteps(a, [1, -0.2], 30)
  close(slope(rows[4]) / slope(rows[3]), second / 2, 1e-9)
  close(rows[30].estimate, 2, 1e-9)
  close(powerSteps(a, [-Math.sin(axis), Math.cos(axis)], 5)[5].estimate, second, 1e-9)
  closeAll(multiply(turn(0.3), turn(-0.3)).flat(), [1, 0, 0, 1])
})
