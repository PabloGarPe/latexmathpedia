"use client"

import { DataTable } from "@/components/tools/data-table"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { backwardSubstitution, diagonal, forwardSubstitution, ldlt, luNoPivot, matricesEqual, pivotsFromMinors, solveWithLdlt, solveWithLu, transposeMatrix } from "@/lib/tools/algebra/factorizations"
import { fractionTex, isZero, toNumber, type Fraction } from "@/lib/tools/algebra/fraction"
import { matrixTex, multiply, type Matrix } from "@/lib/tools/algebra/matrix"
import { realMatrixTex } from "@/lib/tools/algebra/real-tex"
import { formatNumber } from "@/lib/tools/format"
import { cholesky, multiplyReal, transposeReal, type Real } from "@/lib/tools/numeric/decompositions"
import { choleskyIteration, qrFull } from "@/lib/tools/numeric/factorizations-extra"

const column = (values: Fraction[]) => matrixTex(values.map((value) => [value]))
const subscript = (k: number) => `A_{${k}}`

// Menores principales dominantes y los pivotes que salen de ellos: u_kk = det(A_k)/det(A_{k−1}).
function MinorsTable({ minors, pivots }: { minors: Fraction[]; pivots: Fraction[] | null }) {
  return (
    <DataTable
      caption="Menores principales dominantes det(A_k) y pivotes u_kk = det(A_k) / det(A_{k−1})"
      columns={["k", "det(A_k)", "u_kk"]}
      rows={minors.map((minor, k) => ({
        key: k,
        cells: [k + 1, <MathBlock key="m" tex={fractionTex(minor)} display={false} />, pivots && pivots[k] ? <MathBlock key="p" tex={fractionTex(pivots[k])} display={false} /> : "—"],
      }))}
    />
  )
}

export function LuNoPivotResults({ a }: { a: Matrix }) {
  const result = luNoPivot(a)
  if (!result.ok) {
    return (
      <>
        <ResultCard label="LU sin pivoteo" value="No existe" detail={result.error} />
        <MinorsTable minors={result.minors} pivots={null} />
        <p className="rounded-lg border bg-muted/40 p-3 text-sm">
          La LU sin intercambiar filas existe si <span className="font-medium">det(A_k) ≠ 0 para k = 1, …, n − 1</span>. Aquí falla el menor {result.failedAt + 1}. Con pivoteo parcial sí hay factorización <strong>PA = LU</strong> (elige «LU con pivoteo parcial»).
        </p>
      </>
    )
  }
  const pivots = result.minors.every((minor, k) => k === 0 || !isZero(result.minors[k - 1])) ? pivotsFromMinors(result.minors) : null
  return (
    <>
      <ResultCard
        label="Factorización LU sin pivoteo"
        value="A = L·U"
        detail={`${result.singular ? "A es singular (u_nn = 0). " : ""}${result.unique ? "L es triangular inferior con unos en la diagonal y la factorización es única." : "Existe pero no es única: un pivote nulo con ceros debajo deja libres los multiplicadores."}`}
        statement={<MathBlock tex={`A=${matrixTex(a)}`} />}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <MathBlock tex={`L=${matrixTex(result.l)}`} />
        <MathBlock tex={`U=${matrixTex(result.u)}`} />
      </div>
      <StatGrid>
        <Stat label="L·U = A" value={matricesEqual(multiply(result.l, result.u), a) ? "Se cumple (exacto)" : "No coincide"} />
        <Stat label="det A" value={<MathBlock tex={fractionTex(result.minors[result.minors.length - 1])} display={false} />} />
      </StatGrid>
      <MinorsTable minors={result.minors} pivots={pivots} />
      <Steps title="Matrices elementales paso a paso">
        {result.steps.length === 0 && <p>No hay nada que eliminar: la matriz es 1×1 o ya es triangular.</p>}
        {result.steps.map((step) => (
          <div key={step.k} className="space-y-1">
            <p>
              Columna {step.k + 1}: multiplicadores {step.multipliers.map((m, i) => `m${step.k + i + 2}${step.k + 1} = ${fractionTextSafe(m)}`).join(", ")}.
            </p>
            <MathBlock tex={`E_{${step.k + 1}}=${matrixTex(step.elementary)},\\qquad E_{${step.k + 1}}A^{(${step.k})}=A^{(${step.k + 1})}=${matrixTex(step.after)}`} />
          </div>
        ))}
        <MathBlock tex="U=E_{n-1}\cdots E_1A,\qquad L=E_1^{-1}\cdots E_{n-1}^{-1}\ \text{(los multiplicadores cambiados de signo)}" />
      </Steps>
    </>
  )
}

const fractionTextSafe = (value: Fraction) => (value.d === BigInt(1) ? String(value.n) : `${value.n}/${value.d}`)

export function LdltResults({ a }: { a: Matrix }) {
  const result = ldlt(a)
  if (!result.ok) return <ResultCard label="Factorización LDLᵀ" value="No se puede" detail={result.error} />
  const d = diagonal(result.d)
  const g = result.positiveDefinite ? choleskyFrom(result.l, result.d) : null
  return (
    <>
      <ResultCard
        label="Factorización LDLᵀ"
        value="A = L·D·Lᵀ"
        detail={result.positiveDefinite ? "D tiene la diagonal positiva: A es definida positiva y tiene Cholesky (G = L·D^{1/2})." : result.d.some(isZero) ? "Algún d_i es 0: A es singular." : "D tiene algún elemento negativo: A no es definida positiva y no tiene Cholesky."}
        statement={<MathBlock tex={`A=${matrixTex(a)}`} />}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <MathBlock tex={`L=${matrixTex(result.l)}`} />
        <MathBlock tex={`D=${matrixTex(d)}`} />
      </div>
      <Stat label="L·D·Lᵀ = A" value={matricesEqual(multiply(multiply(result.l, d), transposeMatrix(result.l)), a) ? "Se cumple (exacto)" : "No coincide"} />
      {g && <MathBlock tex={`G=L\\,D^{1/2}\\approx${realMatrixTex(g)}`} />}
      <Steps title="Cómo se calcula">
        <p>
          Se hace la LU sin pivoteo de la matriz simétrica, <span className="font-mono">A = L·U</span>. Como A es simétrica, <span className="font-mono">U = D·Lᵀ</span> con D la diagonal de U.
        </p>
        <MathBlock tex="d_j=a_{jj}-\sum_{k<j}l_{jk}^2d_k,\qquad l_{ij}=\frac{1}{d_j}\Big(a_{ij}-\sum_{k<j}l_{ik}\,l_{jk}\,d_k\Big)\quad(i>j)" />
        <p>El coste es ⅓n³ operaciones, como Cholesky, pero sin raíces cuadradas y sirve también para matrices simétricas indefinidas.</p>
      </Steps>
    </>
  )
}

// G = L·D^{1/2} con decimales.
function choleskyFrom(l: Matrix, d: Fraction[]): Real {
  return l.map((row) => row.map((value, j) => toNumber(value) * Math.sqrt(toNumber(d[j]))))
}

export function QrFullResults({ a }: { a: Matrix }) {
  const real = a.map((row) => row.map(toNumber))
  const { q, r, rankDeficient } = qrFull(real)
  const [m, n] = [real.length, real[0].length]
  const orthogonality = multiplyReal(transposeReal(q), q).reduce((sum, row, i) => sum + row.reduce((s, value, j) => s + (value - (i === j ? 1 : 0)) ** 2, 0), 0)
  const product = multiplyReal(q, r)
  const residual = Math.sqrt(product.reduce((sum, row, i) => sum + row.reduce((s, value, j) => s + (value - real[i][j]) ** 2, 0), 0))
  return (
    <>
      <ResultCard
        label="QR completa"
        value="A = Q·R"
        detail={`Q es ortogonal de ${m}×${m} y R de ${m}×${n}, triangular superior${rankDeficient ? ". Las columnas de A son dependientes: R tiene algún cero en la diagonal" : m >= n ? " con la diagonal positiva" : ""}.`}
        statement={<MathBlock tex={`A=${matrixTex(a)}`} />}
      />
      <MathBlock tex={`Q=${realMatrixTex(q)}`} />
      <MathBlock tex={`R=${realMatrixTex(r)}`} />
      <StatGrid>
        <Stat label="‖QᵀQ − I‖_F" value={formatNumber(Math.sqrt(orthogonality), 3)} />
        <Stat label="‖A − QR‖_F" value={formatNumber(residual, 3)} />
        {m > n && <Stat label="Columnas de más en Q" value={`${m - n} (base ortonormal del complemento)`} />}
      </StatGrid>
      <Steps title="Cómo se calcula">
        <p>Con reflexiones de Householder se anulan las entradas bajo la diagonal. Las n primeras columnas de Q son las de la QR reducida; las {Math.max(0, m - n)} restantes completan una base ortonormal de ℝ^{m}.</p>
        <MathBlock tex="A=Q\begin{pmatrix}R_1\\0\end{pmatrix}=Q_1R_1,\qquad Q=(Q_1\mid Q_2)" />
      </Steps>
    </>
  )
}

export type SolveVia = "lu" | "ldlt" | "cholesky"
export const SOLVE_METHODS = [
  { value: "lu", label: "LU sin pivoteo" },
  { value: "ldlt", label: "LDLᵀ" },
  { value: "cholesky", label: "Cholesky (GGᵀ)" },
] as const

export function SolveResults({ a, b, via }: { a: Matrix; b: Fraction[]; via: SolveVia }) {
  if (via === "cholesky") {
    const real = a.map((row) => row.map(toNumber))
    const factor = cholesky(real)
    if (!factor.ok) return <ResultCard label="Resolver con Cholesky" value="No se puede" detail={factor.error} />
    const rhs = b.map(toNumber)
    const y = forwardReal(factor.l, rhs)
    const x = backwardReal(transposeReal(factor.l), y)
    return (
      <>
        <ResultCard label="Solución de Ax = b con Cholesky" value={`(${x.map((value) => formatNumber(value, 6)).join("; ")})`} detail="G·y = b (progresiva) y Gᵀ·x = y (regresiva)." statement={<MathBlock tex={`A=${matrixTex(a)},\\ b=${column(b)}`} />} />
        <MathBlock tex={`G=${realMatrixTex(factor.l)},\\quad y=${realMatrixTex(y.map((value) => [value]))},\\quad x=${realMatrixTex(x.map((value) => [value]))}`} />
        <ResidualStat a={a.map((row) => row.map(toNumber))} x={x} b={rhs} />
      </>
    )
  }
  const solved = via === "lu" ? solveWithLu(a, b) : solveWithLdlt(a, b)
  if (!solved.ok) return <ResultCard label="Resolver Ax = b" value="No se puede" detail={solved.error} />
  const x = solved.x
  return (
    <>
      <ResultCard
        label={`Solución de Ax = b con ${via === "lu" ? "LU" : "LDLᵀ"} (exacta)`}
        value={<MathBlock tex={`x=${column(x)}`} />}
        detail={via === "lu" ? "L·y = b (sustitución progresiva) y U·x = y (regresiva)." : "L·y = b, D·z = y y Lᵀ·x = z."}
        statement={<MathBlock tex={`A=${matrixTex(a)},\\ b=${column(b)}`} />}
      />
      <MathBlock tex={`y=${column(solved.y)}${via === "ldlt" && "z" in solved ? `,\\quad z=${column(solved.z)}` : ""},\\quad x=${column(x)}`} />
      <Steps title="Las sustituciones fila a fila">
        {"u" in solved ? <SubstitutionSteps l={solved.l} u={solved.u} b={b} /> : null}
        <MathBlock tex={via === "lu" ? "y_i=b_i-\\sum_{j<i}l_{ij}y_j,\\qquad x_i=\\frac{1}{u_{ii}}\\Big(y_i-\\sum_{j>i}u_{ij}x_j\\Big)" : "y=L^{-1}b,\\quad z=D^{-1}y,\\quad x=L^{-T}z"} />
        <p>Cada sustitución cuesta del orden de n² operaciones; la factorización (⅔n³ o ⅓n³) se hace una sola vez y se reutiliza para otros b.</p>
      </Steps>
    </>
  )
}

function SubstitutionSteps({ l, u, b }: { l: Matrix; u: Matrix; b: Fraction[] }) {
  const y = forwardSubstitution(l, b)
  const x = backwardSubstitution(u, y)
  return (
    <MathBlock tex={`\\begin{aligned}${y.map((value, i) => `y_{${i + 1}}&=${fractionTex(value)}`).join("\\\\")}\\\\[4pt]${x.map((value, i) => `x_{${i + 1}}&=${fractionTex(value)}`).join("\\\\")}\\end{aligned}`} />
  )
}

function forwardReal(l: Real, b: number[]): number[] {
  const y: number[] = []
  l.forEach((row, i) => y.push((b[i] - row.slice(0, i).reduce((sum, value, j) => sum + value * y[j], 0)) / row[i]))
  return y
}
function backwardReal(u: Real, y: number[]): number[] {
  const n = u.length
  const x = new Array<number>(n).fill(0)
  for (let i = n - 1; i >= 0; i--) x[i] = (y[i] - u[i].slice(i + 1).reduce((sum, value, j) => sum + value * x[i + 1 + j], 0)) / u[i][i]
  return x
}

function ResidualStat({ a, x, b }: { a: Real; x: number[]; b: number[] }) {
  const residual = Math.max(...a.map((row, i) => Math.abs(b[i] - row.reduce((sum, value, j) => sum + value * x[j], 0))))
  return <Stat label="Residuo ‖b − Ax‖∞" value={formatNumber(residual, 3)} />
}

export function CholeskyIterationResults({ a, iterations }: { a: Matrix; iterations: number }) {
  const real = a.map((row) => row.map(toNumber))
  const result = choleskyIteration(real, iterations)
  if (!result.ok) return <ResultCard label="Iteración de Cholesky" value="No se puede" detail={result.error} />
  const { rows, eigenvalues } = result
  const last = rows[rows.length - 1]
  const n = real.length
  return (
    <>
      <ResultCard
        label={`Tras ${iterations} iteraciones, la diagonal de A_${iterations}`}
        value={`(${last.matrix.map((row, i) => formatNumber(row[i], 5)).join("; ")})`}
        detail={`Los valores propios de A son (${eigenvalues.map((value) => formatNumber(value, 5)).join("; ")}). Fuera de la diagonal queda ${formatNumber(last.offDiagonal, 2)}.`}
        statement={<MathBlock tex={`A_0=A=G_0G_0^{T},\\quad A_{k+1}=G_k^{T}G_k`} />}
      />
      <PlotChart
        yLog
        label="Tamaño de lo que queda fuera de la diagonal frente al número de iteración"
        xLabel="iteración k"
        series={[{ label: "‖A_k − diag(A_k)‖_F", markers: true, ...SERIES_STYLES[0], points: rows.filter((row) => row.offDiagonal > 0).map((row) => ({ x: row.k, y: row.offDiagonal })) }]}
      />
      <DataTable
        caption="La diagonal de cada A_k (tiende a los valores propios, de mayor a menor)"
        columns={["k", ...Array.from({ length: n }, (_, i) => `a${i + 1}${i + 1}`), "Fuera de la diagonal"]}
        rows={rows.map((row) => ({ key: row.k, cells: [row.k, ...row.matrix.map((r, i) => formatNumber(r[i], 6)), formatNumber(row.offDiagonal, 3)] }))}
      />
      <Steps title="Por qué funciona">
        <p>
          Cada A_{"{k+1}"} = GᵀG es <strong>semejante</strong> a A_k = GGᵀ (porque Gᵀ·A_k·G⁻ᵀ = GᵀG), así que conserva los valores propios, la traza y el determinante. Además sigue siendo simétrica definida positiva, y la sucesión tiende a una matriz diagonal.
        </p>
        <MathBlock tex={`${subscript(0)}=${matrixTex(a)}\\ \\longrightarrow\\ ${subscript(iterations)}\\approx${realMatrixTex(last.matrix)}`} />
      </Steps>
    </>
  )
}
