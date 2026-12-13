"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat } from "@/components/tools/result-card"
import { ScatterChart } from "@/components/tools/scatter-chart"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { parseNumber, parseNumberList } from "@/lib/tools/parse-number"
import { linearRegression, type Point } from "@/lib/tools/stats/regression"

const DEFAULTS = { datos: "1 2,1\n2 3,9\n3 6,2\n4 7,8\n5 10,1\n6 12,2", x0: "7" }
const MAX_POINTS = 2000
const TABLE_ROWS = 100

function parsePoints(text: string): { points: Point[]; error: string | null } {
  const points: Point[] = []
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean)
  for (const [index, line] of lines.entries()) {
    const row = parseNumberList(line)
    if (row.invalid != null) return { points, error: `Línea ${index + 1}: no entiendo «${row.invalid}».` }
    if (row.values.length !== 2) return { points, error: `Línea ${index + 1}: hacen falta dos valores, x e y.` }
    points.push({ x: row.values[0], y: row.values[1] })
  }
  if (points.length < 2) return { points, error: "Hacen falta al menos 2 puntos." }
  if (points.length > MAX_POINTS) return { points, error: `Como mucho ${MAX_POINTS} puntos.` }
  if (points.every((point) => point.x === points[0].x)) return { points, error: "Todas las x son iguales: no hay recta de regresión de y sobre x." }
  return { points, error: null }
}

export function RegressionTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const { points, error } = parsePoints(values.datos)
  const x0 = values.x0.trim() === "" ? null : parseNumber(values.x0)
  const x0Error = values.x0.trim() !== "" && x0 == null ? "x₀ tiene que ser un número." : null
  const result = error ? null : linearRegression(points)

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Datos (x y)" value={values.datos} onChange={(v) => setValue("datos", v)} error={error} hint="Un punto por línea: x e y separados por un espacio o punto y coma." rows={10} />
          <NumberField label="Predecir en x₀ (opcional)" value={values.x0} onChange={(v) => setValue("x0", v)} error={x0Error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {result ? (
        <>
          <ResultCard
            label="Recta de regresión de y sobre x"
            value={`y = ${formatNumber(result.intercept)} ${result.slope < 0 ? "−" : "+"} ${formatNumber(Math.abs(result.slope))}·x`}
            detail={x0 == null ? undefined : `Predicción en x₀ = ${formatNumber(x0)}: y = ${formatNumber(result.intercept + result.slope * x0)}`}
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Correlación (r)" value={result.r == null ? "—" : formatNumber(result.r)} />
            <Stat label="Determinación (R²)" value={result.r2 == null ? "—" : formatNumber(result.r2)} />
            <Stat label="Error típico residual" value={result.standardError == null ? "—" : formatNumber(result.standardError)} />
            {result.slopeTest && (
              <>
                <Stat label="IC 95 % de la pendiente" value={`(${formatNumber(result.slopeTest.lower, 4)} ; ${formatNumber(result.slopeTest.upper, 4)})`} />
                <Stat label="t para H₀: pendiente = 0" value={formatNumber(result.slopeTest.statistic)} />
                <Stat label="p-valor" value={formatNumber(result.slopeTest.pValue)} />
              </>
            )}
          </div>
          <ScatterChart
            points={points}
            slope={result.slope}
            intercept={result.intercept}
            prediction={x0 == null ? null : { x: x0, y: result.intercept + result.slope * x0 }}
            label={`Diagrama de dispersión de ${result.n} puntos con la recta de regresión`}
          />
          <Steps>
            <MathBlock tex={`n=${result.n},\\quad \\bar x=${texNumber(result.meanX)},\\quad \\bar y=${texNumber(result.meanY)}`} />
            <MathBlock tex={`S_{xx}=\\sum(x_i-\\bar x)^2=${texNumber(result.sxx)},\\quad S_{yy}=${texNumber(result.syy)},\\quad S_{xy}=\\sum(x_i-\\bar x)(y_i-\\bar y)=${texNumber(result.sxy)}`} />
            <MathBlock tex={`b=\\frac{S_{xy}}{S_{xx}}=${texNumber(result.slope)},\\qquad a=\\bar y-b\\,\\bar x=${texNumber(result.intercept)}`} />
            {result.r != null && <MathBlock tex={`r=\\frac{S_{xy}}{\\sqrt{S_{xx}S_{yy}}}=${texNumber(result.r)},\\qquad R^2=${texNumber(result.r2 ?? 0)}`} />}
          </Steps>
          <DataTable
            caption={points.length > TABLE_ROWS ? `Primeros ${TABLE_ROWS} puntos, con su predicción y su residuo` : "Cada punto con su predicción y su residuo"}
            columns={["x", "y", "ŷ", "Residuo"]}
            rows={points.slice(0, TABLE_ROWS).map((point, i) => {
              const fitted = result.intercept + result.slope * point.x
              return { key: i, cells: [formatNumber(point.x), formatNumber(point.y), formatNumber(fitted), formatNumber(point.y - fitted, 4)] }
            })}
          />
        </>
      ) : (
        <InvalidNotice>Corrige los datos para ver el resultado.</InvalidNotice>
      )}
    </ToolLayout>
  )
}
