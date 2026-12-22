"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { analyse, MAX_MODULES, parseModules } from "@/lib/tools/programming/design-metrics"

const DEFAULTS = { mods: "ui [1/12] -> app, util\napp [3/10] -> dominio, util\ndominio [6/8] -> util\ninfra [0/9] -> dominio, util\nutil [0/6] ->" }

const f = (x: number | null) => (x === null ? "—" : String(x).replace(".", ","))

export function DesignMetricsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const modules = useMemo(() => parseModules(values.mods), [values.mods])
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Módulos y dependencias" value={values.mods} onChange={(v) => setValue("mods", v)} rows={8} error={modules.ok ? null : modules.error} hint={`Una línea por módulo: «nombre [abstractas/total] -> dependencias». Hasta ${MAX_MODULES}. Sin corchetes no se calcula la abstracción.`} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {modules.ok ? <Results modules={modules.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ modules }: { modules: ReturnType<typeof parseModules> extends infer R ? (R extends { ok: true; value: infer V } ? V : never) : never }) {
  const r = useMemo(() => analyse(modules), [modules])
  const worst = [...r.metrics].filter((m) => m.distance !== null).sort((a, b) => b.distance! - a.distance!)[0]
  const points = r.metrics.filter((m) => m.abstractness !== null).map((m) => ({ x: m.instability, y: m.abstractness! }))
  return (
    <>
      <ResultCard label="Salud del diseño" value={r.cycles.length ? `${r.cycles.length} ciclo${r.cycles.length === 1 ? "" : "s"} de dependencias` : "Sin ciclos de dependencias"} detail={worst ? `El módulo más lejos de la secuencia principal es ${worst.name} (D = ${f(worst.distance)}: ${worst.zone}).` : "Indica las clases abstractas y totales de cada módulo para calcular la distancia."} />
      <StatGrid>
        <Stat label="Módulos" value={r.metrics.length} />
        <Stat label="Ciclos (ADP)" value={r.cycles.length} />
        <Stat label="Dependencias hacia lo menos estable (SDP)" value={r.sdpViolations.length} />
      </StatGrid>
      <DataTable caption="Métricas de cada módulo" columns={["Módulo", "Ca (entrantes)", "Ce (salientes)", "Inestabilidad I", "Abstracción A", "Distancia D", "Zona"]} rows={r.metrics.map((m) => ({ key: m.name, cells: [m.name, String(m.ca), String(m.ce), f(m.instability), f(m.abstractness), f(m.distance), m.zone], highlighted: m.distance !== null && m.distance > 0.5 }))} />
      {points.length > 0 && <PlotChart label="Abstracción frente a inestabilidad (la secuencia principal es A + I = 1)" xLabel="I" window={{ x: [0, 1], y: [0, 1] }} series={[{ label: "Secuencia principal", ...SERIES_STYLES[1], points: [{ x: 0, y: 1 }, { x: 1, y: 0 }] }, { label: "Módulos", ...SERIES_STYLES[0], dots: true, points: [...points].sort((a, b) => a.x - b.x) }]} />}
      {r.cycles.map((c, i) => (
        <Callout key={i}>{`Ciclo: ${c.join(" ⇄ ")}. Rompe el ciclo con una interfaz que invierta una dependencia (principio de inversión de dependencias) o extrayendo lo común a un módulo nuevo.`}</Callout>
      ))}
      {r.sdpViolations.length > 0 && <Callout>{`Dependen de algo menos estable que ellos (viola el principio de dependencias estables): ${r.sdpViolations.map((v) => `${v.from} → ${v.to}`).join(", ")}.`}</Callout>}
    </>
  )
}
