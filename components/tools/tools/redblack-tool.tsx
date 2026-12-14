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
import { TreeFigure, type NodeStyle } from "@/components/tools/tree-figure"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseOps, stepIndex } from "@/lib/tools/structures/ops"
import { blackHeight, runRedBlack, type RbNode } from "@/lib/tools/structures/rbtree"

const DEFAULTS = { ops: "41 38 31 12 19 8", paso: "" }

const RED: NodeStyle = { fill: "fill-red-600", stroke: "stroke-red-800", text: "fill-white" }
const BLACK: NodeStyle = { fill: "fill-zinc-900", stroke: "stroke-zinc-500", text: "fill-white" }

const count = (node: RbNode | null): number => (node ? 1 + count(node.left) + count(node.right) : 0)
const depth = (node: RbNode | null): number => (node ? 1 + Math.max(depth(node.left), depth(node.right)) : 0)

export function RedBlackTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = useMemo(() => parseOps(values.ops, {}), [values.ops])
  const steps = useMemo(() => (parsed.ok ? runRedBlack(parsed.ops.map((op) => op.key)) : []), [parsed])
  const current = stepIndex(values.paso, steps.length || 1)
  const step = steps[current]

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Claves a insertar"
            value={values.ops}
            onChange={(v) => setValue("ops", v)}
            rows={4}
            error={parsed.ok ? null : parsed.error}
            hint="Números enteros de 0 a 9999 separados por espacios, en el orden en que se insertan."
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok && step ? (
        <>
          <ResultCard
            label={current === 0 ? "Estado inicial" : `Tras la inserción ${current} de ${steps.length - 1}`}
            value={step.key === null ? "Árbol vacío" : `Insertar ${step.key}`}
            detail={step.events.at(-1)}
            statement={<OpChips labels={parsed.ops.map((op) => op.text)} current={current} onSelect={(i) => setValue("paso", String(i))} />}
          />
          <Stepper count={steps.length} index={current} onChange={(i) => setValue("paso", String(i))} label="Inserción" />
          <TreeFigure
            root={step.tree}
            label={step.tree ? `Árbol rojinegro de ${count(step.tree)} nodos con la raíz ${step.tree.key} en negro` : "Árbol rojinegro vacío"}
            caption="Nodos rojos y negros (la raíz es siempre negra). En naranja, los nodos que intervienen en este paso."
            style={(node) => (node.color === "R" ? RED : BLACK)}
            sub={(node) => (node.color === "R" ? "roja" : "negra")}
            marked={(node) => step.touched.includes(node.key)}
          />
          <EventList events={step.events} />
          <StatGrid>
            <Stat label="Nodos" value={String(count(step.tree))} />
            <Stat label="Altura" value={String(depth(step.tree))} />
            <Stat label="Altura negra" value={String(blackHeight(step.tree) + (step.tree ? 1 : 0))} />
            <Stat label="Recoloreos y rotaciones" value={`${step.recolorings} y ${step.rotations}`} />
          </StatGrid>
          {steps.length > 1 && (
            <DataTable
              caption="Cada inserción y lo que hizo"
              columns={["Inserción", "Altura", "Recoloreos", "Rotaciones"]}
              rows={steps.slice(1).map((s, i) => ({
                key: i,
                highlighted: i + 1 === current,
                cells: [`${i + 1}. Insertar ${s.key}`, String(depth(s.tree)), String(s.recolorings - steps[i].recolorings), String(s.rotations - steps[i].rotations)],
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
