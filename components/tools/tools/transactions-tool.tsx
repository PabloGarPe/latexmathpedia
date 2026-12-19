"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { GraphDrawing } from "@/components/tools/graph-drawing"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { anomalies, conflicts, findCycle, opText, parseSchedule, precedenceGraph, recovery, serialOrders, type Anomaly, type Op } from "@/lib/tools/db/transactions"
import { cn } from "@/lib/utils"

const DEFAULTS = { s: "R1(A) W2(A) R2(B) W1(A) W1(B) C1 C2" }
const ANOMALY_LABEL: Record<Anomaly["kind"], string> = {
  "dirty-read": "Lectura sucia",
  "non-repeatable-read": "Lectura no repetible",
  "lost-update": "Actualización perdida",
}
const KIND_TEXT: Record<string, string> = { RW: "lectura → escritura", WR: "escritura → lectura", WW: "escritura → escritura" }
const yes = (value: boolean) => (value ? "Sí" : "No")

export function TransactionsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = parseSchedule(values.s)
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Planificación"
            value={values.s}
            onChange={(v) => setValue("s", v)}
            error={parsed.ok ? null : parsed.error}
            hint="R1(A) lee, W2(A) escribe, C1 confirma y A1 aborta; el número es la transacción. Separadas por espacios, en el orden en que se ejecutan."
            rows={5}
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok ? <Results ops={parsed.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ ops }: { ops: Op[] }) {
  const { txns, edges } = precedenceGraph(ops)
  const cycle = findCycle(txns, edges)
  const serial = serialOrders(txns, edges, 6)
  const found = anomalies(ops)
  const rec = recovery(ops)
  const aborted = [...new Set(ops.filter((o) => o.kind === "A").map((o) => o.txn))]
  const allTxns = [...new Set(ops.map((o) => o.txn))].sort((a, b) => a - b)
  const conflictList = conflicts(ops).filter((c) => !aborted.includes(c.from) && !aborted.includes(c.to))
  const conflictAt = new Set(conflictList.flatMap((c) => [c.firstAt, c.secondAt]))

  return (
    <>
      <ResultCard
        label="Serializable por conflictos"
        value={cycle ? "No" : "Sí"}
        detail={
          cycle ? (
            <>El grafo tiene un ciclo: {cycle.map((t) => `T${t}`).join(" → ")}.</>
          ) : (
            <>
              Orden serial equivalente: <span className="font-medium text-foreground">{serial.orders[0].map((t) => `T${t}`).join(" → ")}</span>
              {serial.total > 1 ? ` (hay ${serial.total} órdenes posibles)` : ""}.
            </>
          )
        }
      />
      <Schedule ops={ops} txns={allTxns} highlighted={conflictAt} />
      <GraphDrawing
        nodes={txns.map((t) => ({ id: String(t), label: `T${t}` }))}
        edges={edges.map((e) => ({ from: String(e.from), to: String(e.to), label: e.items.join(","), highlighted: cycle != null && cycle.some((t, i) => t === e.from && cycle[i + 1] === e.to) }))}
        layout="circle"
        label={`Grafo de precedencia con ${txns.length} transacciones y ${edges.length} aristas`}
        caption="Grafo de precedencia: una flecha Ti → Tj si una operación de Ti va antes y en conflicto con una de Tj; la etiqueta es el dato."
      />
      {aborted.length > 0 && <Callout>Las transacciones abortadas ({aborted.map((t) => `T${t}`).join(", ")}) no entran en el grafo: su efecto se deshace.</Callout>}
      <StatGrid>
        <Stat label="Transacciones" value={String(allTxns.length)} />
        <Stat label="Operaciones" value={String(ops.length)} />
        <Stat label="Conflictos" value={String(conflictList.length)} />
      </StatGrid>
      {edges.length > 0 && (
        <DataTable
          caption="Aristas del grafo"
          columns={["Arista", "Dato", "Tipo de conflicto"]}
          rows={edges.map((e) => ({ key: `${e.from}>${e.to}`, cells: [`T${e.from} → T${e.to}`, e.items.join(", "), e.kinds.map((k) => KIND_TEXT[k]).join(" · ")] }))}
        />
      )}
      <div className="rounded-xl border bg-card p-3">
        <h3 className="mb-2 text-sm font-medium">Anomalías</h3>
        {found.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ninguna lectura sucia, lectura no repetible ni actualización perdida.</p>
        ) : (
          <ul className="space-y-1.5 text-sm">
            {found.map((a, i) => (
              <li key={i}>
                <span className="font-medium">{ANOMALY_LABEL[a.kind]}</span> <span className="text-muted-foreground">({a.ops.map((k) => opText(ops[k])).join(" … ")})</span>: {a.text}.
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="rounded-xl border bg-card p-3">
        <h3 className="mb-2 text-sm font-medium">Recuperabilidad</h3>
        {rec.decidable ? (
          <>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[
                ["Recuperable", rec.recoverable],
                ["Evita abortos en cascada", rec.avoidsCascadingAborts],
                ["Estricta", rec.strict],
              ].map(([label, value]) => (
                <li key={String(label)} className={cn("rounded-md border px-2 py-1.5 text-sm", value ? "border-emerald-500/50 bg-emerald-500/10" : "border-amber-500/50 bg-amber-500/10")}>
                  <span className="block text-xs text-muted-foreground">{label}</span>
                  <span className="font-semibold">{yes(value as boolean)}</span>
                </li>
              ))}
            </ul>
            {rec.problems.length > 0 && <p className="mt-2 text-sm text-muted-foreground">{rec.problems.join(". ")}.</p>}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Sin commits ni aborts no se puede decidir: añade C1, C2… al final de cada transacción.</p>
        )}
      </div>
    </>
  )
}

// Una fila por transacción y una columna por operación, en el orden de la planificación.
function Schedule({ ops, txns, highlighted }: { ops: Op[]; txns: number[]; highlighted: Set<number> }) {
  return (
    <div className="rounded-xl border bg-card p-3">
      <p className="mb-2 text-xs text-muted-foreground">Planificación: cada fila es una transacción y cada columna un instante. En color, las operaciones que tienen un conflicto.</p>
      <div className="overflow-x-auto" role="region" aria-label="Planificación por transacciones" tabIndex={0}>
        <table className="min-w-max border-separate border-spacing-1 text-center text-sm tabular-nums">
          <tbody>
            {txns.map((t) => (
              <tr key={t}>
                <th scope="row" className="pr-2 text-left text-xs font-semibold">T{t}</th>
                {ops.map((op, i) => (
                  <td key={i} className={cn("h-8 min-w-12 rounded-md border px-1.5", op.txn === t ? (highlighted.has(i) ? "border-orange-500 bg-orange-500/15 font-semibold" : "bg-muted/50 font-medium") : "border-transparent")}>
                    {op.txn === t ? opText(op).replace(/^(.)\d+/, "$1") : ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
