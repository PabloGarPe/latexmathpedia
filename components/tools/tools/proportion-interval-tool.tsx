"use client"

import { useMemo } from "react"
import { NumberField, SelectField } from "@/components/tools/fields"
import { ToolActions } from "@/components/tools/copy-link-button"
import { IntervalBar } from "@/components/tools/interval-bar"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, formatPercent, texNumber } from "@/lib/tools/format"
import { proportionInterval, type ProportionInterval } from "@/lib/tools/stats/inference"
import { parseConfidence, parseIntegerIn } from "@/lib/tools/stats/inputs"

const METHODS = [
  { value: "wald", label: "Aproximación normal (la de clase)" },
  { value: "wilson", label: "Wilson (mejor con n pequeño o p̂ extrema)" },
] as const
type Method = (typeof METHODS)[number]["value"]

const DEFAULTS = { x: "45", n: "100", nivel: "95", metodo: "wald" }
const MAX_N = 1_000_000_000

export function ProportionIntervalTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const method: Method = values.metodo === "wilson" ? "wilson" : "wald"

  const n = useMemo(() => parseIntegerIn(values.n, "n", 1, MAX_N), [values.n])
  const x = useMemo(() => parseIntegerIn(values.x, "El número de éxitos", 0, n.ok ? n.value : MAX_N), [values.x, n])
  const level = useMemo(() => parseConfidence(values.nivel), [values.nivel])

  const result = useMemo(
    () => (x.ok && n.ok && level.ok ? proportionInterval({ successes: x.value, n: n.value, confidence: level.value }) : null),
    [x, n, level],
  )

  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="Éxitos en la muestra (x)" value={values.x} onChange={(v) => setValue("x", v)} error={x.ok ? null : x.error} hint="Cuántos cumplen la característica." />
          <NumberField label="Tamaño de la muestra (n)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          <NumberField
            label="Nivel de confianza (%)"
            value={values.nivel}
            onChange={(v) => setValue("nivel", v)}
            error={level.ok ? null : level.error}
            hint="95, 99… o en tanto por uno: 0,95."
          />
          <SelectField label="Método" value={method} onChange={(v) => setValue("metodo", v)} options={METHODS} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {result && x.ok && n.ok && level.ok ? (
        <Result result={result} method={method} n={n.value} level={level.value} />
      ) : (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Corrige los campos marcados para ver el resultado.</p>
      )}
    </ToolLayout>
  )
}

function Result({ result, method, n, level }: { result: ProportionInterval; method: Method; n: number; level: number }) {
  const chosen = method === "wald" ? result.wald : result.wilson
  const other = method === "wald" ? result.wilson : result.wald
  const estimate = method === "wald" ? result.proportion : result.wilson.center
  const span = Math.max(chosen.upper - chosen.lower, 1e-9)
  // La recta se acerca al intervalo, con un margen alrededor, sin salir de [0, 1].
  const domain: [number, number] = [Math.max(0, chosen.lower - span), Math.min(1, chosen.upper + span)]
  return (
    <>
      <ResultCard
        label={`Intervalo de confianza al ${formatNumber(level * 100)} % para la proporción`}
        value={`(${formatNumber(chosen.lower)} ; ${formatNumber(chosen.upper)})`}
        detail={`Entre el ${formatPercent(chosen.lower, 4)} y el ${formatPercent(chosen.upper, 4)} · proporción muestral p̂ = ${formatNumber(result.proportion)}`}
      />
      {method === "wald" && !result.normalApproximationOk && (
        <p role="note" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          Con tan pocos éxitos o fracasos (n·p̂ o n·(1 − p̂) menor que 5) la aproximación normal no es fiable: prueba el método de Wilson.
        </p>
      )}
      {method === "wald" && result.wald.clipped && (
        <p role="note" className="rounded-xl border p-3 text-sm text-muted-foreground">
          El intervalo se salía de [0, 1] y se ha recortado a ese rango.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Proporción muestral (p̂)" value={formatNumber(result.proportion)} />
        <Stat label="Valor crítico z" value={formatNumber(result.z)} />
        <Stat label={method === "wald" ? "Margen de error" : "Margen de error (Wilson)"} value={formatNumber(chosen.margin)} />
      </div>
      <Stat
        label={method === "wald" ? "El mismo cálculo con Wilson" : "El mismo cálculo con la aproximación normal"}
        value={`(${formatNumber(other.lower)} ; ${formatNumber(other.upper)})`}
      />
      <IntervalBar
        domain={domain}
        lower={chosen.lower}
        upper={chosen.upper}
        estimate={estimate}
        label={`Intervalo de la proporción, de ${formatNumber(chosen.lower, 4)} a ${formatNumber(chosen.upper, 4)}`}
      />
      <Steps>
        {steps(result, method, n, level).map((line, index) => (
          <MathBlock key={index} tex={line} />
        ))}
      </Steps>
    </>
  )
}

function steps(result: ProportionInterval, method: Method, n: number, level: number): string[] {
  const alpha = 1 - level
  const head = `z_{1-\\alpha/2}=z_{${texNumber(1 - alpha / 2)}}=${texNumber(result.z)},\\qquad \\hat p=\\frac{x}{n}=${texNumber(result.proportion)}`
  if (method === "wald") {
    const { wald } = result
    return [
      head,
      `\\text{Error típico}=\\sqrt{\\frac{\\hat p(1-\\hat p)}{n}}=\\sqrt{\\frac{${texNumber(result.proportion)}\\cdot ${texNumber(1 - result.proportion)}}{${n}}}=${texNumber(wald.standardError)}`,
      `\\text{Margen de error}=z\\cdot\\text{error típico}=${texNumber(result.z)}\\cdot ${texNumber(wald.standardError)}=${texNumber(wald.margin)}`,
      `\\hat p\\pm\\text{margen}=\\left(${texNumber(wald.lower)};\\ ${texNumber(wald.upper)}\\right)`,
    ]
  }
  const { wilson } = result
  return [
    head,
    `\\text{Centro}=\\frac{\\hat p+\\frac{z^2}{2n}}{1+\\frac{z^2}{n}}=${texNumber(wilson.center)}`,
    `\\text{Margen}=\\frac{z}{1+\\frac{z^2}{n}}\\sqrt{\\frac{\\hat p(1-\\hat p)}{n}+\\frac{z^2}{4n^2}}=${texNumber(wilson.margin)}`,
    `\\text{Intervalo}=\\left(${texNumber(wilson.lower)};\\ ${texNumber(wilson.upper)}\\right)`,
  ]
}
