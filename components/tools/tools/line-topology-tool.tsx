"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { LineSetFigure } from "@/components/tools/line-set-figure"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { ExampleButtons } from "@/components/tools/topology-parts"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import {
  boundary,
  closure,
  compactness,
  compareTopologies,
  connection,
  derived,
  exterior,
  interior,
  isClosed,
  isEmpty,
  isLine,
  isolated,
  isOpen,
  LINE_PROPERTIES,
  LINE_TOPOLOGIES,
  lineText,
  parseLineSet,
  type LineProperties,
  type LineSet,
  type LineTopology,
} from "@/lib/tools/topology/real-line"

const DEFAULTS = { a: "(0, 1] ∪ {3}", topologia: "usual" }
const OPTIONS = LINE_TOPOLOGIES.map((item) => ({ value: item.id, label: `${item.label}: ${item.base}` }))

const EXAMPLES = [
  { label: "[0, 1) en Sorgenfrey", values: { a: "[0, 1)", topologia: "sorgenfrey" } },
  { label: "Compacto en (r, ∞)", values: { a: "{50} ∪ (100, ∞)", topologia: "semirrectas" } },
  { label: "No compacto en (r, ∞)", values: { a: "(100, ∞)", topologia: "semirrectas" } },
  { label: "Finito en la cofinita", values: { a: "{1, 2, 3}", topologia: "cofinita" } },
  { label: "ℝ sin un punto", values: { a: "ℝ \\ {0}", topologia: "usual" } },
]

const yes = (holds: boolean) => (holds ? "Sí" : "No")
const status = (open: boolean, closed: boolean) => (open && closed ? "abierto y cerrado" : open ? "abierto" : closed ? "cerrado" : "ni abierto ni cerrado")

export function LineTopologyTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const topology = LINE_TOPOLOGIES.find((item) => item.id === values.topologia)?.id ?? "usual"
  const set = useMemo(() => parseLineSet(values.a), [values.a])
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Conjunto A ⊆ ℝ" value={values.a} onChange={(v) => setValue("a", v)} error={set.ok ? null : set.error} hint="Intervalos y puntos unidos con ∪ (o U): (0, 1] U {3} U [4, inf). También ℝ \ {0} (o R \ {0})." />
          <SelectField label="Topología" value={topology} onChange={(v) => setValue("topologia", v)} options={OPTIONS} />
          <ExampleButtons
            examples={EXAMPLES}
            onPick={(example) => {
              setValue("a", example.a)
              setValue("topologia", example.topologia)
            }}
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {set.ok ? <Results set={set.value} topology={topology} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

const PROPERTIES: [keyof LineProperties, string][] = [
  ["t0", "T₀"],
  ["t1", "T₁"],
  ["t2", "T₂"],
  ["separable", "Separable"],
  ["first", "1.º num."],
  ["second", "2.º num."],
  ["connected", "Conexo"],
  ["compact", "Compacto"],
  ["lindelof", "Lindelöf"],
]
// «Más fina» es más abiertos.
const RELATION = { "=": "la misma", "⊊": "es más fina que esta", "⊋": "es menos fina que esta", "—": "no comparables" }

function Results({ set, topology }: { set: LineSet; topology: LineTopology }) {
  const info = LINE_TOPOLOGIES.find((item) => item.id === topology)!
  const operators = [
    { name: "Interior, Int(A)", short: "Int(A)", set: interior(set, topology) },
    { name: "Clausura, cl(A)", short: "cl(A)", set: closure(set, topology) },
    { name: "Frontera, Fr(A)", short: "Fr(A)", set: boundary(set, topology) },
    { name: "Derivado, A′", short: "A′", set: derived(set, topology) },
    { name: "Aislados, Ais(A)", short: "Ais(A)", set: isolated(set, topology) },
    { name: "Exterior, Ext(A)", short: "Ext(A)", set: exterior(set, topology) },
  ]
  const empty = isEmpty(set)
  const compact = compactness(set, topology)
  const connected = empty ? null : connection(set, topology)
  const dense = isLine(operators[1].set)
  return (
    <>
      <ResultCard
        statement={<p className="text-sm">{topology === "indiscreta" ? "Topología indiscreta: los únicos abiertos son ∅ y ℝ" : topology === "cofinita" ? "Topología cofinita: los abiertos no vacíos son ℝ sin un conjunto finito" : `Topología ${info.name}, generada por los ${info.base}`}</p>}
        label={`A = ${lineText(set)} es`}
        value={status(isOpen(set, topology), isClosed(set, topology))}
        detail={`${compact.holds ? "Es compacto" : "No es compacto"}${connected ? (connected.holds ? " y es conexo" : " y no es conexo") : ""}. ${dense ? "Es denso en ℝ." : "No es denso en ℝ."}`}
      />
      <LineSetFigure rows={[{ label: "A", set }, ...operators.slice(0, 4).map((item) => ({ label: item.short, set: item.set }))]} caption="A y sus conjuntos destacados: extremo relleno, incluido; hueco, excluido; con flecha, sigue hasta el infinito." />
      <DataTable caption="Conjuntos destacados de A" columns={["Conjunto", "Resultado"]} rows={operators.map((item) => ({ key: item.name, cells: [item.name, <span key="v" className="block whitespace-normal">{lineText(item.set)}</span>] }))} />
      <DataTable
        caption="Compacidad y conexión de A"
        columns={["Propiedad", "¿Se cumple?", "Por qué"]}
        rows={[
          { key: "compact", cells: ["Compacto", yes(compact.holds), <Why key="w">{compact.reason}</Why>] },
          ...(connected
            ? [
                {
                  key: "connected",
                  cells: [
                    "Conexo",
                    yes(connected.holds),
                    <Why key="w">
                      {connected.reason}
                      {connected.separation && ` Una desconexión: U = ${lineText(connected.separation[0])}, V = ${lineText(connected.separation[1])}.`}
                    </Why>,
                  ],
                },
                { key: "components", cells: ["Componentes conexas", connected.components, ""] },
              ]
            : []),
        ]}
      />
      <DataTable
        caption="El mismo conjunto A con las demás topologías"
        columns={["Topología", "A es", "Int(A)", "cl(A)", "Compacto", "Conexo"]}
        rows={LINE_TOPOLOGIES.map((item) => ({
          key: item.id,
          highlighted: item.id === topology,
          cells: [item.label, <Whole key="s">{status(isOpen(set, item.id), isClosed(set, item.id))}</Whole>, <Whole key="i">{lineText(interior(set, item.id))}</Whole>, <Whole key="c">{lineText(closure(set, item.id))}</Whole>, yes(compactness(set, item.id).holds), empty ? "—" : yes(connection(set, item.id).holds)],
        }))}
      />
      <DataTable
        caption={`Comparación con la topología ${info.name} y propiedades del espacio (ℝ, τ)`}
        columns={["Topología", "Frente a la elegida", ...PROPERTIES.map(([, label]) => label)]}
        rows={LINE_TOPOLOGIES.map((item) => ({
          key: item.id,
          highlighted: item.id === topology,
          cells: [item.label, RELATION[compareTopologies(topology, item.id)], ...PROPERTIES.map(([key]) => yes(LINE_PROPERTIES[item.id][key]))],
        }))}
      />
      <Steps title="Cómo se hace a mano">
        <p>Se mira cada extremo de A y un punto cualquiera de cada tramo, y se pregunta qué abiertos básicos contienen a ese punto. En la usual son los (x − ε, x + ε); en la de Sorgenfrey, los [x, x + ε), que no ven lo que hay a la izquierda.</p>
        <p>x está en el interior si alguno de esos abiertos cabe en A, y en la clausura si todos cortan a A.</p>
        <p>Una topología es más fina que otra si todo abierto básico de la segunda es abierto en la primera. Al pasar a una más fina crece el interior y mengua la clausura, y es más difícil ser compacto o conexo.</p>
      </Steps>
    </>
  )
}

const Why = ({ children }: { children: React.ReactNode }) => <span className="block min-w-56 text-left whitespace-normal">{children}</span>
const Whole = ({ children }: { children: React.ReactNode }) => <span className="whitespace-nowrap">{children}</span>
