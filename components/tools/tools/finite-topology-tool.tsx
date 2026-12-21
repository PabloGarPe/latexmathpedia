"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { ExampleButtons, OpenSetsLattice, SeparationTable, SetList } from "@/components/tools/topology-parts"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { checkBase, checkTopology, closedSets, complement, components, familyText, generate, MAX_POINTS, minimalBase, parseFamily, parsePoints, setText } from "@/lib/tools/topology/finite"

const KINDS = [
  { value: "topologia", label: "Una topología" },
  { value: "base", label: "Una base" },
  { value: "subbase", label: "Una subbase" },
] as const
type Kind = (typeof KINDS)[number]["value"]

const DEFAULTS = { x: "a b c d e", familia: "∅, X, {a, b, c}, {c, d, e}, {c}", tipo: "topologia" }

const EXAMPLES = [
  { label: "Falta una unión", values: { x: "a b c d e", familia: "∅, X, {a}, {c, d}, {a, c, d}, {c, d, e}", tipo: "topologia" } },
  { label: "Falta una intersección", values: { x: "1 2 3 4 5", familia: "∅, X, {1, 2}, {1, 2, 5}, {1, 3, 4}, {1, 2, 3, 4}", tipo: "topologia" } },
  { label: "Sierpinski", values: { x: "a b", familia: "∅, X, {a}", tipo: "topologia" } },
  { label: "No conexo", values: { x: "a b c d", familia: "{a}, {a, b}, {c}, {c, d}", tipo: "base" } },
  { label: "Discreta", values: { x: "a b c", familia: "{a}, {b}, {c}", tipo: "base" } },
]

export function FiniteTopologyTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const kind: Kind = KINDS.find((item) => item.value === values.tipo)?.value ?? "topologia"
  const points = useMemo(() => parsePoints(values.x), [values.x])
  const family = useMemo(() => (points.ok ? parseFamily(values.familia, points.value) : null), [points, values.familia])
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Conjunto X" value={values.x} onChange={(v) => setValue("x", v)} error={points.ok ? null : points.error} hint={`Hasta ${MAX_POINTS} puntos, separados por espacios.`} />
          <TextAreaField
            label="Familia de subconjuntos"
            value={values.familia}
            onChange={(v) => setValue("familia", v)}
            error={family && !family.ok ? family.error : null}
            rows={4}
            hint="Cada conjunto entre llaves: {a}, {c, d}. También valen ∅ y X."
          />
          <SelectField label="¿Qué quieres comprobar que es?" value={kind} onChange={(v) => setValue("tipo", v)} options={KINDS} />
          <ExampleButtons
            examples={EXAMPLES}
            onPick={(example) => {
              setValue("x", example.x)
              setValue("familia", example.familia)
              setValue("tipo", example.tipo)
            }}
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {points.ok && family?.ok ? <Results points={points.value} family={family.value} kind={kind} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ points, family, kind }: { points: string[]; family: number[]; kind: Kind }) {
  const n = points.length
  const space = useMemo(() => generate(points, family), [points, family])
  const topology = useMemo(() => checkTopology(family, n), [family, n])
  const base = useMemo(() => checkBase(family, n), [family, n])
  const text = (set: number) => setText(set, points)
  const covered = base.uncovered === 0
  const holds = kind === "topologia" ? topology.holds : kind === "base" ? base.holds : covered
  const parts = components(space)
  const connected = parts.length === 1
  const minimal = minimalBase(space)

  const axioms =
    kind === "topologia"
      ? [
          { key: "T1", cells: ["T1: ∅ y X están", topology.missing.length === 0 ? "Sí" : "No", topology.missing.length === 0 ? "—" : `falta ${topology.missing.map(text).join(" y ")}`] },
          { key: "T2", cells: ["T2: las uniones están", topology.union ? "No" : "Sí", topology.union ? `${text(topology.union.a)} ∪ ${text(topology.union.b)} = ${text(topology.union.result)}` : "—"] },
          {
            key: "T3",
            cells: ["T3: las intersecciones finitas están", topology.intersection ? "No" : "Sí", topology.intersection ? `${text(topology.intersection.a)} ∩ ${text(topology.intersection.b)} = ${text(topology.intersection.result)}` : "—"],
          },
        ]
      : kind === "base"
        ? [
            { key: "B1", cells: ["B1: todo punto está en algún B", covered ? "Sí" : "No", covered ? "—" : `nadie contiene a ${text(base.uncovered)}`] },
            {
              key: "B2",
              cells: [
                "B2: x ∈ B ⊆ B₁ ∩ B₂",
                base.failure ? "No" : "Sí",
                base.failure ? `con x = ${points[base.failure.point]}, no hay ningún B dentro de ${text(base.failure.a)} ∩ ${text(base.failure.b)} = ${text(base.failure.a & base.failure.b)}` : "—",
              ],
            },
          ]
        : [{ key: "S1", cells: ["S1: la unión de la familia es X", covered ? "Sí" : "No", covered ? "—" : `queda fuera ${text(base.uncovered)}`] }]

  const kindText = { topologia: "una topología", base: "base de una topología", subbase: "subbase de una topología" }[kind]
  return (
    <>
      <ResultCard
        statement={<p className="text-sm break-words">Familia: {family.length === 0 ? "vacía" : familyText(family, points)}</p>}
        label={`¿Es ${kindText} en X?`}
        value={holds ? "Sí" : "No"}
        detail={
          holds
            ? `${kind === "topologia" ? "Tiene" : "Genera una topología con"} ${space.opens.length} abiertos. El espacio ${connected ? "es conexo" : `no es conexo: tiene ${parts.length} componentes`}.`
            : `Falla ${axioms.filter((row) => row.cells[1] === "No").map((row) => row.key).join(" y ")}. Lo que sigue es para la topología que genera la familia, la menos fina que la contiene.`
        }
      />
      <DataTable
        caption={kind === "topologia" ? "Axiomas (en un conjunto finito basta mirar los abiertos de dos en dos)" : `Lo que tiene que cumplir una familia para ser ${kind}`}
        columns={["Axioma", "¿Se cumple?", "Contraejemplo"]}
        rows={axioms.map((row) => ({ key: row.key, cells: [...row.cells.slice(0, 2), <span key="why" className="block min-w-48 text-left whitespace-normal">{row.cells[2]}</span>] }))}
      />
      <SetList title={holds && kind === "topologia" ? "Abiertos" : "Abiertos de la topología generada"} sets={space.opens} points={points} />
      <OpenSetsLattice space={space} />
      <SetList title="Cerrados" sets={closedSets(space)} points={points} note="Son los complementarios de los abiertos." />
      <SetList
        title="Base mínima"
        sets={minimal}
        points={points}
        note={`Los menores abiertos de cada punto: ${points.map((point, i) => `U(${point}) = ${text(space.minimal[i])}`).join("; ")}. Cualquier otra base los contiene.`}
      />
      <StatGrid>
        <Stat label="Puntos" value={n} />
        <Stat label="Abiertos" value={space.opens.length} />
        <Stat label="Abiertos y cerrados a la vez" value={space.opens.filter((set) => space.opens.includes(complement(set, n))).length} />
        <Stat label="Componentes conexas" value={parts.length} />
      </StatGrid>
      <SeparationTable space={space} />
      <SetList
        title="Componentes conexas"
        sets={parts}
        points={points}
        note={
          connected
            ? "El espacio es conexo: ∅ y X son los únicos conjuntos abiertos y cerrados a la vez."
            : `Una desconexión es U = ${text(parts[0])}, V = ${text(complement(parts[0], n))}: abiertos, no vacíos, disjuntos y con unión X.`
        }
      />
      <Steps title="Cómo se hace a mano">
        <p>Para ver que una familia es una topología se comprueba que están ∅ y X y se hacen todas las uniones e intersecciones de dos en dos. Un solo resultado que no esté basta para descartarla.</p>
        <p>De una subbase se pasa a una base con las intersecciones finitas (y X, la de la familia vacía), y de una base a la topología con todas las uniones (y ∅, la vacía).</p>
        <p>En un espacio finito cada punto x tiene un menor abierto U(x), la intersección de todos los que lo contienen. Dos puntos se separan con abiertos disjuntos si y solo si U(x) ∩ U(y) = ∅.</p>
      </Steps>
    </>
  )
}
