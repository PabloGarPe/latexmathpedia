"use client"

import { useMemo } from "react"
import { NumberField, SelectField } from "@/components/tools/fields"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DistributionChart } from "@/components/tools/distribution-chart"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, formatPercent, texNumber } from "@/lib/tools/format"
import { parseNumber } from "@/lib/tools/parse-number"
import { normalPdf, normalQuantile, normalQuery, standardNormalQuantile, zScore } from "@/lib/tools/stats/normal"
import { standardNormalCdf } from "@/lib/tools/stats/special"

const MODES = [
  { value: "le", label: "P(X ≤ x)" },
  { value: "ge", label: "P(X ≥ x)" },
  { value: "between", label: "P(a ≤ X ≤ b)" },
  { value: "quantile", label: "Valor x para una probabilidad: P(X ≤ x) = p" },
] as const
type Mode = (typeof MODES)[number]["value"]
const isMode = (value: string): value is Mode => MODES.some((mode) => mode.value === value)

const DEFAULTS = { mu: "0", sigma: "1", modo: "le", x: "1,96", a: "-1", b: "1", p: "0,975" }
const CURVE_POINTS = 160

type Num = { ok: true; value: number } | { ok: false; error: string }
function number(text: string, name: string): Num {
  const value = parseNumber(text)
  return value == null ? { ok: false, error: `${name} tiene que ser un número.` } : { ok: true, value }
}

export function NormalTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = isMode(values.modo) ? values.modo : "le"

  const mu = number(values.mu, "μ")
  const sigmaRaw = number(values.sigma, "σ")
  const sigma: Num = sigmaRaw.ok && sigmaRaw.value <= 0 ? { ok: false, error: "σ tiene que ser mayor que 0." } : sigmaRaw
  const x = number(values.x, "x")
  const a = number(values.a, "a")
  const b = number(values.b, "b")
  const pRaw = number(values.p, "p")
  const p: Num = pRaw.ok && !(pRaw.value > 0 && pRaw.value < 1) ? { ok: false, error: "p es una probabilidad: entre 0 y 1 (sin incluirlos)." } : pRaw
  const order = mode === "between" && a.ok && b.ok && a.value > b.value ? "a no puede ser mayor que b." : null

  const inputsOk =
    mu.ok && sigma.ok && (mode === "quantile" ? p.ok : mode === "between" ? a.ok && b.ok && !order : x.ok)

  const result = useMemo(() => {
    if (!(mu.ok && sigma.ok)) return null
    const m = mu.value
    const s = sigma.value
    if (mode === "quantile") {
      if (!p.ok) return null
      const z = standardNormalQuantile(p.value)
      const at = normalQuantile(m, s, p.value)
      return { probability: p.value, shade: [-Infinity, at] as [number, number], marker: at, at, z, lines: quantileLines(m, s, p.value, z, at) }
    }
    if (mode === "between") {
      if (!(a.ok && b.ok) || a.value > b.value) return null
      const probability = normalQuery(m, s, { type: "between", a: a.value, b: b.value })
      return { probability, shade: [a.value, b.value] as [number, number], marker: undefined, lines: betweenLines(m, s, a.value, b.value, probability) }
    }
    if (!x.ok) return null
    const probability = normalQuery(m, s, { type: mode, x: x.value })
    return {
      probability,
      shade: (mode === "le" ? [-Infinity, x.value] : [x.value, Infinity]) as [number, number],
      marker: x.value,
      lines: tailLines(m, s, x.value, mode, probability),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, mu.ok && mu.value, sigma.ok && sigma.value, x.ok && x.value, a.ok && a.value, b.ok && b.value, p.ok && p.value])

  const curve = useMemo(() => {
    if (!(mu.ok && sigma.ok)) return []
    const points = []
    for (let i = 0; i <= CURVE_POINTS; i++) {
      const xi = mu.value + sigma.value * (-4 + (8 * i) / CURVE_POINTS)
      points.push({ x: xi, y: normalPdf(mu.value, sigma.value, xi) })
    }
    return points
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mu.ok && mu.value, sigma.ok && sigma.value])

  return (
    <ToolLayout
      inputs={
        <>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Media (μ)" value={values.mu} onChange={(v) => setValue("mu", v)} error={mu.ok ? null : mu.error} />
            <NumberField label="Desv. típica (σ)" value={values.sigma} onChange={(v) => setValue("sigma", v)} error={sigma.ok ? null : sigma.error} />
          </div>
          <SelectField label="Calcular" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "between" ? (
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="a" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? order : a.error} />
              <NumberField label="b" value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? null : b.error} />
            </div>
          ) : mode === "quantile" ? (
            <NumberField label="Probabilidad (p)" value={values.p} onChange={(v) => setValue("p", v)} error={p.ok ? null : p.error} hint="Entre 0 y 1: 0,95 o 95/100." />
          ) : (
            <NumberField label="Valor de x" value={values.x} onChange={(v) => setValue("x", v)} error={x.ok ? null : x.error} />
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {inputsOk && result ? (
        <>
          <ResultCard
            label={
              mode === "quantile" ? (
                <MathBlock tex={`x \\text{ tal que } P(X\\le x)=${texNumber(result.probability)}`} display={false} />
              ) : (
                <MathBlock tex={headline(mode, x, a, b)} display={false} />
              )
            }
            value={mode === "quantile" ? formatNumber(result.at!) : formatNumber(result.probability)}
            detail={
              mode === "quantile"
                ? `z = ${formatNumber(result.z!)} · deja un ${formatPercent(result.probability)} a su izquierda`
                : `Equivale a un ${formatPercent(result.probability)}`
            }
          />
          <div className="grid gap-3 sm:grid-cols-3">
            {mode === "between" && a.ok && b.ok ? (
              <>
                <Stat label="z de a" value={formatNumber(zScore(mu.value, sigma.value, a.value))} />
                <Stat label="z de b" value={formatNumber(zScore(mu.value, sigma.value, b.value))} />
              </>
            ) : (
              <Stat label="Valor z" value={formatNumber(mode === "quantile" ? result.z! : zScore(mu.value, sigma.value, x.ok ? x.value : 0))} />
            )}
            <Stat label="Media" value={formatNumber(mu.value)} />
            {mode === "between" && <Stat label="Desviación típica" value={formatNumber(sigma.value)} />}
          </div>
          <DistributionChart
            data={{ kind: "continuous", curve, shade: result.shade, marker: result.marker }}
            label={`Campana de la normal N(${mu.value}; ${sigma.value}) con la zona calculada resaltada`}
          />
          <Steps>
            {result.lines.map((line, index) => (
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

function headline(mode: Mode, x: Num, a: Num, b: Num) {
  if (mode === "between" && a.ok && b.ok) return `P(${texNumber(a.value)}\\le X\\le ${texNumber(b.value)})`
  if (x.ok) return mode === "ge" ? `P(X\\ge ${texNumber(x.value)})` : `P(X\\le ${texNumber(x.value)})`
  return ""
}

const phi = (z: number) => texNumber(standardNormalCdf(z))

function tailLines(mu: number, sigma: number, x: number, mode: "le" | "ge", probability: number): string[] {
  const z = zScore(mu, sigma, x)
  const lines = [`z=\\frac{x-\\mu}{\\sigma}=\\frac{${texNumber(x)}-${texNumber(mu)}}{${texNumber(sigma)}}=${texNumber(z)}`]
  if (mode === "le") lines.push(`P(X\\le ${texNumber(x)})=P(Z\\le ${texNumber(z)})=\\Phi(${texNumber(z)})=${texNumber(probability)}`)
  else lines.push(`P(X\\ge ${texNumber(x)})=P(Z\\ge ${texNumber(z)})=1-\\Phi(${texNumber(z)})=1-${phi(z)}=${texNumber(probability)}`)
  return lines
}

function betweenLines(mu: number, sigma: number, a: number, b: number, probability: number): string[] {
  const za = zScore(mu, sigma, a)
  const zb = zScore(mu, sigma, b)
  return [
    `z_a=\\frac{${texNumber(a)}-${texNumber(mu)}}{${texNumber(sigma)}}=${texNumber(za)},\\qquad z_b=\\frac{${texNumber(b)}-${texNumber(mu)}}{${texNumber(sigma)}}=${texNumber(zb)}`,
    `P(${texNumber(a)}\\le X\\le ${texNumber(b)})=\\Phi(${texNumber(zb)})-\\Phi(${texNumber(za)})=${phi(zb)}-${phi(za)}=${texNumber(probability)}`,
  ]
}

function quantileLines(mu: number, sigma: number, p: number, z: number, x: number): string[] {
  return [
    `z=\\Phi^{-1}(${texNumber(p)})=${texNumber(z)}`,
    `x=\\mu+\\sigma z=${texNumber(mu)}+${texNumber(sigma)}\\cdot ${texNumber(z)}=${texNumber(x)}`,
  ]
}
