"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Stepper } from "@/components/tools/stepper"
import { EventList, OpChips } from "@/components/tools/structure-parts"
import { ToolLayout } from "@/components/tools/tool-layout"
import { TreeFigure } from "@/components/tools/tree-figure"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { analyze, inorder, levelOrder, postorder, preorder, runBst, type BstOp, type Replacement } from "@/lib/tools/structures/bst"
import { parseOps, stepIndex } from "@/lib/tools/structures/ops"

const REPLACEMENTS = [
  { value: "predecessor", label: "Máximo del subárbol izquierdo (apuntes)" },
  { value: "successor", label: "Mínimo del subárbol derecho" },
] as const

const DEFAULTS = { ops: "50 30 70 20 40 60 80 65 -50", rep: "predecessor", paso: "" }

const yesNo = (value: boolean) => (value ? "Sí" : "No")
const list = (keys: number[]) => (keys.length ? keys.join(", ") : "—")

export function BstTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const replacement = (values.rep === "successor" ? "successor" : "predecessor") as Replacement
  const parsed = useMemo(() => parseOps(values.ops, { delete: true }), [values.ops])
  const steps = useMemo(() => (parsed.ok ? runBst(parsed.ops.map((op): BstOp => ({ type: op.type === "delete" ? "delete" : "insert", key: op.key })), replacement) : []), [parsed, replacement])
  const current = stepIndex(values.paso, steps.length || 1)
  const step = steps[current]
  const stats = useMemo(() => (step ? analyze(step.tree) : null), [step])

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
            hint="Un número inserta esa clave y -número la borra, en orden y separados por espacios. Claves enteras de 0 a 9999 sin repetir."
          />
          <SelectField label="Borrar un nodo con dos hijos" value={replacement} onChange={(v) => setValue("rep", v)} options={REPLACEMENTS} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok && step && stats ? (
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
            label={step.tree ? `Árbol binario de búsqueda con las claves ${inorder(step.tree).join(", ")}; la raíz es ${step.tree.key}` : "Árbol binario de búsqueda vacío"}
            caption="En naranja, las claves tocadas en este paso."
            marked={(node) => step.touched.includes(node.key)}
          />
          <EventList events={step.events} />
          <StatGrid>
            <Stat label="Nodos" value={String(stats.nodes)} />
            <Stat label="Altura (niveles)" value={String(stats.height)} />
            <Stat label="Hojas" value={String(stats.leaves)} />
            <Stat label="Altura mínima posible" value={String(stats.minHeight)} />
            <Stat label="Altura máxima de un AVL" value={String(stats.maxAvlHeight)} />
          </StatGrid>
          <DataTable
            caption="Recorridos"
            columns={["Recorrido", "Claves"]}
            rows={[
              { key: "pre", cells: ["Preorden (raíz, izquierdo, derecho)", list(preorder(step.tree))] },
              { key: "in", cells: ["Inorden (izquierdo, raíz, derecho)", list(inorder(step.tree))] },
              { key: "post", cells: ["Postorden (izquierdo, derecho, raíz)", list(postorder(step.tree))] },
              { key: "lvl", cells: ["Por niveles", list(levelOrder(step.tree))] },
            ]}
          />
          {stats.nodes > 0 && (
            <>
              <DataTable
                caption="Longitud de camino interno (la raíz está en el nivel 1)"
                columns={["Nivel i", "Nodos nᵢ", "nᵢ · i"]}
                rows={[
                  ...stats.perLevel.map((count, i) => ({ key: i, cells: [String(i + 1), String(count), String(count * (i + 1))] })),
                  { key: "total", highlighted: true, cells: ["LCI", String(stats.nodes), String(stats.lci)] },
                ]}
              />
              <StatGrid>
                <Stat label="LCI" value={String(stats.lci)} />
                <Stat label="LCI medio" value={(stats.lci / stats.nodes).toFixed(2).replace(".", ",")} />
                <Stat label="LCE" value={String(stats.lce)} />
                <Stat label="LCE medio" value={(stats.lce / stats.externalNodes).toFixed(2).replace(".", ",")} />
              </StatGrid>
              <DataTable
                caption={`Clasificación (${stats.externalNodes} nodos especiales con las ramas vacías)`}
                columns={["Tipo de árbol", "¿Lo es?"]}
                rows={[
                  { key: "full", cells: ["Lleno (n = 2ʰ − 1)", yesNo(stats.kinds.full)] },
                  { key: "complete", cells: ["Completo (último nivel a la izquierda)", yesNo(stats.kinds.complete)] },
                  { key: "degenerate", cells: ["Degenerado (como una lista)", yesNo(stats.kinds.degenerate)] },
                  { key: "ape", cells: ["Perfectamente equilibrado (nodos de los subárboles difieren como mucho en 1)", yesNo(stats.kinds.perfectlyBalanced)] },
                  { key: "avl", cells: ["AVL (alturas de los subárboles difieren como mucho en 1)", yesNo(stats.kinds.avl)] },
                  { key: "min", cells: ["De altura mínima", yesNo(stats.kinds.minimalHeight)] },
                ]}
              />
            </>
          )}
        </>
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}
