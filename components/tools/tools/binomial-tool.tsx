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
import {
  BINOMIAL_MAX_N,
  binomialMean,
  binomialPmf,
  binomialQuery,
  binomialRange,
  binomialVariance,
} from "@/lib/tools/stats/binomial"
import { buildDiscreteQuery, DISCRETE_MODES, isDiscreteMode, parseCount } from "@/lib/tools/stats/discrete-form"

const DEFAULTS = { n: "10", p: "0,25", modo: "eq", k: "2", a: "2", b: "5" }

export function BinomialTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = isDiscreteMode(values.modo) ? values.modo : "eq"

  const n = useMemo(() => parseCount(values.n, BINOMIAL_MAX_N, "n"), [values.n])
  const p = useMemo(() => {
    const value = parseNumber(values.p)
    if (value == null) return { ok: false as const, error: "p tiene que ser un número (por ejemplo 0,25 o 1/4)." }
    if (value < 0 || value > 1) return { ok: false as const, error: "p es una probabilidad: entre 0 y 1." }
    return { ok: true as const, value }
  }, [values.p])
  const query = useMemo(() => buildDiscreteQuery(mode, values.k, values.a, values.b, n.ok ? n.value : BINOMIAL_MAX_N), [mode, values.k, values.a, values.b, n])

  const nValue = n.ok ? n.value : 0
  const pValue = p.ok ? p.value : 0
  const pmf = useCallback((k: number) => binomialPmf(nValue, pValue, k), [nValue, pValue])
  const rangeProbability = useCallback((lo: number, hi: number) => binomialRange(nValue, pValue, lo, hi), [nValue, pValue])

  const ready = n.ok && p.ok && query.ok
  const q = pValue === 1 ? "0" : texNumber(1 - pValue)
  const general = "\\binom{n}{k}\\,p^{k}\\,(1-p)^{n-k}"
  const substituted = useCallback(
    (k: number) => `\\binom{${nValue}}{${k}}\\cdot ${texNumber(pValue)}^{${k}}\\cdot ${q}^{${nValue - k}}`,
    [nValue, pValue, q],
  )

  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="Número de pruebas (n)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} hint={`Entero, hasta ${BINOMIAL_MAX_N}.`} />
          <NumberField label="Probabilidad de éxito (p)" value={values.p} onChange={(v) => setValue("p", v)} error={p.ok ? null : p.error} hint="Decimal o fracción: 0,25 o 1/4." />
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
          probability={binomialQuery(nValue, pValue, query.value)}
          max={nValue}
          mean={binomialMean(nValue, pValue)}
          variance={binomialVariance(nValue, pValue)}
          pmf={pmf}
          rangeProbability={rangeProbability}
          general={general}
          substituted={substituted}
          chartLabel={`Gráfico de barras de la binomial B(${nValue}; ${pValue})`}
        />
      ) : (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Corrige los campos marcados para ver el resultado.</p>
      )}
    </ToolLayout>
  )
}
