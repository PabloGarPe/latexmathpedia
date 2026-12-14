"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextField } from "@/components/tools/fields"
import { GraphDrawing } from "@/components/tools/graph-drawing"
import { GraphFields, useGraph } from "@/components/tools/graph-fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { inorder, isBinary, levelOrder, postorder, preorder, rootedTree, treeMeasures, type RootedTree } from "@/lib/tools/discrete/tree-traversal"

const NUMBERING = [
  { value: "ninguno", label: "Sin numerar" },
  { value: "pre", label: "Preorden" },
  { value: "in", label: "Inorden" },
  { value: "post", label: "Postorden" },
  { value: "niveles", label: "Por niveles" },
] as const

const SINGLE = [
  { value: "left", label: "A la izquierda" },
  { value: "right", label: "A la derecha" },
] as const

type Numbering = (typeof NUMBERING)[number]["value"]

const DEFAULTS = { grafo: "A-B\nA-C\nB-D\nB-E\nC-F\nE-G", formato: "aristas", dirigido: "no", raiz: "A", numerar: "pre", unico: "left" }

export function TreeTraversalTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const graph = useGraph(values)
  const tree = useMemo(() => (graph.ok ? rootedTree(graph.value, values.raiz) : null), [graph, values.raiz])
  const numbering: Numbering = NUMBERING.some((item) => item.value === values.numerar) ? (values.numerar as Numbering) : "pre"
  return (
    <ToolLayout
      inputs={
        <>
          <GraphFields values={values} setValue={setValue} error={graph.ok ? null : graph.error} rows={7} />
          <TextField
            label="Raíz"
            value={values.raiz}
            onChange={(v) => setValue("raiz", v)}
            hint="Si no la escribes, es el primer nodo. En un árbol dirigido las aristas van del padre al hijo."
            error={graph.ok && tree && !tree.ok ? tree.error : null}
          />
          <SelectField label="Numerar los nodos del dibujo según" value={numbering} onChange={(v) => setValue("numerar", v)} options={NUMBERING} />
          <SelectField
            label="Inorden: un hijo único va"
            value={values.unico === "right" ? "right" : "left"}
            onChange={(v) => setValue("unico", v)}
            options={SINGLE}
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {graph.ok && tree?.ok ? <Results tree={tree.value} numbering={numbering} single={values.unico === "right" ? "right" : "left"} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ tree, numbering, single }: { tree: RootedTree; numbering: Numbering; single: "left" | "right" }) {
  const binary = isBinary(tree)
  const measures = useMemo(() => treeMeasures(tree), [tree])
  const orders = useMemo(
    () => ({
      pre: preorder(tree),
      in: binary ? inorder(tree, single) : null,
      post: postorder(tree),
      niveles: levelOrder(tree),
    }),
    [tree, binary, single],
  )
  const text = (order: number[] | null) => (order ? order.map((i) => tree.names[i]).join(", ") : "—")
  const numbers = numbering === "ninguno" ? null : orders[numbering]
  const position = (node: number, order: number[] | null) => (order ? order.indexOf(node) + 1 : "—")

  // El árbol se dibuja con aristas del padre al hijo, aunque se haya escrito sin dirección.
  const nodes = tree.names.map((name, i) => ({ id: name, label: numbers ? `${name} (${numbers.indexOf(i) + 1})` : name, highlighted: i === tree.root }))
  const edges = tree.parent.flatMap((parent, child) => (parent >= 0 ? [{ from: tree.names[parent], to: tree.names[child] }] : []))

  return (
    <>
      <ResultCard
        label="Preorden (raíz, hijos de izquierda a derecha)"
        value={<span className="font-mono text-xl break-words">{text(orders.pre)}</span>}
        detail={`Raíz ${tree.names[tree.root]}; los hijos se ordenan según aparecen las aristas.`}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          [
            "Inorden",
            orders.in,
            binary
              ? "Subárbol izquierdo, nodo, subárbol derecho."
              : "Solo está definido para árboles binarios (como mucho dos hijos por nodo): aquí algún nodo tiene más.",
          ],
          ["Postorden", orders.post, "Hijos de izquierda a derecha y, al final, el nodo."],
          ["Por niveles (anchura)", orders.niveles, "De arriba abajo y de izquierda a derecha."],
        ].map(([title, order, note]) => (
          <div key={title as string} className="rounded-xl border bg-card p-4">
            <h2 className="text-sm font-semibold">{title as string}</h2>
            <p className="mt-1 font-mono text-base break-words">{text(order as number[] | null)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{note as string}</p>
          </div>
        ))}
      </div>
      <StatGrid>
        <Stat label="Nodos" value={tree.names.length} />
        <Stat label="Altura" value={measures.height} />
        <Stat label="Hojas" value={measures.leaves.length} />
        <Stat label="Máximo de hijos" value={measures.maxChildren} />
        <Stat label="Binario" value={binary ? "sí" : "no"} />
      </StatGrid>
      <GraphDrawing
        nodes={nodes}
        edges={edges}
        directed={false}
        layout="tree"
        label="Árbol"
        caption={
          numbering === "ninguno"
            ? "Árbol con la raíz resaltada."
            : `Entre paréntesis, el lugar de cada nodo en el recorrido en ${NUMBERING.find((item) => item.value === numbering)?.label.toLowerCase()}.`
        }
      />
      <DataTable
        caption="Cada nodo con su padre, su profundidad (la raíz tiene 0), sus hijos y su lugar en cada recorrido."
        columns={["Nodo", "Padre", "Prof.", "Hijos", "Pre", "In", "Post", "Niveles"]}
        rows={tree.names.map((name, i) => ({
          key: i,
          highlighted: i === tree.root,
          cells: [
            name,
            tree.parent[i] < 0 ? "—" : tree.names[tree.parent[i]],
            tree.depth[i],
            tree.children[i].length === 0 ? "hoja" : tree.children[i].map((child) => tree.names[child]).join(", "),
            position(i, orders.pre),
            position(i, orders.in),
            position(i, orders.post),
            position(i, orders.niveles),
          ],
        }))}
      />
      <Steps title="Cómo se hace a mano">
        <p>
          Los tres recorridos en profundidad son recursivos y solo cambia cuándo se visita la raíz del subárbol: <strong>preorden</strong> antes que los hijos,{" "}
          <strong>inorden</strong> entre el hijo izquierdo y el derecho (solo binarios) y <strong>postorden</strong> después de todos. El recorrido{" "}
          <strong>por niveles</strong> usa una cola: se visita la raíz, se encolan sus hijos y se repite.
        </p>
        <p>Un árbol de n nodos tiene n − 1 aristas, está conectado y no tiene ciclos. La altura es la mayor profundidad y las hojas son los nodos sin hijos.</p>
      </Steps>
    </>
  )
}
