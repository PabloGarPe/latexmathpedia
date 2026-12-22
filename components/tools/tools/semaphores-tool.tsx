"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { explore, MAX_OPS, MAX_THREADS, parseInitial, parseThreads, semaphoreNames, type ThreadProgram } from "@/lib/tools/programming/semaphores"

const DEFAULTS = { hilos: "T1: P(a) P(b) trabajo V(b) V(a)\nT2: P(b) P(a) trabajo V(a) V(b)", init: "" }

export function SemaphoresTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const threads = useMemo(() => parseThreads(values.hilos), [values.hilos])
  const names = threads.ok ? semaphoreNames(threads.value) : []
  const init = useMemo(() => parseInitial(values.init, names), [values.init, names.join(",")]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Hilos" value={values.hilos} onChange={(v) => setValue("hilos", v)} rows={6} error={threads.ok ? null : threads.error} hint={`Una línea por hilo («T1: P(a) P(b) V(b) V(a)»). P/lock/wait bloquea si el semáforo vale 0; V/unlock/signal lo incrementa; cualquier otra palabra es trabajo. Hasta ${MAX_THREADS} hilos y ${MAX_OPS} operaciones.`} />
          <TextField label="Valores iniciales" value={values.init} onChange={(v) => setValue("init", v)} error={init.ok ? null : init.error} placeholder="lleno=0" hint="Los semáforos no listados valen 1 (cerrojos)." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {threads.ok && init.ok ? <Results threads={threads.value} init={init.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ threads, init }: { threads: ThreadProgram[]; init: Map<string, number> }) {
  const r = useMemo(() => explore(threads, init), [threads, init])
  const first = r.deadlocks[0]
  return (
    <>
      <ResultCard
        label="Interbloqueo"
        value={r.deadlocks.length === 0 ? "No hay interbloqueo" : `${r.deadlocks.length} estado${r.deadlocks.length === 1 ? "" : "s"} de interbloqueo`}
        detail={r.deadlocks.length === 0 ? (r.canFinish ? "En todos los intercalados posibles los hilos terminan." : "Ningún intercalado termina, aunque tampoco se queda bloqueado.") : `Hay intercalados en los que los hilos se bloquean${r.canFinish ? " y otros en los que terminan: es un error que depende de la planificación." : " siempre."}`}
      />
      <StatGrid>
        <Stat label="Estados alcanzables" value={r.states.toLocaleString("es-ES")} />
        <Stat label="Estados finales" value={r.finishedStates} />
        <Stat label="Interbloqueos" value={r.deadlocks.length} />
        {Object.entries(r.maxInside).map(([s, n]) => (
          <Stat key={s} label={`Máx. dentro de ${s}`} value={n} />
        ))}
      </StatGrid>
      {r.truncated && <Callout>La exploración se cortó al llegar al límite de estados: el resultado puede ser incompleto.</Callout>}
      {first && (
        <>
          <DataTable caption="Hilos bloqueados en el primer interbloqueo" columns={["Hilo", "Espera el semáforo", "Lo tienen"]} rows={first.blocked.map((b, i) => ({ key: i, cells: [b.thread, b.waitingFor, b.holders.join(", ") || "nadie (nunca llegará un V)"] }))} />
          {first.cycle ? <Callout>{`Espera circular: ${[...first.cycle, first.cycle[0]].join(" → ")}. Se cumplen las cuatro condiciones de Coffman: exclusión mutua, retención y espera, no expropiación y espera circular. Basta romper una (por ejemplo, adquirir siempre los semáforos en el mismo orden).`}</Callout> : <Callout>No hay espera circular: algún hilo espera un V que ningún otro hilo ejecutará.</Callout>}
          <Steps title="Intercalado más corto que lleva al interbloqueo">
            {first.trace.map((m, i) => (
              <p key={i}>
                {i + 1}. <strong>{threads[m.thread].name}</strong>: {m.op}
              </p>
            ))}
          </Steps>
        </>
      )}
    </>
  )
}
