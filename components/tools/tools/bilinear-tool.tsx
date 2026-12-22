"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { isValid, lagrange, quadraticText } from "@/lib/tools/algebra/bilinear"
import { fractionText } from "@/lib/tools/algebra/fraction"
import { isSymmetric, matrixTex, parseMatrix } from "@/lib/tools/algebra/matrix"

const DEFAULTS = { a: "1 2 0\n2 1 0\n0 0 3" }

export function BilinearTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const a = parseMatrix(values.a, 6)
  const square = a.ok && a.value.length === a.value[0].length
  const symmetric = a.ok && square && isSymmetric(a.value)
  const error = !a.ok ? a.error : !square ? "La matriz tiene que ser cuadrada." : !symmetric ? "La matriz tiene que ser simétrica (A = Aᵀ)." : null
  const report = a.ok && !error ? lagrange(a.value) : null
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Matriz simétrica A de la forma f(x, y) = xᵀAy" value={values.a} onChange={(v) => setValue("a", v)} rows={5} error={error} hint="Una fila por línea (hasta 6 × 6); valen fracciones." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!report || !a.ok ? (
        <InvalidNotice>{error ?? ""}</InvalidNotice>
      ) : (
        <>
          <ResultCard
            label="Forma cuadrática"
            statement={<MathBlock tex={`q(x)=${quadraticText(a.value, fractionText).replace(/²/g, "^2")}`} />}
            value={report.kind}
            detail={`Signatura (${report.positive}, ${report.negative}, ${report.zero}): ${report.positive} positivo(s), ${report.negative} negativo(s) y ${report.zero} nulo(s); rango ${report.rank}.`}
          />
          <MathBlock tex={`P^{T}AP=D:\\quad ${matrixTex(report.change)}^{T}${matrixTex(a.value)}${matrixTex(report.change)}=${matrixTex(report.congruent)}`} />
          <p className="text-sm text-muted-foreground">En las nuevas coordenadas y (con x = P·y): q = {quadraticText(report.congruent, fractionText, "y")}. {isValid(report) ? "Comprobado: PᵀAP es diagonal y P es regular." : "Revisa la matriz."}</p>
          <DataTable
            caption="Signatura (ley de inercia de Sylvester)"
            columns={["Elementos de la diagonal", "Cantidad"]}
            rows={[
              { key: "p", cells: ["Positivos (p)", String(report.positive)] },
              { key: "n", cells: ["Negativos (q)", String(report.negative)] },
              { key: "z", cells: ["Nulos", String(report.zero)] },
            ]}
          />
          <Steps title="Pasos del método de Lagrange">
            {report.steps.map((step, i) => (
              <div key={i}>
                <p>{step.description}</p>
                <MathBlock tex={matrixTex(step.matrix)} />
              </div>
            ))}
          </Steps>
          <Callout>La signatura no depende de las operaciones elegidas (ley de inercia de Sylvester), aunque la matriz diagonal y la P sí pueden variar.</Callout>
        </>
      )}
    </ToolLayout>
  )
}
