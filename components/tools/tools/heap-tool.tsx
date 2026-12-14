"use client"

import { useMemo } from "react"
import { ArrayStrip } from "@/components/tools/array-strip"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Stepper } from "@/components/tools/stepper"
import { EventList, OpChips } from "@/components/tools/structure-parts"
import { ToolLayout } from "@/components/tools/tool-layout"
import { TreeFigure } from "@/components/tools/tree-figure"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { isHeap, runHeap, type HeapMode, type HeapOp } from "@/lib/tools/structures/heap"
import { parseKeys, parseOps, stepIndex } from "@/lib/tools/structures/ops"

const DEFAULTS = { modo: "min", base: "", ops: "5 3 8 1 9 2 x x", paso: "" }

const MODES = [
  { value: "min", label: "Montículo de mínimos (min-heap)" },
  { value: "max", label: "Montículo de máximos (max-heap)" },
] as const

type HeapShape = { key: number; index: number; left: HeapShape | null; right: HeapShape | null }
const shapeOf = (array: number[], index = 0): HeapShape | null => (index < array.length ? { key: array[index], index, left: shapeOf(array, 2 * index + 1), right: shapeOf(array, 2 * index + 2) } : null)

export function HeapTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: HeapMode = values.modo === "max" ? "max" : "min"
  const base = useMemo(() => parseKeys(values.base), [values.base])
  const parsed = useMemo(() => parseOps(values.ops, { extract: true }), [values.ops])
  const ready = base.ok && parsed.ok
  const steps = useMemo(
    () => (base.ok && parsed.ok ? runHeap(mode, base.keys, parsed.ops.map((op): HeapOp => ({ type: op.type === "extract" ? "extract" : "insert", key: op.key }))) : []),
    [base, parsed, mode],
  )
  const current = stepIndex(values.paso, steps.length || 1)
  const step = steps[current]
  const offset = base.ok && base.keys.length > 1 ? base.keys.length >> 1 : 0

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Tipo" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          <TextField label="Array inicial (opcional)" value={values.base} onChange={(v) => setValue("base", v)} error={base.ok ? null : base.error} hint="Si lo rellenas, se convierte en montículo con heapify (Floyd) antes de las operaciones." />
          <TextAreaField
            label="Operaciones"
            value={values.ops}
            onChange={(v) => setValue("ops", v)}
            rows={3}
            error={parsed.ok ? null : parsed.error}
            hint="Un número lo inserta y x extrae la raíz. Claves enteras de 0 a 9999. Ej.: 5 3 8 x"
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ready && step ? (
        <>
          <ResultCard
            label={`Paso ${current} de ${steps.length - 1}`}
            value={step.label}
            detail={step.events.at(-1)}
            statement={
              <OpChips
                labels={[...Array.from({ length: offset }, (_, i) => `h${(offset - 1 - i)}`), ...parsed.ops.map((op) => op.text)]}
                current={current}
                onSelect={(i) => setValue("paso", String(i))}
              />
            }
          />
          <Stepper count={steps.length} index={current} onChange={(i) => setValue("paso", String(i))} />
          <TreeFigure
            root={shapeOf(step.array)}
            label={`Montículo de ${mode === "min" ? "mínimos" : "máximos"} con el array ${step.array.join(", ") || "vacío"}`}
            caption="El árbol es el mismo array: los hijos de la posición i están en 2i + 1 y 2i + 2. En naranja, lo que se mueve en este paso."
            marked={(node) => step.highlight.includes(node.index)}
            empty="Montículo vacío"
          />
          <div className="rounded-lg border bg-card p-3">
            <h3 className="mb-1.5 text-sm font-semibold">Array</h3>
            <ArrayStrip values={step.array} highlight={step.highlight} label="Contenido del array" />
            <p className="mt-2 text-xs text-muted-foreground">
              {isHeap(step.array, mode) ? "Cumple la propiedad de montículo: cada nodo " : "Todavía no es un montículo: no todos los nodos "}
              {mode === "min" ? "es menor o igual" : "es mayor o igual"} que sus hijos.
            </p>
          </div>
          <EventList events={step.events} />
          <StatGrid>
            <Stat label="Elementos" value={String(step.array.length)} />
            <Stat label={mode === "min" ? "Mínimo (raíz)" : "Máximo (raíz)"} value={step.array.length ? String(step.array[0]) : "—"} />
            <Stat label="Comparaciones" value={String(step.comparisons)} />
            <Stat label="Intercambios" value={String(step.swaps)} />
          </StatGrid>
          {steps.length > 1 && (
            <DataTable
              caption="Todos los pasos"
              columns={["Paso", "Comparaciones", "Intercambios"]}
              rows={steps.map((s, i) => ({ key: i, highlighted: i === current, cells: [`${i}. ${s.label}`, String(s.comparisons), String(s.swaps)] }))}
            />
          )}
        </>
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}
