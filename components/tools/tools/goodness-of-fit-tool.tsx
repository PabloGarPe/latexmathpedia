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
import { goodnessOfFit } from "@/lib/tools/stats/hypothesis"
import { parseIntegerIn, parseOpenProbability } from "@/lib/tools/stats/inputs"

const DEFAULTS = { obs: "315 108 101 32", teor: "9 3 3 1", m: "0", alpha: "0,05" }
const MAX_CATEGORIES = 100

export function GoodnessOfFitTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)

  const observed = parseNumberList(values.obs)
  const theory = parseNumberList(values.teor)
  const k = observed.values.length
  const observedError =
    observed.invalid != null
      ? `No entiendo «${observed.invalid}».`
      : k < 2
        ? "Hacen falta al menos 2 categorías."
        : k > MAX_CATEGORIES
          ? `Como mucho ${MAX_CATEGORIES} categorías.`
          : observed.values.some((value) => value < 0 || !Number.isInteger(value))
            ? "Las frecuencias observadas son recuentos: enteros no negativos."
            : observed.values.every((value) => value === 0)
              ? "Todas las frecuencias son 0."
              : null
  const theoryError =
    theory.invalid != null
      ? `No entiendo «${theory.invalid}».`
      : theory.values.length > 0 && theory.values.length !== k
        ? `Tiene que haber ${k} valores, uno por categoría (o ninguno).`
        : theory.values.some((value) => value <= 0)
          ? "Las proporciones teóricas tienen que ser mayores que 0."
          : null
  const estimated = parseIntegerIn(values.m, "El número de parámetros", 0, Math.max(0, k - 2))
  const alpha = parseOpenProbability(values.alpha, "α")
  const ready = !observedError && !theoryError && estimated.ok && alpha.ok

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Frecuencias observadas" value={values.obs} onChange={(v) => setValue("obs", v)} error={observedError} hint="Una por categoría, separadas por espacios." rows={3} />
          <TextAreaField label="Proporciones o frecuencias teóricas" value={values.teor} onChange={(v) => setValue("teor", v)} error={theoryError} hint="En cualquier escala: 9 3 3 1, 0,5 0,3 0,2 o 1/3 1/3 1/3. Vacío = todas iguales." rows={3} />
          <NumberField label="Parámetros estimados con los datos (m)" value={values.m} onChange={(v) => setValue("m", v)} error={estimated.ok ? null : estimated.error} hint="Restan grados de libertad." />
          <NumberField label="Nivel de significación (α)" value={values.alpha} onChange={(v) => setValue("alpha", v)} error={alpha.ok ? null : alpha.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ready ? (
        (() => {
          const weights = theory.values.length ? theory.values : observed.values.map(() => 1)
          const result = goodnessOfFit({ observed: observed.values, weights, estimated: estimated.value, alpha: alpha.value })
          const to = Math.max(result.df + 4.5 * Math.sqrt(2 * result.df), result.statistic * 1.2, result.critical[0] * 1.25)
          return (
            <TestResults
              outcome={result}
              alpha={alpha.value}
              statisticLabel={`Estadístico χ² (${result.df} g. l.)`}
              curve={sampleCurve((x) => chiSquarePdf(result.df, x), result.df === 1 ? to / 400 : 0, to, 240)}
              distributionName={`χ² con ${result.df} grados de libertad`}
              warning={result.smallExpected > 0 ? `Hay ${result.smallExpected} frecuencias esperadas menores que 5: conviene agrupar categorías.` : null}
              steps={[
                `H_0:\\ \\text{los datos siguen el modelo teórico}\\qquad H_1:\\ \\text{no lo siguen}`,
                `E_i=N\\,p_i,\\qquad N=${texNumber(result.total)}`,
                `\\chi^2=\\sum\\frac{(O_i-E_i)^2}{E_i}=${texNumber(result.statistic)}`,
                `\\nu=k-1-m=${k}-1-${estimated.value}=${result.df}`,
              ]}
            >
              <DataTable
                caption="Frecuencias observadas y esperadas, y aportación de cada categoría al estadístico"
                columns={["Categoría", "Observada (O)", "Esperada (E)", "(O − E)²/E"]}
                rows={observed.values.map((value, i) => ({
                  key: i,
                  highlighted: result.expected[i] < 5,
                  cells: [i + 1, formatNumber(value), formatNumber(result.expected[i]), formatNumber(result.contributions[i])],
                }))}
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
