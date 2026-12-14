"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Stepper } from "@/components/tools/stepper"
import { EventList, OpChips } from "@/components/tools/structure-parts"
import { ToolLayout } from "@/components/tools/tool-layout"
import { TreeFigure } from "@/components/tools/tree-figure"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { balanceFactor, height, inorder, runAvl, type AvlOp } from "@/lib/tools/structures/avl"
import { parseOps, stepIndex } from "@/lib/tools/structures/ops"

const DEFAULTS = { ops: "10 20 30 40 50 25 -40", paso: "" }

export function AvlTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = useMemo(() => parseOps(values.ops, { delete: true }), [values.ops])
  const steps = useMemo(() => (parsed.ok ? runAvl(parsed.ops.map((op): AvlOp => ({ type: op.type === "delete" ? "delete" : "insert", key: op.key }))) : []), [parsed])
  const current = stepIndex(values.paso, steps.length || 1)
  const step = steps[current]

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Operaciones"
            value={values.ops}
            onChange={(v) => setValue("ops", v)}
            rows={4}
            error={parsed.ok ? null : parsed.error}
            hint="Un número inserta esa clave y -número la borra, en orden y separados por espacios. Claves enteras de 0 a 9999. Ej.: 10 20 30 -20"
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok && step ? (
        <>
          <ResultCard
            label={current === 0 ? "Estado inicial" : `Tras la operación ${current} de ${steps.length - 1}`}
            value={step.op ? `${step.op.type === "insert" ? "Insertar" : "Borrar"} ${step.op.key}` : "Árbol vacío"}
            detail={step.events.at(-1)}
            statement={<OpChips labels={parsed.ops.map((op) => op.text)} current={current} onSelect={(i) => setValue("paso", String(i))} />}
          />
          <Stepper count={steps.length} index={current} onChange={(i) => setValue("paso", String(i))} label="Operación" />
          <TreeFigure
            root={step.tree}
            label={step.tree ? `Árbol AVL con las claves ${inorder(step.tree).join(", ")}; la raíz es ${step.tree.key}` : "Árbol AVL vacío"}
            caption="Bajo cada nodo, su factor de equilibrio (altura izquierda − altura derecha). En naranja, las claves tocadas en este paso."
            marked={(node) => step.touched.includes(node.key)}
            sub={(node) => {
              const factor = balanceFactor(node)
              return `${factor > 0 ? "+" : factor < 0 ? "−" : ""}${Math.abs(factor)}`
            }}
          />
          <EventList events={step.events} />
          <StatGrid>
            <Stat label="Nodos" value={String(inorder(step.tree).length)} />
            <Stat label="Altura" value={String(height(step.tree))} />
            <Stat label="Raíz" value={step.tree ? String(step.tree.key) : "—"} />
            <Stat label="Rotaciones hasta aquí" value={String(step.rotations)} />
          </StatGrid>
          {steps.length > 1 && (
            <DataTable
              caption="Todas las operaciones y lo que hizo cada una"
              columns={["Operación", "Nodos", "Altura", "Rotaciones"]}
              rows={steps.slice(1).map((s, i) => ({
                key: i,
                highlighted: i + 1 === current,
                cells: [`${i + 1}. ${s.op!.type === "insert" ? "Insertar" : "Borrar"} ${s.op!.key}`, String(inorder(s.tree).length), String(height(s.tree)), String(s.rotations - steps[i].rotations)],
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
