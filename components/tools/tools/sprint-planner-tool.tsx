"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { forecast, idealBurndown, parseBacklog, parseNumbers, planSprints, sizing, type Story } from "@/lib/tools/programming/agile"
import { parseIntegerIn, parsePositive } from "@/lib/tools/stats/inputs"

const DEFAULTS = {
  backlog: "Generar lotes de recibos: 5 [facturación]\nEstudiar el formato CSB19: 3 [facturación]\nEnviar remesa al banco: 5 [facturación]\nImportar la devolución: 8 [facturación]\nReclamar impagados: 13 [cobros]\nListado de morosos: 3 [cobros]\nBase de datos de socios: 21",
  vel: "20",
  huecos: "no",
  hist: "18 22 20 24",
  dias: "10",
  hechos: "",
}

export function SprintPlannerTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const backlog = useMemo(() => parseBacklog(values.backlog), [values.backlog])
  const vel = parsePositive(values.vel, "La velocidad")
  const hist = useMemo(() => parseNumbers(values.hist), [values.hist])
  const days = parseIntegerIn(values.dias, "Los días del sprint", 2, 60)
  const done = useMemo(() => parseNumbers(values.hechos), [values.hechos])
  const ok = backlog.ok && vel.ok && hist.ok && days.ok && done.ok
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Backlog del producto (por prioridad)" value={values.backlog} onChange={(v) => setValue("backlog", v)} rows={9} error={backlog.ok ? null : backlog.error} hint="Una historia por línea: «historia: puntos [épica]». La primera es la más prioritaria." />
          <NumberField label="Velocidad del equipo (puntos por sprint)" value={values.vel} onChange={(v) => setValue("vel", v)} error={vel.ok ? null : vel.error} />
          <SelectField label="Rellenar huecos con historias más pequeñas" value={values.huecos === "si" ? "si" : "no"} onChange={(v) => setValue("huecos", v)} options={[{ value: "no", label: "No: respetar el orden de prioridad" }, { value: "si", label: "Sí: aprovechar el sprint" }]} />
          <TextField label="Velocidad de sprints anteriores" value={values.hist} onChange={(v) => setValue("hist", v)} error={hist.ok ? (hist.value.length === 0 ? "Escribe al menos una." : null) : hist.error} hint="Puntos completados en cada sprint, separados por espacios." />
          <NumberField label="Días del sprint (burndown)" value={values.dias} onChange={(v) => setValue("dias", v)} error={days.ok ? null : days.error} />
          <TextField label="Puntos pendientes al final de cada día (opcional)" value={values.hechos} onChange={(v) => setValue("hechos", v)} error={done.ok ? null : done.error} hint="Para dibujar el burndown real sobre el ideal." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ok && backlog.ok && vel.ok && hist.ok && days.ok && done.ok && hist.value.length > 0 ? (
        <Results stories={backlog.value} velocity={vel.value} skip={values.huecos === "si"} history={hist.value} days={days.value} remaining={done.value} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Results({ stories, velocity, skip, history, days, remaining }: { stories: Story[]; velocity: number; skip: boolean; history: number[]; days: number; remaining: number[] }) {
  const plan = useMemo(() => planSprints(stories, velocity, skip), [stories, velocity, skip])
  const fc = useMemo(() => forecast(history, plan.total), [history, plan.total])
  const first = plan.sprints[0]
  const ideal = idealBurndown(first?.points ?? 0, days)
  const f = (x: number) => formatNumber(x, 5)
  return (
    <>
      <ResultCard label="Plan del backlog" value={`${plan.sprints.length} sprint${plan.sprints.length === 1 ? "" : "s"} de ${f(velocity)} puntos`} detail={`${f(plan.total)} puntos en ${stories.length} historias.${plan.unfit.length ? ` ${plan.unfit.length} no caben en ningún sprint y hay que dividirlas.` : ""}`} />
      <StatGrid>
        <Stat label="Previsión optimista" value={`${fc.optimistic} sprints`} />
        <Stat label="Previsión probable" value={`${fc.probable} sprints`} />
        <Stat label="Previsión pesimista" value={`${fc.pessimistic} sprints`} />
        <Stat label="Velocidad media ± desv." value={`${f(fc.mean)} ± ${f(fc.deviation)}`} />
      </StatGrid>
      <DataTable caption="Backlog de cada sprint" columns={["Sprint", "Historias", "Puntos", "Ocupación"]} rows={plan.sprints.map((s) => ({ key: s.number, cells: [String(s.number), s.stories.map((x) => x.name).join(" · "), f(s.points), `${f((s.points / velocity) * 100)} %`] }))} />
      <DataTable caption="Tamaño de cada historia (recomendado: de 1/10 a 1/6 de la velocidad)" columns={["Historia", "Puntos", "Tamaño", "Qué hacer"]} rows={stories.map((s, i) => ({ key: i, cells: [s.name, f(s.points), sizing(s.points, velocity), sizing(s.points, velocity) === "demasiado grande" ? "Dividir: no cabe en un sprint" : sizing(s.points, velocity) === "grande" ? "Conviene dividirla" : sizing(s.points, velocity) === "muy pequeña" ? "Agrupar con otra" : "Lista"], highlighted: sizing(s.points, velocity) === "demasiado grande" }))} />
      {first && (
        <PlotChart
          label="Burndown del primer sprint"
          xLabel="día"
          series={[
            { label: "Ideal", ...SERIES_STYLES[1], points: ideal.map((y, x) => ({ x, y })) },
            ...(remaining.length ? [{ label: "Real", ...SERIES_STYLES[0], markers: true, points: [{ x: 0, y: first.points }, ...remaining.map((y, i) => ({ x: i + 1, y }))] }] : []),
          ]}
        />
      )}
      <Callout>La velocidad es la media de puntos terminados por sprint y sirve para prever, no para exigir. Una historia por encima de 1/6 de la velocidad suele ser demasiado grande para estimarla bien; por debajo de 1/10, demasiado pequeña. Las previsiones usan la mejor, la media y la peor velocidad histórica.</Callout>
    </>
  )
}
