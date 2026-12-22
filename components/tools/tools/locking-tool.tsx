"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { ISOLATION_LEVELS, runLocking } from "@/lib/tools/db/locking"
import { opText, parseSchedule } from "@/lib/tools/db/transactions"

const DEFAULTS = { s: "R1(A) W2(A) R2(B) W1(B) C1 C2" }
const KIND: Record<string, string> = { run: "Se ejecuta", wait: "Espera", resume: "Se reanuda", release: "Suelta bloqueos", deadlock: "Interbloqueo" }
const yes = (v: boolean) => (v ? "Sí" : "No")

export function LockingTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = useMemo(() => parseSchedule(values.s), [values.s])
  const result = useMemo(() => (parsed.ok ? runLocking(parsed.value) : null), [parsed])
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Planificación pedida" value={values.s} onChange={(v) => setValue("s", v)} rows={5} error={parsed.ok ? null : parsed.error} hint="R1(A) lee, W2(A) escribe, C1 confirma, A1 aborta. Es el orden en que las transacciones piden cada operación." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {result && result.ok ? (
        <>
          <ResultCard
            label="Ejecución con 2PL estricto"
            value={result.value.deadlock ? `Interbloqueo entre ${result.value.deadlock.map((t) => `T${t}`).join(" y ")}` : result.value.waits ? `Termina con ${result.value.waits} espera${result.value.waits === 1 ? "" : "s"}` : "Termina sin esperas"}
            detail={result.value.deadlock ? "Cada una espera un bloqueo que tiene la otra: el SGBD debe abortar una." : `Orden real de ejecución: ${result.value.executed.map(opText).join(" ")}.`}
          />
          <StatGrid>
            <Stat label="Esperas" value={result.value.waits} />
            <Stat label="Bloqueadas al final" value={result.value.blocked.length ? result.value.blocked.map((t) => `T${t}`).join(", ") : "Ninguna"} />
            <Stat label="Orden de fin" value={result.value.serialEquivalent.map((o) => `${o.kind}${o.txn}`).join(" ") || "—"} />
          </StatGrid>
          <DataTable caption="Traza paso a paso (S compartido, X exclusivo)" columns={["Paso", "Qué ocurre", "Evento", "Bloqueos tomados"]} rows={result.value.events.map((e) => ({ key: e.step, cells: [String(e.step), e.text, KIND[e.kind], e.locks], highlighted: e.kind === "wait" || e.kind === "deadlock" }))} />
        </>
      ) : (
        <InvalidNotice />
      )}
      <DataTable caption="Niveles de aislamiento del estándar SQL" columns={["Nivel", "Lectura sucia", "Lectura no repetible", "Lectura fantasma", "Cómo se consigue"]} rows={ISOLATION_LEVELS.map((l) => ({ key: l.level, cells: [l.level, yes(l.dirty), yes(l.unrepeatable), yes(l.phantom), l.how] }))} />
      <Callout>En 2PL estricto una transacción pide S para leer y X para escribir y no suelta nada hasta confirmar o abortar; así se evitan lecturas sucias y se obtiene un orden serializable equivalente al orden de fin. El precio son las esperas y los interbloqueos. Con MVCC las lecturas no bloquean: leen una versión anterior.</Callout>
    </ToolLayout>
  )
}
