"use client"

import { useCallback } from "react"
import { DiscreteResults } from "@/components/tools/discrete-results"
import { NumberField, SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { texNumber } from "@/lib/tools/format"
import { buildDiscreteQuery, DISCRETE_MODES, isDiscreteMode, queryRange } from "@/lib/tools/stats/discrete-form"
import {
  DISCRETE_MAX_R,
  negativeBinomialMean,
  negativeBinomialPmf,
  negativeBinomialRange,
  negativeBinomialSupport,
  negativeBinomialVariance,
  type Counting,
} from "@/lib/tools/stats/discrete-more"
import { parseIntegerIn, parseReal } from "@/lib/tools/stats/inputs"

// Campos y resultados comunes de la geométrica (r = 1) y la binomial negativa.

type Values = { p: string; cuenta: string; modo: string; k: string; a: string; b: string }

const MAX_K = 100000

const COUNTING = [
  { value: "ensayos", label: "Ensayos hasta el éxito (incluido)" },
  { value: "fracasos", label: "Fracasos antes del éxito" },
] as const

export const parseSuccesses = (text: string) => parseIntegerIn(text, "r", 1, DISCRETE_MAX_R)

function parse(values: Values) {
  const counting: Counting = values.cuenta === "fracasos" ? "fracasos" : "ensayos"
  const mode = isDiscreteMode(values.modo) ? values.modo : "eq"
  const real = parseReal(values.p, "p")
  const p = real.ok && !(real.value > 0 && real.value <= 1) ? { ok: false as const, error: "p es una probabilidad mayor que 0 y como mucho 1." } : real
  return { counting, mode, p, query: buildDiscreteQuery(mode, values.k, values.a, values.b, MAX_K) }
}

export function NegativeBinomialFields({ values, onChange }: { values: Values; onChange: (key: keyof Values, value: string) => void }) {
  const { counting, mode, p, query } = parse(values)
  return (
    <>
      <NumberField label="Probabilidad de éxito (p)" value={values.p} onChange={(v) => onChange("p", v)} error={p.ok ? null : p.error} hint="Decimal o fracción: 0,2 o 1/5." />
      <SelectField label="La variable X cuenta" value={counting} onChange={(v) => onChange("cuenta", v)} options={COUNTING} />
      <SelectField label="Calcular" value={mode} onChange={(v) => onChange("modo", v)} options={DISCRETE_MODES} />
      {mode === "between" ? (
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="a" value={values.a} onChange={(v) => onChange("a", v)} error={!query.ok && query.error.startsWith("a") ? query.error : null} />
          <NumberField label="b" value={values.b} onChange={(v) => onChange("b", v)} error={!query.ok && query.error.startsWith("b") ? query.error : null} />
        </div>
      ) : (
        <NumberField label="Valor de k" value={values.k} onChange={(v) => onChange("k", v)} error={query.ok ? null : query.error} />
      )}
    </>
  )
}

export function NegativeBinomialBody({ values }: { values: Values & { r: string } }) {
  const { counting, p, query } = parse(values)
  const successes = parseSuccesses(values.r)
  const r = successes.ok ? successes.value : 1
  const pValue = p.ok ? p.value : 1
  const min = negativeBinomialSupport(r, counting)

  const pmf = useCallback((k: number) => negativeBinomialPmf(r, pValue, k, counting), [r, pValue, counting])
  const range = useCallback((lo: number, hi: number) => negativeBinomialRange(r, pValue, lo, hi, counting), [r, pValue, counting])
  const q = texNumber(1 - pValue)
  const substituted = useCallback(
    (k: number) => {
      const failures = k - min
      if (failures < 0) return "0"
      const power = `${texNumber(pValue)}^{${r}}\\cdot ${q}^{${failures}}`
      return r === 1 ? `${texNumber(pValue)}\\cdot ${q}^{${failures}}` : `\\binom{${failures + r - 1}}{${r - 1}}\\cdot ${power}`
    },
    [min, pValue, r, q],
  )
  const general =
    counting === "ensayos"
      ? r === 1
        ? "p\\,(1-p)^{k-1}"
        : "\\binom{k-1}{r-1}\\,p^{r}\\,(1-p)^{k-r}"
      : r === 1
        ? "p\\,(1-p)^{k}"
        : "\\binom{k+r-1}{r-1}\\,p^{r}\\,(1-p)^{k}"

  if (!successes.ok || !p.ok || !query.ok) return <InvalidNotice />

  const [lo, hi] = queryRange(query.value, Infinity)
  return (
    <DiscreteResults
      query={query.value}
      probability={hi < Math.max(lo, min) ? 0 : range(Math.max(lo, min), hi)}
      min={min}
      max={Infinity}
      mean={negativeBinomialMean(r, pValue, counting)}
      variance={negativeBinomialVariance(r, pValue)}
      pmf={pmf}
      rangeProbability={range}
      general={general}
      substituted={substituted}
      chartLabel={`Gráfico de barras de la ${r === 1 ? "geométrica" : `binomial negativa con r = ${r}`} con p = ${pValue}`}
    />
  )
}
