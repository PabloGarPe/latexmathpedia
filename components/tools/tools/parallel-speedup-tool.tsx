"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { amdahlLimit, amdahlSpeedup, coresFor, efficiency, gustafsonSpeedup, karpFlatt, speedupTable } from "@/lib/tools/programming/parallel-speedup"
import { parseIntegerIn, parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { p: "90", n: "8", obj: "5", medida: "" }

export function ParallelSpeedupTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const p = parseReal(values.p, "El porcentaje paralelizable")
  const n = parseIntegerIn(values.n, "El número de núcleos", 1, 100000)
  const obj = parseReal(values.obj, "La aceleración objetivo")
  const measured = values.medida.trim() === "" ? null : parseReal(values.medida, "La aceleración medida")
  const ok = p.ok && n.ok && obj.ok && (measured === null || measured.ok) && p.value >= 0 && p.value <= 100
  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="Parte paralelizable (%)" value={values.p} onChange={(v) => setValue("p", v)} error={p.ok ? (p.value < 0 || p.value > 100 ? "Entre 0 y 100." : null) : p.error} />
          <NumberField label="Núcleos o hilos n" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          <NumberField label="Aceleración que quieres alcanzar" value={values.obj} onChange={(v) => setValue("obj", v)} error={obj.ok ? null : obj.error} />
          <NumberField label="Aceleración medida con n núcleos (opcional)" value={values.medida} onChange={(v) => setValue("medida", v)} error={measured && !measured.ok ? measured.error : null} hint="Para estimar la fracción secuencial de Karp–Flatt." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ok && p.ok && n.ok && obj.ok ? <Results p={p.value / 100} n={n.value} target={obj.value} measured={measured && measured.ok ? measured.value : null} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ p, n, target, measured }: { p: number; n: number; target: number; measured: number | null }) {
  const s = amdahlSpeedup(p, n)
  const limit = amdahlLimit(p)
  const need = coresFor(p, target)
  const cores = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024]
  const rows = speedupTable(p, cores)
  const f = (x: number) => formatNumber(x, 5)
  return (
    <>
      <ResultCard label={`Ley de Amdahl con ${n} núcleo${n === 1 ? "" : "s"}`} value={`S = ${f(s)}`} detail={`S = 1 / ((1 − p) + p/n) con p = ${f(p)}. Eficiencia ${f(efficiency(s, n) * 100)} %. Aunque haya infinitos núcleos, nunca se pasa de ${Number.isFinite(limit) ? f(limit) : "∞ (todo paralelizable)"}.`} />
      <StatGrid>
        <Stat label="Amdahl (tamaño fijo)" value={f(s)} />
        <Stat label="Gustafson (tamaño escalado)" value={f(gustafsonSpeedup(1 - p, n))} />
        <Stat label="Límite de Amdahl" value={Number.isFinite(limit) ? f(limit) : "∞"} />
        <Stat label={`Núcleos para S = ${f(target)}`} value={need === null ? "Imposible" : f(Math.ceil(need - 1e-9))} />
        {measured !== null && n > 1 && <Stat label="Fracción secuencial (Karp–Flatt)" value={`${f(karpFlatt(measured, n) * 100)} %`} />}
      </StatGrid>
      <PlotChart label="Aceleración frente al número de núcleos" xLabel="núcleos" xLog series={[{ label: "Amdahl", ...SERIES_STYLES[0], points: rows.map((r) => ({ x: r.cores, y: r.amdahl })) }, { label: "Gustafson", ...SERIES_STYLES[1], points: rows.map((r) => ({ x: r.cores, y: r.gustafson })) }]} />
      <DataTable caption="Aceleración y eficiencia" columns={["Núcleos", "Amdahl", "Gustafson", "Eficiencia (Amdahl)"]} rows={rows.map((r) => ({ key: r.cores, cells: [String(r.cores), f(r.amdahl), f(r.gustafson), `${f(r.efficiency * 100)} %`], highlighted: r.cores === n }))} />
      <Callout>Amdahl fija el tamaño del problema: la parte secuencial limita la aceleración. Gustafson deja crecer el problema con los núcleos (α es la fracción secuencial de la ejecución paralela), así que la aceleración sigue creciendo casi linealmente. La fracción de Karp–Flatt mide el trabajo secuencial real a partir de una medición e incluye los costes de sincronización.</Callout>
    </>
  )
}
