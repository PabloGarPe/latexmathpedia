"use client"

import { useCallback } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DiscreteResults } from "@/components/tools/discrete-results"
import { NumberField, SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { buildDiscreteQuery, DISCRETE_MODES, isDiscreteMode, queryRange } from "@/lib/tools/stats/discrete-form"
import {
  HYPERGEOMETRIC_MAX_N,
  hypergeometricMean,
  hypergeometricPmf,
  hypergeometricRange,
  hypergeometricSupport,
  hypergeometricVariance,
} from "@/lib/tools/stats/discrete-more"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const DEFAULTS = { pob: "50", exitos: "5", n: "10", modo: "eq", k: "1", a: "1", b: "3" }

export function HypergeometricTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = isDiscreteMode(values.modo) ? values.modo : "eq"

  const population = parseIntegerIn(values.pob, "N", 1, HYPERGEOMETRIC_MAX_N)
  const N = population.ok ? population.value : HYPERGEOMETRIC_MAX_N
  const successes = parseIntegerIn(values.exitos, "K", 0, N)
  const sample = parseIntegerIn(values.n, "n", 0, N)
  const query = buildDiscreteQuery(mode, values.k, values.a, values.b, HYPERGEOMETRIC_MAX_N)

  const K = successes.ok ? successes.value : 0
  const n = sample.ok ? sample.value : 0
  const [min, max] = hypergeometricSupport(N, K, n)
  const pmf = useCallback((k: number) => hypergeometricPmf(N, K, n, k), [N, K, n])
  const range = useCallback((lo: number, hi: number) => hypergeometricRange(N, K, n, lo, hi), [N, K, n])
  const substituted = useCallback((k: number) => `\\frac{\\binom{${K}}{${k}}\\binom{${N - K}}{${n - k}}}{\\binom{${N}}{${n}}}`, [N, K, n])

  const ready = population.ok && successes.ok && sample.ok && query.ok
  const [lo, hi] = query.ok ? queryRange(query.value, max) : [0, 0]

  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="Tamaño de la población (N)" value={values.pob} onChange={(v) => setValue("pob", v)} error={population.ok ? null : population.error} />
          <NumberField label="Éxitos en la población (K)" value={values.exitos} onChange={(v) => setValue("exitos", v)} error={successes.ok ? null : successes.error} />
          <NumberField label="Tamaño de la muestra (n)" value={values.n} onChange={(v) => setValue("n", v)} error={sample.ok ? null : sample.error} hint="Sin reemplazamiento." />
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
      {ready ? (
        <DiscreteResults
          query={query.value}
          probability={hi < Math.max(lo, min) ? 0 : range(lo, hi)}
          min={min}
          max={max}
          mean={hypergeometricMean(N, K, n)}
          variance={hypergeometricVariance(N, K, n)}
          pmf={pmf}
          rangeProbability={range}
          general="\frac{\binom{K}{k}\binom{N-K}{n-k}}{\binom{N}{n}}"
          substituted={substituted}
          chartLabel={`Gráfico de barras de la hipergeométrica con N = ${N}, K = ${K} y n = ${n}`}
        />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}
