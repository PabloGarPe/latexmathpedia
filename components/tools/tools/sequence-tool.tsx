"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { behaviour, cauchyN, epsilonN, extremes, HORIZON, limsupLiminf, monotony, parseSequence } from "@/lib/tools/analysis/sequences"
import { formatNumber } from "@/lib/tools/format"
import { parseIntegerIn, parsePositive, parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { an: "(2n+1)/(n+3)", eps: "0,01", limite: "", n: "10" }

export function SequenceTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const seq = useMemo(() => parseSequence(values.an), [values.an])
  const eps = parsePositive(values.eps, "ε")
  const custom = values.limite.trim() !== ""
  const limit = custom ? parseReal(values.limite, "El límite L") : null
  const shown = parseIntegerIn(values.n, "El número de términos", 1, 40)
  const error = !seq.ok ? seq.error : null
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Término general aₙ" value={values.an} onChange={(v) => setValue("an", v)} error={error} hint="Con n, + − * / ^, sin, cos, exp, ln, sqrt, abs, pi y e. Por ejemplo (-1)^n/n o (1+1/n)^n." />
          <NumberField label="ε" value={values.eps} onChange={(v) => setValue("eps", v)} error={eps.ok ? null : eps.error} />
          <TextField label="Límite L (opcional)" value={values.limite} onChange={(v) => setValue("limite", v)} error={limit && !limit.ok ? limit.error : null} hint="Vacío: se usa el límite estimado." />
          <NumberField label="Términos que se muestran" value={values.n} onChange={(v) => setValue("n", v)} error={shown.ok ? null : shown.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {seq.ok && eps.ok && (!limit || limit.ok) ? <Results a={seq.value} eps={eps.value} given={limit && limit.ok ? limit.value : null} shown={shown.ok ? shown.value : 10} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ a, eps, given, shown }: { a: (n: number) => number; eps: number; given: number | null; shown: number }) {
  const b = useMemo(() => behaviour(a), [a])
  const mono = useMemo(() => monotony(a), [a])
  const ext = useMemo(() => extremes(a), [a])
  const lim = useMemo(() => limsupLiminf(a), [a])
  const L = given ?? (b.kind === "convergente" ? b.limit : null)
  const nEps = useMemo(() => (L === null ? null : epsilonN(a, L, eps)), [a, L, eps])
  const cauchy = useMemo(() => cauchyN(a, eps), [a, eps])
  const bounded = Number.isFinite(ext.min) && Number.isFinite(ext.max) && b.kind !== "diverge a +∞" && b.kind !== "diverge a −∞"
  const text = b.kind === "convergente" ? `Parece convergente, con límite ${formatNumber(b.limit, 8)}.` : b.kind === "oscila" ? "No parece converger: oscila." : `Parece ${b.kind}.`
  return (
    <>
      <ResultCard label="Carácter de la sucesión" value={b.kind === "convergente" ? "Convergente" : b.kind === "oscila" ? "Oscilante" : "Divergente"} detail={`${text} Se miran los términos hasta n = ${HORIZON.toLocaleString("es-ES")} y los de n ≈ 10³…10⁶.`} />
      <StatGrid>
        <Stat label="Monotonía" value={mono.kind} />
        <Stat label="Mínimo (n ≤ 20 000)" value={`${formatNumber(ext.min, 6)} (n = ${ext.argMin})`} />
        <Stat label="Máximo (n ≤ 20 000)" value={`${formatNumber(ext.max, 6)} (n = ${ext.argMax})`} />
        <Stat label="lím sup · lím inf (cola)" value={`${formatNumber(lim.limsup, 5)} · ${formatNumber(lim.liminf, 5)}`} />
      </StatGrid>
      {L !== null && nEps && (
        <ResultCard
          label={`Definición ε–N con L = ${formatNumber(L, 8)} y ε = ${formatNumber(eps, 6)}`}
          value={nEps.n === null ? "No se cumple" : `N = ${nEps.n}`}
          detail={nEps.n === null ? `Hasta n = ${HORIZON.toLocaleString("es-ES")} siguen saliendo términos con |aₙ − L| ≥ ε: L no parece el límite.` : nEps.lastFailure === null ? "Todos los términos cumplen |aₙ − L| < ε." : `Para todo n ≥ ${nEps.n} se cumple |aₙ − L| < ε; el último término que falla es a${nEps.lastFailure}.`}
        />
      )}
      <Callout>{cauchy === null ? "No se encuentra N con |aₙ − aₘ| < ε para todo n, m ≥ N: no parece de Cauchy." : `Condición de Cauchy: para n, m ≥ ${cauchy} se cumple |aₙ − aₘ| < ε. En ℝ, ser de Cauchy equivale a ser convergente.`}</Callout>
      {bounded && <p className="text-sm text-muted-foreground">Está acotada: {formatNumber(ext.min, 5)} ≤ aₙ ≤ {formatNumber(ext.max, 5)} en los términos calculados.</p>}
      <DataTable
        caption="Primeros términos"
        columns={["n", "aₙ", "|aₙ − L|"]}
        rows={Array.from({ length: shown }, (_, i) => i + 1).map((n) => ({ key: n, cells: [String(n), formatNumber(a(n), 8), L === null ? "—" : formatNumber(Math.abs(a(n) - L), 4)], highlighted: nEps?.n === n }))}
      />
    </>
  )
}
