"use client"

import { useMemo } from "react"
import { NumberField, SelectField } from "@/components/tools/fields"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { parseConfidence, parseIntegerIn, parsePositive, parseReal, type Parsed } from "@/lib/tools/stats/inputs"
import { meanSampleSize, proportionSampleSize, type SampleSize } from "@/lib/tools/stats/sample-size"

const MODES = [
  { value: "media", label: "Para estimar una media" },
  { value: "proporcion", label: "Para estimar una proporción" },
] as const

const DEFAULTS = { modo: "media", sigma: "15", p: "0,5", e: "2", nivel: "95", poblacion: "" }
const COMPARED_LEVELS = [90, 95, 99, 99.9]
const MAX_POPULATION = 1_000_000_000_000

export function SampleSizeTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const isMean = values.modo !== "proporcion"

  const sigma = useMemo(() => parsePositive(values.sigma, "σ"), [values.sigma])
  const p = useMemo<Parsed<number>>(() => {
    const value = parseReal(values.p, "p")
    return value.ok && !(value.value > 0 && value.value < 1) ? { ok: false, error: "p es una proporción: entre 0 y 1, sin incluirlos." } : value
  }, [values.p])
  const error = useMemo<Parsed<number>>(() => {
    const value = parsePositive(values.e, "El margen de error")
    if (!isMean && value.ok && value.value >= 1) return { ok: false, error: "En una proporción, el margen de error va entre 0 y 1 (0,03 es un 3 %)." }
    return value
  }, [values.e, isMean])
  const level = useMemo(() => parseConfidence(values.nivel), [values.nivel])
  const population = useMemo<Parsed<number | null>>(() => {
    if (values.poblacion.trim() === "") return { ok: true, value: null }
    return parseIntegerIn(values.poblacion, "La población", 2, MAX_POPULATION)
  }, [values.poblacion])

  const compute = (confidence: number, finite: number | null): SampleSize | null => {
    if (!error.ok) return null
    if (isMean) return sigma.ok ? meanSampleSize({ sigma: sigma.value, error: error.value, confidence, population: finite }) : null
    return p.ok ? proportionSampleSize({ p: p.value, error: error.value, confidence, population: finite }) : null
  }

  const result = level.ok && population.ok ? compute(level.value, population.value) : null
  const comparison = useMemo(
    () =>
      population.ok
        ? COMPARED_LEVELS.map((percent) => ({ percent, size: compute(percent / 100, population.value) }))
        : [],
    // `compute` depende de los mismos campos que se listan aquí.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isMean, sigma, p, error, population],
  )

  const final = result ? (result.adjusted ?? result.n) : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Quiero estimar" value={isMean ? "media" : "proporcion"} onChange={(v) => setValue("modo", v)} options={MODES} />
          {isMean ? (
            <NumberField label="Desviación típica (σ)" value={values.sigma} onChange={(v) => setValue("sigma", v)} error={sigma.ok ? null : sigma.error} hint="Conocida o estimada (estudio piloto, datos previos)." />
          ) : (
            <NumberField label="Proporción esperada (p)" value={values.p} onChange={(v) => setValue("p", v)} error={p.ok ? null : p.error} hint="Si no tienes idea, 0,5 (el peor caso)." />
          )}
          <NumberField
            label="Margen de error (E)"
            value={values.e}
            onChange={(v) => setValue("e", v)}
            error={error.ok ? null : error.error}
            hint={isMean ? "En las unidades de la media: el intervalo será x̄ ± E." : "En tanto por uno: 0,03 es un 3 %."}
          />
          <NumberField label="Nivel de confianza (%)" value={values.nivel} onChange={(v) => setValue("nivel", v)} error={level.ok ? null : level.error} hint="95, 99… o en tanto por uno: 0,95." />
          <NumberField
            label="Tamaño de la población (N), opcional"
            value={values.poblacion}
            onChange={(v) => setValue("poblacion", v)}
            error={population.ok ? null : population.error}
            hint="Déjalo vacío si es muy grande o desconocido."
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {result && final != null && level.ok && population.ok && error.ok ? (
        <>
          <ResultCard
            label={`Tamaño de muestra mínimo (confianza ${formatNumber(level.value * 100)} %)`}
            value={String(final)}
            detail={
              result.adjusted == null
                ? `Valor exacto: ${formatNumber(result.exact)}, redondeado hacia arriba`
                : `Con la corrección por población finita (N = ${population.value}); sin ella serían ${result.n}`
            }
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label={`Valor crítico z`} value={formatNumber(result.z)} />
            <Stat label="Valor exacto" value={formatNumber(result.exact)} />
            <Stat label="Con población finita" value={result.adjusted == null ? "—" : String(result.adjusted)} />
          </div>
          <DataTable
            caption="Tamaño mínimo para otros niveles de confianza (mismos datos)"
            columns={["Confianza", "n", ...(population.value == null ? [] : ["n con N finita"])]}
            rows={comparison.map(({ percent, size }) => ({
              key: percent,
              highlighted: Math.abs(percent - level.value * 100) < 1e-9,
              cells: [`${formatNumber(percent)} %`, size ? String(size.n) : "—", ...(population.value == null ? [] : [size?.adjusted == null ? "—" : String(size.adjusted)])],
            }))}
          />
          <Steps>
            {steps(result, isMean, isMean ? sigma : p, error.value, level.value, population.value).map((line, index) => (
              <MathBlock key={index} tex={line} />
            ))}
          </Steps>
        </>
      ) : (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Corrige los campos marcados para ver el resultado.</p>
      )}
    </ToolLayout>
  )
}

function steps(result: SampleSize, isMean: boolean, parameter: Parsed<number>, error: number, level: number, population: number | null): string[] {
  const alpha = 1 - level
  const value = parameter.ok ? parameter.value : NaN
  const lines = [
    `1-\\alpha=${texNumber(level)}\\ \\Rightarrow\\ z_{1-\\alpha/2}=z_{${texNumber(1 - alpha / 2)}}=${texNumber(result.z)}`,
    isMean
      ? `n=\\left(\\frac{z\\,\\sigma}{E}\\right)^2=\\left(\\frac{${texNumber(result.z)}\\cdot ${texNumber(value)}}{${texNumber(error)}}\\right)^2=${texNumber(result.exact)}`
      : `n=\\frac{z^2\\,p\\,(1-p)}{E^2}=\\frac{${texNumber(result.z)}^2\\cdot ${texNumber(value)}\\cdot ${texNumber(1 - value)}}{${texNumber(error)}^2}=${texNumber(result.exact)}`,
    `\\text{Redondeando hacia arriba: }n=${result.n}`,
  ]
  if (population != null && result.adjusted != null) {
    lines.push(`n'=\\frac{n}{1+\\frac{n-1}{N}}=\\frac{${texNumber(result.exact)}}{1+\\frac{${texNumber(result.exact - 1)}}{${population}}}\\ \\Rightarrow\\ n'=${result.adjusted}`)
  }
  return lines
}
