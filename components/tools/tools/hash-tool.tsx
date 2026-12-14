"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Stepper } from "@/components/tools/stepper"
import { EventList, OpChips } from "@/components/tools/structure-parts"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { runHash, type HashOp, type HashStep, type HashStrategy } from "@/lib/tools/structures/hash"
import { parseOps, stepIndex } from "@/lib/tools/structures/ops"
import { parseIntegerIn, parseReal } from "@/lib/tools/stats/inputs"
import { cn } from "@/lib/utils"

const DEFAULTS = { tipo: "linear", m: "7", umbral: "0,7", ops: "15 22 8 29 36 43 50 -22 ?43", paso: "" }

const STRATEGIES = [
  { value: "chaining", label: "Encadenamiento (hashing abierto)" },
  { value: "linear", label: "Cerrado: exploración lineal" },
  { value: "quadratic", label: "Cerrado: exploración cuadrática" },
  { value: "double", label: "Cerrado: exploración doble" },
] as const

const FORMULA: Record<HashStrategy, string> = {
  chaining: "h(k) = k mod m; las colisiones se encadenan en una lista por cubeta.",
  linear: "h(k, i) = (k mod m + i) mod m",
  quadratic: "h(k, i) = (k mod m + i²) mod m",
  double: "h(k, i) = (k mod m + i·h₂(k)) mod m, con h₂(k) = R − (k mod R) y R el mayor primo menor que m",
}

export function HashTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const strategy = STRATEGIES.some((item) => item.value === values.tipo) ? (values.tipo as HashStrategy) : "linear"
  const size = parseIntegerIn(values.m, "El tamaño", 2, 31)
  const threshold = parseReal(values.umbral, "El umbral")
  const thresholdError = threshold.ok ? (threshold.value < 0.1 || threshold.value > 1 ? "El umbral va de 0,1 a 1." : null) : threshold.error
  const parsed = useMemo(() => parseOps(values.ops, { delete: true, search: true }), [values.ops])
  const ready = size.ok && threshold.ok && !thresholdError && parsed.ok
  const steps = useMemo(
    () => (size.ok && threshold.ok && !thresholdError && parsed.ok ? runHash(strategy, size.value, threshold.value, parsed.ops.map((op): HashOp => ({ type: op.type === "delete" ? "delete" : op.type === "search" ? "search" : "insert", key: op.key }))) : []),
    [strategy, size, threshold, thresholdError, parsed],
  )
  const current = stepIndex(values.paso, steps.length || 1)
  const step = steps[current]

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Tipo de tabla" value={strategy} onChange={(v) => setValue("tipo", v)} options={STRATEGIES} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Tamaño inicial m" value={values.m} onChange={(v) => setValue("m", v)} error={size.ok ? null : size.error} />
            <NumberField label="Umbral de α" value={values.umbral} onChange={(v) => setValue("umbral", v)} error={thresholdError} hint="Se redispersa si α > umbral." />
          </div>
          <TextAreaField
            label="Operaciones"
            value={values.ops}
            onChange={(v) => setValue("ops", v)}
            rows={4}
            error={parsed.ok ? null : parsed.error}
            hint="Un número inserta, -número borra y ?número busca. Claves enteras de 0 a 9999. Ej.: 15 22 -22 ?15"
          />
          <p className="text-xs text-muted-foreground">{FORMULA[strategy]}</p>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ready && step ? (
        <>
          <ResultCard
            label={current === 0 ? "Estado inicial" : `Tras la operación ${current} de ${steps.length - 1}`}
            value={step.label}
            detail={step.events.at(-1)}
            statement={<OpChips labels={parsed.ok ? parsed.ops.map((op) => op.text) : []} current={current} onSelect={(i) => setValue("paso", String(i))} />}
          />
          <Stepper count={steps.length} index={current} onChange={(i) => setValue("paso", String(i))} label="Operación" />
          <HashView step={step} strategy={strategy} />
          <EventList events={step.events} />
          <StatGrid>
            <Stat label="Factor de carga α" value={formatNumber(step.loadFactor, 3)} />
            <Stat label="Claves / tamaño" value={`${step.count} / ${step.table.size}`} />
            <Stat label="Accesos en este paso" value={String(step.accesses)} />
            <Stat label="Redispersiones" value={String(step.rehashes)} />
          </StatGrid>
          {steps.length > 1 && (
            <DataTable
              caption="Todas las operaciones"
              columns={["Operación", "Claves", "Tamaño", "α", "Accesos"]}
              rows={steps.slice(1).map((s, i) => ({
                key: i,
                highlighted: i + 1 === current,
                cells: [`${i + 1}. ${s.label}`, String(s.count), String(s.table.size), formatNumber(s.loadFactor, 3), String(s.accesses)],
              }))}
            />
          )}
        </>
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

// La tabla: una casilla por posición (cerrado) o una lista por cubeta (encadenamiento). La exploración del
// paso va numerada y la posición final, resaltada.
function HashView({ step, strategy }: { step: HashStep; strategy: HashStrategy }) {
  const { table, probes, finalIndex } = step
  return (
    <figure className="rounded-xl border bg-card p-4">
      <ol className="grid grid-cols-[repeat(auto-fill,minmax(3.75rem,1fr))] gap-2" aria-label={`Tabla hash de ${table.size} posiciones`}>
        {Array.from({ length: table.size }, (_, index) => {
          const order = probes.indexOf(index)
          const slot = strategy === "chaining" ? null : table.slots[index]
          const chain = strategy === "chaining" ? table.buckets[index] : []
          return (
            <li key={index} className="flex flex-col items-stretch gap-1">
              <span className="flex items-center justify-between text-xs tabular-nums text-muted-foreground">
                {index}
                {order >= 0 && <span className="rounded-full bg-orange-500 px-1.5 text-[11px] font-semibold text-white">{order + 1}</span>}
              </span>
              {strategy === "chaining" ? (
                <div className={cn("flex min-h-9 flex-col gap-1 rounded-md border p-1", order >= 0 && "border-orange-500")}>
                  {chain.length === 0 && <span className="text-center text-sm text-muted-foreground">·</span>}
                  {chain.map((key, i) => (
                    <span key={i} className={cn("rounded border bg-muted/50 px-1 text-center text-sm font-medium tabular-nums", key === step.table.buckets[index].at(-1) && finalIndex === index && "border-orange-500 bg-orange-500/15")}>
                      {key}
                    </span>
                  ))}
                </div>
              ) : (
                <span
                  className={cn(
                    "flex h-9 items-center justify-center rounded-md border text-sm font-medium tabular-nums",
                    order >= 0 && "border-orange-500",
                    finalIndex === index && "bg-orange-500/15",
                    slot?.kind === "empty" && "text-muted-foreground",
                  )}
                  aria-label={slot?.kind === "key" ? `Posición ${index}: ${slot.key}` : slot?.kind === "deleted" ? `Posición ${index}: borrada` : `Posición ${index}: libre`}
                >
                  {slot?.kind === "key" ? slot.key : slot?.kind === "deleted" ? "†" : "·"}
                </span>
              )}
            </li>
          )
        })}
      </ol>
      <figcaption className="mt-3 text-xs text-muted-foreground">
        Los números naranjas son el orden en que se explora cada posición en este paso; † marca una casilla borrada y · una libre.
      </figcaption>
    </figure>
  )
}
