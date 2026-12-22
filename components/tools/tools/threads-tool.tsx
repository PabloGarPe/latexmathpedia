"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"
import { interleavings, MAX_INCREMENTS, MAX_THREADS } from "@/lib/tools/programming/threads"

const DEFAULTS = { hilos: "2", inc: "2" }

export function ThreadsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const threads = parseIntegerIn(values.hilos, "El número de hilos", 2, MAX_THREADS)
  const inc = parseIntegerIn(values.inc, "Los incrementos por hilo", 1, MAX_INCREMENTS)
  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="Hilos" value={values.hilos} onChange={(v) => setValue("hilos", v)} error={threads.ok ? null : threads.error} hint={`De 2 a ${MAX_THREADS}.`} />
          <NumberField label="Incrementos (x++) por hilo" value={values.inc} onChange={(v) => setValue("inc", v)} error={inc.ok ? null : inc.error} hint={`De 1 a ${MAX_INCREMENTS}.`} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {threads.ok && inc.ok ? <Results threads={threads.value} increments={inc.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ threads, increments }: { threads: number; increments: number }) {
  const r = useMemo(() => interleavings(threads, increments), [threads, increments])
  const expected = threads * increments
  const rows = [...r.outcomes.entries()].sort((a, b) => a[0] - b[0])
  return (
    <>
      <ResultCard
        label={`${threads} hilos × ${increments} × (x++) sobre x = 0 compartido, sin synchronized`}
        value={`Resultados posibles: de ${r.min} a ${r.max}`}
        detail={`Cada x++ son dos pasos (leer y escribir), y hay ${r.total.toString()} formas de intercalar los pasos. Solo ${expected} es el resultado esperado; con synchronized (exclusión mutua) cada x++ es indivisible y siempre sale ${expected}.`}
      />
      <DataTable
        caption="Valor final de x y en cuántos intercalados aparece"
        columns={["Valor final", "Intercalados", "Porcentaje"]}
        rows={rows.map(([v, c]) => ({ key: v, cells: [String(v), c.toString(), `${((Number(c) / Number(r.total)) * 100).toFixed(2).replace(".", ",")} %`], highlighted: v === expected }))}
      />
      <Steps title={`Un intercalado que deja x = ${r.min}`}>
        <DataTable
          caption="Paso a paso"
          columns={["Paso", "Hilo", "Operación", "x", "Copias locales"]}
          rows={r.witness.map((w, i) => ({ key: i, cells: [String(i + 1), `H${w.op.thread + 1}`, `${w.op.kind === "leer" ? "tmp = x" : "x = tmp + 1"} (incremento ${w.op.step})`, String(w.shared), w.local.map((l, t) => `H${t + 1}: ${l ?? "—"}`).join("  ")] }))}
        />
      </Steps>
      <Callout>Esto es una <strong>condición de carrera</strong>: el resultado depende del orden en que el planificador intercala los hilos. Se evita con exclusión mutua (<code>synchronized</code>, monitores o una variable atómica).</Callout>
    </>
  )
}
