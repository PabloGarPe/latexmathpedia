"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { GeneratedNotice, readSpace, SetList, SpaceFields } from "@/components/tools/topology-parts"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { boundary, closure, components, derived, exterior, full, has, interior, isClosed, isolated, isOpen, neighbourhoods, parseSubset, setText, subspace, type Space } from "@/lib/tools/topology/finite"

const DEFAULTS = { x: "a b c d e", familia: "∅, X, {a, b, c}, {c, d, e}, {c}", a: "{a, d, e}", punto: "a" }

export function TopologicalSetsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const input = useMemo(() => readSpace(values.x, values.familia), [values.x, values.familia])
  const subset = useMemo(() => (input.points ? parseSubset(values.a, input.points) : null), [input.points, values.a])
  const options = (input.points ?? []).map((point) => ({ value: point, label: point }))
  const index = Math.max(0, input.points?.indexOf(values.punto) ?? 0)
  return (
    <ToolLayout
      inputs={
        <>
          <SpaceFields pointsText={values.x} familyText={values.familia} onPoints={(v) => setValue("x", v)} onFamily={(v) => setValue("familia", v)} input={input} />
          <TextField label="Subconjunto A" value={values.a} onChange={(v) => setValue("a", v)} error={subset && !subset.ok ? subset.error : null} hint="Como {a, d, e}." />
          {options.length > 0 && <SelectField label="Entornos del punto" value={input.points![index]} onChange={(v) => setValue("punto", v)} options={options} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      <GeneratedNotice name="X" input={input} />
      {input.space && subset?.ok ? <Results space={input.space} set={subset.value} point={index} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ space, set, point }: { space: Space; set: number; point: number }) {
  const { points } = space
  const text = (value: number) => setText(value, points)
  const open = isOpen(space, set)
  const closed = isClosed(space, set)
  const cl = closure(space, set)
  const int = interior(space, set)
  const parts = components(space, set)
  const sub = set ? subspace(space, set) : null
  const near = neighbourhoods(space, point)
  const mark = (value: number, x: number) => (has(value, x) ? "✓" : "·")
  const sets = [int, cl, boundary(space, set), derived(space, set), isolated(space, set), exterior(space, set)]
  return (
    <>
      <ResultCard
        label={`A = ${text(set)} es`}
        value={open && closed ? "abierto y cerrado" : open ? "abierto" : closed ? "cerrado" : "ni abierto ni cerrado"}
        detail={`Int(A) = ${text(int)} y la clausura de A es ${text(cl)}. ${cl === full(points.length) ? "A es denso en X." : "A no es denso en X."}`}
      />
      <DataTable
        caption="Conjuntos destacados de A"
        columns={["Conjunto", "Resultado", "Qué puntos son"]}
        rows={[
          ["Interior, Int(A)", sets[0], "tienen un abierto dentro de A"],
          ["Clausura, cl(A)", sets[1], "todo abierto suyo corta a A"],
          ["Frontera, Fr(A)", sets[2], "todo abierto suyo corta a A y a X ∖ A"],
          ["Derivado, A′", sets[3], "todo abierto suyo corta a A en otro punto"],
          ["Aislados, Ais(A)", sets[4], "son de A y algún abierto solo corta a A en ellos"],
          ["Exterior, Ext(A)", sets[5], "tienen un abierto dentro de X ∖ A"],
        ].map(([name, value, why]) => ({ key: String(name), cells: [name, <span key="v" className="font-medium">{text(value as number)}</span>, <span key="w" className="block min-w-44 text-left whitespace-normal">{why}</span>] }))}
      />
      <DataTable
        caption="Punto a punto: basta mirar U(x), el menor abierto que contiene a x"
        columns={["x", "U(x)", "U(x) ∩ A", "Int", "cl", "Fr", "A′", "Ais", "Ext"]}
        rows={points.map((name, x) => ({ key: name, highlighted: has(set, x), cells: [name, text(space.minimal[x]), text(space.minimal[x] & set), ...sets.map((value) => mark(value, x))] }))}
      />
      {sub && (
        <SetList
          title="Topología inducida en A"
          sets={sub.opens}
          points={sub.points}
          total="A"
          note={parts.length === 1 ? "A es conexo: ninguna pareja de abiertos lo parte en dos." : `A no es conexo. Sus componentes son ${parts.map(text).join(" y ")}.`}
        />
      )}
      <SetList title={`Entornos de ${points[point]}`} sets={near} points={points} note={`Son los conjuntos que contienen a U(${points[point]}) = ${text(space.minimal[point])}, que por sí solo ya es una base local.`} />
      <StatGrid>
        <Stat label="¿Abierto?" value={open ? "Sí" : "No"} />
        <Stat label="¿Cerrado?" value={closed ? "Sí" : "No"} />
        <Stat label="¿Denso?" value={cl === full(points.length) ? "Sí" : "No"} />
        <Stat label="¿Conexo?" value={set === 0 ? "—" : parts.length === 1 ? "Sí" : "No"} />
      </StatGrid>
      <Steps title="Cómo se hace a mano">
        <p>El interior es la unión de los abiertos contenidos en A y la clausura, la intersección de los cerrados que lo contienen. La frontera es lo que queda al quitar el interior a la clausura.</p>
        <p>Para el derivado hay que mirar punto a punto: x está en A′ si todo abierto que lo contiene corta a A en algún punto distinto de x. Siempre se cumple que cl(A) = A ∪ A′.</p>
        <p>A es abierto si coincide con su interior, y cerrado si coincide con su clausura. Un conjunto puede ser las dos cosas o ninguna.</p>
      </Steps>
    </>
  )
}
