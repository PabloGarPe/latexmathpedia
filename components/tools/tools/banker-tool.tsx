"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Callout } from "@/components/tools/callout"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { need, parseState, requestResources, safety, type BankerState } from "@/lib/tools/os/banker"

const DEFAULTS = {
  asig: "0 1 0\n2 0 0\n3 0 2\n2 1 1\n0 0 2",
  max: "7 5 3\n3 2 2\n9 0 2\n2 2 2\n4 3 3",
  disp: "3 3 2",
  proc: "",
  pet: "1 0 2",
}

const vec = (v: number[]) => `(${v.join(", ")})`
const name = (i: number) => `P${i}`

export function BankerTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const state = parseState(values.asig, values.max, values.disp)
  const procText = values.proc.trim()
  const asking = procText !== ""
  const proc = /^\d+$/.test(procText) ? Number(procText) : NaN
  const m = state.ok ? state.value.available.length : 0
  const requestTokens = values.pet.split(/[\s,;]+/).filter(Boolean)
  const request = requestTokens.map((t) => (/^\d{1,6}$/.test(t) ? Number(t) : NaN))
  const procError = asking && state.ok && !(Number.isInteger(proc) && proc < state.value.allocation.length) ? `El proceso va de 0 a ${state.value.allocation.length - 1}.` : null
  const requestError = asking && state.ok && (request.length !== m || request.some((x) => !Number.isInteger(x))) ? `Escribe ${m} enteros, uno por tipo de recurso.` : null

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Asignación actual" value={values.asig} onChange={(v) => setValue("asig", v)} error={state.ok ? null : state.error} hint="Una fila por proceso (P0, P1…) y una columna por tipo de recurso." rows={6} />
          <TextAreaField label="Máximo que puede pedir" value={values.max} onChange={(v) => setValue("max", v)} rows={6} />
          <TextAreaField label="Disponible" value={values.disp} onChange={(v) => setValue("disp", v)} rows={1} hint="Un número por tipo de recurso." />
          <div className="grid grid-cols-[6rem_1fr] gap-3">
            <NumberField label="Proceso" value={values.proc} onChange={(v) => setValue("proc", v)} error={procError} hint="Vacío: sin petición." />
            <NumberField label="Petición" value={values.pet} onChange={(v) => setValue("pet", v)} error={requestError} hint="Un número por recurso." />
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {state.ok ? <Results state={state.value} ask={asking && !procError && !requestError ? { process: proc, request } : null} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ state, ask }: { state: BankerState; ask: { process: number; request: number[] } | null }) {
  const result = safety(state)
  const needs = need(state)
  const columns = state.available.map((_, j) => String.fromCharCode(65 + j))
  const outcome = ask ? requestResources(state, ask.process, ask.request) : null
  return (
    <>
      <ResultCard
        label="Estado del sistema"
        value={result.safe ? "Seguro" : "Inseguro"}
        detail={
          result.safe ? (
            <>
              Secuencia segura: <span className="font-medium text-foreground">{result.sequence.map(name).join(" → ")}</span>
            </>
          ) : (
            <>No pueden terminar: {result.stuck.map(name).join(", ")}. Puede haber interbloqueo.</>
          )
        }
      />
      {outcome && ask && (
        <Callout tone={outcome.kind === "granted" ? "info" : "warning"}>
          <strong>
            Petición de {name(ask.process)} {vec(ask.request)}:{" "}
            {outcome.kind === "granted" ? "se concede" : outcome.kind === "wait" ? "el proceso debe esperar" : outcome.kind === "unsafe" ? "no se concede" : "se rechaza"}.
          </strong>{" "}
          {outcome.kind === "granted" && <>El estado resultante es seguro ({outcome.result.sequence.map(name).join(" → ")}).</>}
          {outcome.kind === "wait" && <>No hay recursos disponibles suficientes ({vec(state.available)}).</>}
          {outcome.kind === "unsafe" && <>Hay recursos, pero tras concederla ningún orden permite terminar a todos: el estado sería inseguro.</>}
          {outcome.kind === "exceeds-need" && <>Supera lo que le falta para llegar a su máximo declarado ({vec(needs[ask.process])}).</>}
        </Callout>
      )}
      <StatGrid>
        <Stat label="Secuencias seguras" value={String(result.sequenceCount)} />
        <Stat label="Procesos" value={String(state.allocation.length)} />
        <Stat label="Tipos de recurso" value={String(state.available.length)} />
      </StatGrid>
      <DataTable
        caption="Necesidad = máximo − asignación"
        columns={["Proceso", ...columns.map((c) => `Asig. ${c}`), ...columns.map((c) => `Necesita ${c}`)]}
        rows={state.allocation.map((row, i) => ({ key: i, cells: [name(i), ...row, ...needs[i]] }))}
      />
      <DataTable
        caption={result.safe ? "Cómo se llega a la secuencia: cada proceso cuya necesidad cabe en «Trabajo» termina y devuelve lo que tiene" : "Hasta dónde llega el algoritmo antes de atascarse"}
        columns={["Paso", "Proceso", "Necesita", "Trabajo antes", "Trabajo después"]}
        rows={result.steps.map((step, k) => ({ key: k, cells: [k + 1, name(step.process), vec(needs[step.process]), vec(step.workBefore), vec(step.workAfter)] }))}
      />
    </>
  )
}
