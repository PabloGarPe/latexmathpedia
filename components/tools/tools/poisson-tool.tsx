"use client"

import { useCallback, useMemo } from "react"
import { NumberField, SelectField } from "@/components/tools/fields"
import { DiscreteResults } from "@/components/tools/discrete-results"
import { ToolActions } from "@/components/tools/copy-link-button"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { texNumber } from "@/lib/tools/format"
import { parseNumber } from "@/lib/tools/parse-number"
import { buildDiscreteQuery, DISCRETE_MODES, isDiscreteMode } from "@/lib/tools/stats/discrete-form"
import { POISSON_MAX_LAMBDA, poissonPmf, poissonQuery, poissonRange } from "@/lib/tools/stats/poisson"

const DEFAULTS = { lambda: "3", modo: "eq", k: "2", a: "2", b: "5" }
// k máximo que se admite (más allá la probabilidad es ~0 para cualquier λ permitido).
const MAX_K = 100000

export function PoissonTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = isDiscreteMode(values.modo) ? values.modo : "eq"

  const lambda = useMemo(() => {
    const value = parseNumber(values.lambda)
    if (value == null) return { ok: false as const, error: "λ tiene que ser un número (por ejemplo 3 o 2,5)." }
    if (value <= 0) return { ok: false as const, error: "λ tiene que ser mayor que 0." }
    if (value > POISSON_MAX_LAMBDA) return { ok: false as const, error: `λ no puede ser mayor que ${POISSON_MAX_LAMBDA}.` }
    return { ok: true as const, value }
  }, [values.lambda])
  const query = useMemo(() => buildDiscreteQuery(mode, values.k, values.a, values.b, MAX_K), [mode, values.k, values.a, values.b])

  const lambdaValue = lambda.ok ? lambda.value : 1
  const pmf = useCallback((k: number) => poissonPmf(lambdaValue, k), [lambdaValue])
  const rangeProbability = useCallback((lo: number, hi: number) => poissonRange(lambdaValue, lo, hi), [lambdaValue])
  const substituted = useCallback(
    (k: number) => `\\frac{e^{-${texNumber(lambdaValue)}}\\cdot ${texNumber(lambdaValue)}^{${k}}}{${k}!}`,
    [lambdaValue],
  )

  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="Media (λ)" value={values.lambda} onChange={(v) => setValue("lambda", v)} error={lambda.ok ? null : lambda.error} hint="Sucesos de media en el intervalo." />
          <SelectField label="Calcular" value={mode} onChange={(v) => setValue("modo", v)} options={DISCRETE_MODES} />
          {mode === "between" ? (
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="a" value={values.a} onChange={(v) => setValue("a", v)} error={!query.ok && query.error.startsWith("a") ? query.error : null} />
              <NumberField label="b" value={values.b} onChange={(v) => setValue("b", v)} error={!query.ok && query.error.startsWith("b") ? query.error : null} />
            </div>
          ) : (
            <NumberField label="Valor de k" value={values.k} onChange={(v) => setValue("k", v)} error={query.ok ? null : query.error} />
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {lambda.ok && query.ok ? (
        <DiscreteResults
          query={query.value}
          probability={poissonQuery(lambdaValue, query.value)}
          max={Infinity}
          mean={lambdaValue}
          variance={lambdaValue}
          pmf={pmf}
          rangeProbability={rangeProbability}
          general="\frac{e^{-\lambda}\,\lambda^{k}}{k!}"
          substituted={substituted}
          chartLabel={`Gráfico de barras de la Poisson P(${lambdaValue})`}
        />
      ) : (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Corrige los campos marcados para ver el resultado.</p>
      )}
    </ToolLayout>
  )
}
