"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextAreaField } from "@/components/tools/fields"
import { GraphDrawing } from "@/components/tools/graph-drawing"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { StepNote } from "@/components/tools/network-parts"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Stepper } from "@/components/tools/stepper"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { parseNumber } from "@/lib/tools/parse-number"
import { type Activity, completionProbability, criticalPath, parseActivities } from "@/lib/tools/networks/cpm"
import { dist } from "@/lib/tools/networks/format"
import { stepIndex } from "@/lib/tools/structures/ops"

const DEFAULTS = {
  actividades: "A 3 -\nB 4 A\nC 2 A\nD 5 B\nE 3 C\nF 2 D,E",
  plazo: "",
  paso: "",
}

// Ids que no pueden chocar con el nombre de una actividad (llevan un espacio).
const START = " inicio"
const END = " fin"

export function CriticalPathTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = useMemo(() => parseActivities(values.actividades), [values.actividades])
  const deadline = values.plazo.trim() === "" ? null : parseNumber(values.plazo)
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Actividades"
            value={values.actividades}
            onChange={(v) => {
              setValue("actividades", v)
              setValue("paso", "")
            }}
            rows={9}
            error={parsed.ok ? null : parsed.error}
            hint="Una por línea: nombre, duración y precedentes (A 3 -, B 4 A, F 2 D,E). Con tres tiempos para PERT: C 2/4/9 A."
          />
          <NumberField label="Plazo objetivo (PERT, opcional)" value={values.plazo} onChange={(v) => setValue("plazo", v)} error={values.plazo.trim() !== "" && deadline === null ? "Escribe un número." : null} hint="Probabilidad de acabar en ese tiempo (solo si hay tiempos PERT)." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok ? <Results activities={parsed.value} deadline={deadline} paso={values.paso} onStep={(i) => setValue("paso", String(i))} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ activities, deadline, paso, onStep }: { activities: Activity[]; deadline: number | null; paso: string; onStep: (i: number) => void }) {
  const result = useMemo(() => criticalPath(activities), [activities])
  const n = activities.length
  const current = stepIndex(paso, result.steps.length)
  const step = result.steps[current]
  const pert = activities.some((a) => a.estimates)
  const position = new Map(result.order.map((a, k) => [a, k]))
  const backwardOrder = [...result.order].reverse()
  const backwardPosition = new Map(backwardOrder.map((a, k) => [a, k]))
  const forwardKnown = (i: number) => (position.get(i) as number) < step.forwardDone
  const backwardKnown = (i: number) => (backwardPosition.get(i) as number) < step.backwardDone
  const names = activities.map((a) => a.name)
  const critical = result.rows.flatMap((row, i) => (row.critical ? [i] : []))
  const showCritical = step.phase === "summary"
  const probability = deadline !== null ? completionProbability(result, deadline) : null

  // Diagrama de precedencias con nodos de inicio y fin; las flechas entre críticas contiguas, en azul al final.
  const roots = activities.flatMap((a, i) => (a.preds.length === 0 ? [i] : []))
  const successors = activities.map((_, i) => activities.flatMap((other, j) => (other.preds.includes(i) ? [j] : [])))
  const leaves = activities.flatMap((_, i) => (successors[i].length === 0 ? [i] : []))
  const isTight = (from: number, to: number) => result.rows[from].critical && result.rows[to].critical && Math.abs(result.rows[from].ef - result.rows[to].es) < 1e-9
  const edges = [
    ...roots.map((i) => ({ from: START, to: names[i], highlighted: showCritical && result.rows[i].critical && Math.abs(result.rows[i].es) < 1e-9 })),
    ...activities.flatMap((a, j) => a.preds.map((p) => ({ from: names[p], to: names[j], highlighted: showCritical && isTight(p, j) }))),
    ...leaves.map((i) => ({ from: names[i], to: END, highlighted: showCritical && result.rows[i].critical && Math.abs(result.rows[i].ef - result.duration) < 1e-9 })),
  ]
  const nodes = [
    { id: START, label: "Inicio", highlighted: showCritical },
    ...activities.map((a, i) => ({
      id: a.name,
      label: `${a.name} (${formatNumber(a.duration, 4)})`,
      highlighted: showCritical && result.rows[i].critical,
      color: step.activity === i ? 1 : undefined,
    })),
    { id: END, label: "Fin", highlighted: showCritical },
  ]
  const pathTexts = result.criticalPaths.map((path) => path.map((i) => names[i]).join(" → "))
  const row = (i: number) => result.rows[i]
  const cell = (known: boolean, value: number) => (known ? dist(value) : "·")
  const rowsData = activities.map((a, i) => {
    const fk = forwardKnown(i)
    const bk = backwardKnown(i)
    return {
      key: a.name,
      highlighted: step.activity === i,
      cells: [
        a.name,
        a.estimates ? `${formatNumber(a.duration, 4)} (${a.estimates.map((v) => formatNumber(v, 4)).join("/")})` : formatNumber(a.duration, 4),
        a.preds.length ? a.preds.map((p) => names[p]).join(", ") : "—",
        cell(fk, row(i).es),
        cell(fk, row(i).ef),
        cell(bk, row(i).ls),
        cell(bk, row(i).lf),
        fk && bk ? (row(i).critical ? "0 (crítica)" : dist(row(i).slack)) : "·",
      ],
    }
  })
  return (
    <>
      <ResultCard
        statement={<span className="text-sm">{pert ? "Camino crítico con tiempos esperados de PERT." : "Camino crítico (CPM) del proyecto."}</span>}
        label="Duración mínima del proyecto"
        value={dist(result.duration)}
        detail={`Camino${pathTexts.length === 1 ? "" : "s"} crítico${pathTexts.length === 1 ? "" : "s"}: ${pathTexts.join(" · ")}.`}
      />
      <Stepper count={result.steps.length} index={current} onChange={onStep} />
      <StepNote title={step.phase === "forward" ? `Pasada hacia delante · ${step.forwardDone} de ${n}` : step.phase === "backward" ? `Pasada hacia atrás · ${step.backwardDone} de ${n}` : "Resultado"}>
        {step.note}
      </StepNote>
      <DataTable
        caption="ES y EF salen de la pasada hacia delante; LS y LF, de la pasada hacia atrás. Holgura = LS − ES"
        columns={["Actividad", "Duración", "Precedentes", "ES", "EF", "LS", "LF", "Holgura"]}
        rows={rowsData}
      />
      <GraphDrawing
        nodes={nodes}
        edges={edges}
        directed
        layout="layers"
        startId={START}
        label="Diagrama de precedencias del proyecto"
        caption="Cada nodo es una actividad con su duración entre paréntesis. En azul, el camino crítico (al llegar al resultado); en ámbar, la actividad de este paso."
      />
      <StatGrid>
        <Stat label="Actividades críticas" value={`${critical.length} de ${n}`} />
        <Stat label="Holgura máxima" value={dist(Math.max(...result.rows.map((r) => r.slack)))} />
        {pert && <Stat label="Desviación típica del proyecto" value={formatNumber(Math.sqrt(result.pathVariance), 4)} />}
        {pert && <Stat label="Varianza del camino crítico" value={formatNumber(result.pathVariance, 4)} />}
        {probability !== null && deadline !== null && <Stat label={`P(terminar en ≤ ${formatNumber(deadline, 4)})`} value={`${formatNumber(probability * 100, 4)} %`} />}
      </StatGrid>
    </>
  )
}
