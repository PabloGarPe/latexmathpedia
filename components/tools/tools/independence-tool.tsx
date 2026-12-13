"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { TestResults } from "@/components/tools/test-results"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { parseNumberList } from "@/lib/tools/parse-number"
import { chiSquarePdf } from "@/lib/tools/stats/chi-square"
import { sampleCurve } from "@/lib/tools/stats/curve"
import { independence } from "@/lib/tools/stats/hypothesis"
import { parseOpenProbability } from "@/lib/tools/stats/inputs"

const DEFAULTS = { tabla: "30 20 10\n20 25 15", alpha: "0,05" }
const MAX_SIDE = 20

function parseTable(text: string): { table: number[][]; error: string | null } {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean)
  const table: number[][] = []
  for (const line of lines) {
    const row = parseNumberList(line)
    if (row.invalid != null) return { table, error: `No entiendo «${row.invalid}».` }
    table.push(row.values)
  }
  if (table.length < 2 || (table[0]?.length ?? 0) < 2) return { table, error: "La tabla necesita al menos 2 filas y 2 columnas." }
  if (table.length > MAX_SIDE || table[0].length > MAX_SIDE) return { table, error: `Como mucho ${MAX_SIDE} filas y columnas.` }
  if (table.some((row) => row.length !== table[0].length)) return { table, error: "Todas las filas necesitan el mismo número de valores." }
  if (table.some((row) => row.some((value) => value < 0 || !Number.isInteger(value)))) return { table, error: "Son recuentos: enteros no negativos." }
  const emptyRow = table.some((row) => row.every((value) => value === 0))
  const emptyColumn = table[0].some((_, j) => table.every((row) => row[j] === 0))
  if (emptyRow || emptyColumn) return { table, error: "No puede haber una fila o una columna entera a 0." }
  return { table, error: null }
}

export function IndependenceTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const { table, error } = parseTable(values.tabla)
  const alpha = parseOpenProbability(values.alpha, "α")

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Tabla de contingencia (observadas)" value={values.tabla} onChange={(v) => setValue("tabla", v)} error={error} hint="Una fila por línea; valores separados por espacios. Sin totales." rows={6} />
          <NumberField label="Nivel de significación (α)" value={values.alpha} onChange={(v) => setValue("alpha", v)} error={alpha.ok ? null : alpha.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!error && alpha.ok ? (
        (() => {
          const result = independence(table, alpha.value)
          const to = Math.max(result.df + 4.5 * Math.sqrt(2 * result.df), result.statistic * 1.2, result.critical[0] * 1.25)
          const columns = ["", ...table[0].map((_, j) => `Columna ${j + 1}`), "Total"]
          return (
            <TestResults
              outcome={result}
              alpha={alpha.value}
              statisticLabel={`Estadístico χ² (${result.df} g. l.)`}
              extra={[{ label: "V de Cramér (intensidad, de 0 a 1)", value: formatNumber(result.cramer, 4) }]}
              curve={sampleCurve((x) => chiSquarePdf(result.df, x), result.df === 1 ? to / 400 : 0, to, 240)}
              distributionName={`χ² con ${result.df} grados de libertad`}
              warning={result.smallExpected > 0 ? `Hay ${result.smallExpected} frecuencias esperadas menores que 5: conviene agrupar filas o columnas.` : null}
              steps={[
                `H_0:\\ \\text{las dos variables son independientes}\\qquad H_1:\\ \\text{están asociadas}`,
                `E_{ij}=\\frac{(\\text{total fila }i)\\cdot(\\text{total columna }j)}{N},\\qquad N=${texNumber(result.total)}`,
                `\\chi^2=\\sum\\frac{(O_{ij}-E_{ij})^2}{E_{ij}}=${texNumber(result.statistic)}`,
                `\\nu=(f-1)(c-1)=${table.length - 1}\\cdot ${table[0].length - 1}=${result.df}`,
              ]}
            >
              <DataTable
                caption="Frecuencias observadas y, entre paréntesis, las esperadas si fueran independientes"
                columns={columns}
                rows={[
                  ...table.map((row, i) => ({
                    key: i,
                    cells: [`Fila ${i + 1}`, ...row.map((value, j) => `${value} (${formatNumber(result.expected[i][j], 4)})`), result.rowTotals[i]],
                  })),
                  { key: "total", cells: ["Total", ...result.columnTotals, result.total] },
                ]}
              />
            </TestResults>
          )
        })()
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}
