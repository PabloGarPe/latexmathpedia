"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { NumberField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { eigen, polynomialTex } from "@/lib/tools/algebra/eigen"
import { add, fractionTex, mul, toNumber, ZERO, type Fraction } from "@/lib/tools/algebra/fraction"
import { matrixTex, parseMatrix, type Matrix } from "@/lib/tools/algebra/matrix"
import { realMatrixTex } from "@/lib/tools/algebra/real-tex"
import { formatNumber, texNumber } from "@/lib/tools/format"
import {
  basisTex,
  combinationTex,
  determinant,
  evaluateExponential,
  expmNumeric,
  exponentialTex,
  functionMatrixTex,
  matrixExponential,
} from "@/lib/tools/ode/matrix-exponential"
import { groupTex } from "@/lib/tools/ode/spectrum"
import { parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { a: "2 -1\n1 2", t: "1", x0: "" }
const MAX = 4

export function MatrixExponentialTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = useMemo(() => parseMatrix(values.a, MAX), [values.a])
  const n = parsed.ok ? parsed.value.length : 0
  const error = !parsed.ok ? parsed.error : parsed.value.length !== parsed.value[0].length ? "La matriz tiene que ser cuadrada." : n < 2 || n > MAX ? `Entre 2×2 y ${MAX}×${MAX}.` : null
  const t = parseReal(values.t, "t")
  const x0 = useMemo(() => (values.x0.trim() === "" ? null : parseMatrix(values.x0, MAX)), [values.x0])
  const x0Error = x0 && (!x0.ok ? x0.error : x0.value.length !== 1 || x0.value[0].length !== n ? `Escribe ${n || "n"} números en una línea.` : null)

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Matriz A de x′ = Ax" value={values.a} onChange={(v) => setValue("a", v)} error={error} rows={3} hint={`Una fila por línea, de 2×2 a ${MAX}×${MAX}. Admite fracciones.`} />
          <NumberField label="Evaluar en t =" value={values.t} onChange={(v) => setValue("t", v)} error={t.ok ? null : t.error} />
          <TextField label="Condición inicial x(0) (opcional)" value={values.x0} onChange={(v) => setValue("x0", v)} error={x0Error ?? null} placeholder="1 0" hint="Para la solución x(t) = e^(tA)·x(0)." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok && !error && t.ok ? <Results matrix={parsed.value} t={t.value} x0={x0 && x0.ok && !x0Error ? x0.value[0] : null} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function caseOf(matrix: Matrix) {
  const info = eigen(matrix)
  const complex = info.eigenvalues.some((value) => value.approx.im !== 0)
  if (!info.diagonalizable) return { name: "No diagonalizable", detail: "Hay un autovalor con menos autovectores que su multiplicidad: aparecen potencias de t (bloques de Jordan).", info }
  if (complex) return { name: "Autovalores complejos", detail: "Cada par α ± βi aporta una exponencial por un coseno y otra por un seno de βt.", info }
  return { name: "Diagonalizable", detail: "Basta con diagonalizar: con D diagonal de autovalores, e^(tA) = P·e^(tD)·P⁻¹.", info }
}

function Results({ matrix, t, x0 }: { matrix: Matrix; t: number; x0: Fraction[] | null }) {
  const result = useMemo(() => matrixExponential(matrix), [matrix])
  const kind = useMemo(() => caseOf(matrix), [matrix])
  const n = matrix.length
  const numeric = matrix.map((row) => row.map(toNumber))
  const exactTrace = matrix.reduce((total, row, i) => add(total, row[i]), ZERO)
  const trace = toNumber(exactTrace)
  const atT = result.exact ? evaluateExponential(result.basis, result.coefficients, t) : expmNumeric(numeric, t)
  const detAtT = determinant(atT)

  const eigenvaluesTex = result.groups.map((group) => `${groupTex(group)}${group.multiplicity > 1 ? `\\ (\\times${group.multiplicity})` : ""}`).join(",\\quad ")

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`x'=Ax,\\qquad A=${matrixTex(matrix)}`} />}
        label="Caso"
        value={result.exact ? kind.name : "Sin forma cerrada sencilla"}
        detail={
          result.exact ? (
            <>
              Autovalores: <MathBlock tex={eigenvaluesTex} display={false} />. {kind.detail}
            </>
          ) : (
            "El polinomio característico tiene un factor irreducible de grado 3 o más: los autovalores no se escriben con raíces cuadradas, así que la exponencial solo se da en decimales."
          )
        }
      />
      {result.exact && (
        <div className="rounded-xl border p-3">
          <h2 className="text-sm font-semibold">Matriz fundamental principal</h2>
          <MathBlock tex={`\\Phi(t)=e^{tA}=${functionMatrixTex(result.coefficients, result.basis)}`} />
          <p className="text-xs text-muted-foreground">
            {result.verified ? "Comprobado de forma exacta: Φ′(t) = AΦ(t) y Φ(0) = I, así que es la matriz fundamental con Φ(0) = I." : "No se ha podido comprobar Φ′ = AΦ."}
          </p>
        </div>
      )}
      {result.exact && x0 && (
        <div className="rounded-xl border p-3">
          <h2 className="text-sm font-semibold">Solución con x(0) dado</h2>
          <MathBlock
            tex={`x(t)=e^{tA}x(0)=\\begin{pmatrix}${Array.from({ length: n }, (_, r) =>
              combinationTex(
                result.coefficients.map((m) => m[r].reduce((total, value, c) => add(total, mul(value, x0[c])), ZERO)),
                result.basis,
              ),
            ).join("\\\\[4pt]")}\\end{pmatrix}`}
          />
        </div>
      )}
      <div className="rounded-xl border p-3">
        <h2 className="text-sm font-semibold">En t = {formatNumber(t)}</h2>
        <MathBlock tex={`e^{${texNumber(t)}A}\\approx ${realMatrixTex(atT, 6)}`} />
      </div>
      <StatGrid>
        <Stat label="Traza de A" value={formatNumber(trace)} />
        <Stat label={`det e^(tA) en t = ${formatNumber(t)}`} value={formatNumber(detAtT, 8)} />
        <Stat label={`e^(t·tr A) en t = ${formatNumber(t)}`} value={formatNumber(Math.exp(trace * t), 8)} />
      </StatGrid>
      <div className="rounded-xl border p-3">
        <h2 className="text-sm font-semibold">Fórmula de Liouville</h2>
        <MathBlock tex={`\\det\\Phi(t)=\\det\\Phi(0)\\,e^{\\int_0^t \\operatorname{tr}A\\,ds}=e^{t\\operatorname{tr}A}=${exponentialTex(exactTrace) || "1"}`} />
        <p className="text-xs text-muted-foreground">Las dos cifras de arriba coinciden: el determinante de la matriz fundamental nunca se anula.</p>
      </div>
      {result.exact && (
        <Steps>
          <MathBlock tex={`p(\\lambda)=\\det(\\lambda I-A)=${polynomialTex(result.characteristic)}`} />
          <p>
            1. Cada raíz da funciones de la base: <MathBlock tex="t^ke^{\lambda t}" display={false} /> con k menor que su multiplicidad y, para cada par α ± βi,{" "}
            <MathBlock tex="t^ke^{\alpha t}\cos(\beta t)" display={false} /> y <MathBlock tex="t^ke^{\alpha t}\sin(\beta t)" display={false} />.
          </p>
          <MathBlock tex={result.basis.map((phi, i) => `\\varphi_{${i + 1}}=${basisTex(phi)}`).join(",\\quad ")} />
          <p>
            2. Se escribe <MathBlock tex="e^{tA}=\sum_i \varphi_i(t)\,C_i" display={false} /> y se imponen <MathBlock tex={`\Phi^{(j)}(0)=A^j`} display={false} /> para j = 0, …, {n - 1}: un sistema con las
            derivadas de las φᵢ en 0.
          </p>
          <MathBlock tex={`W=\\left(\\varphi_i^{(j)}(0)\\right)=${matrixTex(result.wronskian)}`} />
          <p>3. Al resolverlo salen las matrices:</p>
          <MathBlock tex={result.coefficients.map((m, i) => `C_{${i + 1}}=${matrixTex(m)}`).join(",\\quad ")} />
          {kind.info.diagonalizable && kind.info.allExact && <DiagonalCheck info={kind.info} />}
        </Steps>
      )}
    </>
  )
}

function DiagonalCheck({ info }: { info: ReturnType<typeof eigen> }) {
  const columns = info.eigenvalues.flatMap((value) => (value.exactVectors ?? []).map((vector) => ({ vector, value: value.exact! })))
  const n = columns.length
  const p = Array.from({ length: n }, (_, i) => columns.map((column) => fractionTex(column.vector[i])).join(" & ")).join("\\\\")
  const d = columns.map((column, i) => columns.map((_, j) => (i === j ? exponentialTex(column.value) || "1" : "0")).join(" & ")).join("\\\\")
  return (
    <>
      <p>
        4. Caso diagonal: con los autovectores en las columnas de P, <MathBlock tex="e^{tA}=P\,e^{tD}P^{-1}" display={false} />, que da lo mismo.
      </p>
      <MathBlock tex={`P=\\begin{pmatrix}${p}\\end{pmatrix},\\qquad e^{tD}=\\begin{pmatrix}${d}\\end{pmatrix}`} />
    </>
  )
}
