"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { chebyshevBound, chebyshevSampleSize, cltContinuity, cltMean, cltSampleSize, cltSum, exactDeviation, markovBound, type Family } from "@/lib/tools/stats/limit-theorems"
import { parseConfidence, parseIntegerIn, parsePositive, parseReal } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "cotas", label: "Cotas de Markov y Tchebychev" },
  { value: "suma", label: "TCL: suma de n variables" },
  { value: "media", label: "TCL: media de n variables" },
  { value: "n", label: "Tamaño n necesario (TCL y Tchebychev)" },
] as const

const FAMILIES = [
  { value: "normal", label: "Normal" },
  { value: "exponencial", label: "Exponencial" },
  { value: "uniforme", label: "Uniforme" },
] as const

const DEFAULTS = { modo: "cotas", mu: "3,5", sigma: "1,7078", x: "370", n: "100", eps: "3", familia: "normal", a: "10", conf: "0,95", eps2: "0,1", delta: "0,05" }
const f = formatNumber

export function LimitTheoremsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = (MODES.some((m) => m.value === values.modo) ? values.modo : "cotas") as (typeof MODES)[number]["value"]
  const family = (FAMILIES.some((x) => x.value === values.familia) ? values.familia : "normal") as Family
  const mu = parseReal(values.mu, "La media μ")
  const sigma = parsePositive(values.sigma, "La desviación σ")
  const x = parseReal(values.x, "El valor x")
  const n = parseIntegerIn(values.n, "El número de variables n", 1, 1_000_000)
  const eps = parsePositive(values.eps, "ε")
  const a = parsePositive(values.a, "El valor a")
  const eps2 = parsePositive(values.eps2, "El error ε")
  const conf = parseConfidence(values.conf)
  const first = [mu, sigma].find((r) => !r.ok)

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué calcular" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode !== "n" && <NumberField label="Media μ" value={values.mu} onChange={(v) => setValue("mu", v)} error={mu.ok ? null : mu.error} />}
          <NumberField label="Desviación típica σ" value={values.sigma} onChange={(v) => setValue("sigma", v)} error={sigma.ok ? null : sigma.error} />
          {mode === "cotas" && (
            <>
              <NumberField label="Desviación ε (Tchebychev)" value={values.eps} onChange={(v) => setValue("eps", v)} error={eps.ok ? null : eps.error} hint="P(|X − μ| ≥ ε)" />
              <NumberField label="Valor a (Markov, X ≥ 0)" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? null : a.error} hint="P(X ≥ a)" />
              <SelectField label="Familia para comparar con la probabilidad exacta" value={family} onChange={(v) => setValue("familia", v)} options={FAMILIES} />
            </>
          )}
          {(mode === "suma" || mode === "media") && (
            <>
              <NumberField label="Número de variables n" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
              <NumberField label={mode === "suma" ? "Valor x de la suma" : "Valor x de la media"} value={values.x} onChange={(v) => setValue("x", v)} error={x.ok ? null : x.error} />
            </>
          )}
          {mode === "n" && (
            <>
              <NumberField label="Error máximo ε" value={values.eps2} onChange={(v) => setValue("eps2", v)} error={eps2.ok ? null : eps2.error} hint="|X̄ − μ| < ε" />
              <NumberField label="Confianza 1 − α" value={values.conf} onChange={(v) => setValue("conf", v)} error={conf.ok ? null : conf.error} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode !== "n" && first && !first.ok ? (
        <InvalidNotice>{first.error}</InvalidNotice>
      ) : mode === "cotas" ? (
        mu.ok && sigma.ok && eps.ok && a.ok ? <Bounds mu={mu.value} sigma={sigma.value} eps={eps.value} a={a.value} family={family} /> : <InvalidNotice>{!eps.ok ? eps.error : !a.ok ? a.error : ""}</InvalidNotice>
      ) : mode === "n" ? (
        sigma.ok && eps2.ok && conf.ok ? <SampleSize sigma={sigma.value} eps={eps2.value} alpha={1 - conf.value} /> : <InvalidNotice>{!sigma.ok ? sigma.error : !eps2.ok ? eps2.error : !conf.ok ? conf.error : ""}</InvalidNotice>
      ) : mu.ok && sigma.ok && n.ok && x.ok ? (
        <Clt mode={mode} n={n.value} mu={mu.value} sigma={sigma.value} x={x.value} />
      ) : (
        <InvalidNotice>{!n.ok ? n.error : !x.ok ? x.error : ""}</InvalidNotice>
      )}
    </ToolLayout>
  )
}

function Bounds({ mu, sigma, eps, a, family }: { mu: number; sigma: number; eps: number; a: number; family: Family }) {
  const cheb = chebyshevBound(sigma * sigma, eps)
  const exact = exactDeviation(family, mu, sigma, eps)
  return (
    <>
      <ResultCard label="Tchebychev: P(|X − μ| ≥ ε) ≤ σ²/ε²" statement={<span className="font-mono text-sm">{`σ² = ${f(sigma * sigma)}, ε = ${f(eps)} (k = ${f(eps / sigma)} desviaciones)`}</span>} value={`≤ ${f(cheb)}`} detail={cheb >= 1 ? "La cota vale 1: no dice nada (ε ≤ σ)." : `La probabilidad exacta de una ${family} con esa media y desviación es ${f(exact)}: la cota es ${f(cheb / Math.max(exact, 1e-300))} veces mayor.`} />
      <StatGrid>
        <Stat label="Cota de Tchebychev" value={f(cheb)} />
        <Stat label={`Exacta (${family})`} value={f(exact)} />
        <Stat label="Cota de Markov P(X ≥ a)" value={mu < 0 ? "—" : f(markovBound(mu, a))} />
      </StatGrid>
      {mu < 0 && <Callout tone="warning">La desigualdad de Markov exige X ≥ 0, y con media negativa no es aplicable.</Callout>}
      <Callout>Las cotas valen para cualquier distribución con esa media y varianza, por eso suelen ser muy holgadas.</Callout>
    </>
  )
}

function Clt({ mode, n, mu, sigma, x }: { mode: "suma" | "media"; n: number; mu: number; sigma: number; x: number }) {
  const r = mode === "suma" ? cltSum(n, mu, sigma, x) : cltMean(n, mu, sigma, x)
  const label = mode === "suma" ? "S" : "X̄"
  return (
    <>
      <ResultCard label={`P(${label}ₙ ≤ x) ≈ Φ(z)`} statement={<span className="font-mono text-sm">{`${label}ₙ ≈ N(${f(r.mean)}, ${f(r.sd)}²),  z = ${f(r.standardized)}`}</span>} value={f(r.lower)} detail={`P(${label}ₙ ≥ x) ≈ ${f(r.upper)}.`} />
      <StatGrid>
        <Stat label="Media aproximada" value={f(r.mean)} />
        <Stat label="Desviación aproximada" value={f(r.sd)} />
        <Stat label="z = (x − media)/desv." value={f(r.standardized)} />
      </StatGrid>
      {mode === "suma" && Number.isInteger(x) && <Callout>Con valores enteros, la corrección por continuidad da P(Sₙ ≤ {x}) ≈ {f(cltContinuity(n, mu, sigma, x))}.</Callout>}
      {n < 30 && <Callout tone="warning">Con n tan pequeño la aproximación normal puede ser mala, salvo que las variables ya sean casi normales.</Callout>}
    </>
  )
}

function SampleSize({ sigma, eps, alpha }: { sigma: number; eps: number; alpha: number }) {
  const clt = cltSampleSize(sigma, eps, alpha)
  const cheb = chebyshevSampleSize(sigma * sigma, eps, alpha)
  return (
    <>
      <ResultCard label="n para que P(|X̄ − μ| < ε) ≥ 1 − α" value={`n ≥ ${clt}`} detail={`Por el TCL (aproximado). Con solo la desigualdad de Tchebychev (garantizado para cualquier distribución) hace falta n ≥ ${cheb}.`} />
      <DataTable caption="Comparación" columns={["Criterio", "n necesario"]} rows={[{ key: "tcl", cells: ["TCL: n ≥ (z·σ/ε)²", String(clt)] }, { key: "cheb", cells: ["Tchebychev: n ≥ σ²/(αε²)", String(cheb)] }]} />
    </>
  )
}
