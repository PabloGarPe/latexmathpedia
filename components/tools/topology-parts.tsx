"use client"

import { Callout } from "@/components/tools/callout"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField, TextField } from "@/components/tools/fields"
import { ToolFigure } from "@/components/tools/tool-figure"
import { checkTopology, generate, latticeRows, MAX_POINTS, parseFamily, parsePoints, separation, setText, type SeparationId, type Space } from "@/lib/tools/topology/finite"

// Piezas comunes de las herramientas de espacios topológicos finitos: los campos de un espacio (conjunto y
// familia), la lista de conjuntos, la tabla de separación y el retículo de abiertos.

export type SpaceInput = { points: string[] | null; space: Space | null; exact: boolean; pointsError: string | null; familyError: string | null }

// Si la familia no es una topología se usa la que genera (`exact` es false y se avisa).
export function readSpace(pointsText: string, familyText: string, total = "X", max = MAX_POINTS): SpaceInput {
  const points = parsePoints(pointsText, max)
  if (!points.ok) return { points: null, space: null, exact: false, pointsError: points.error, familyError: null }
  const family = parseFamily(familyText, points.value, total)
  if (!family.ok) return { points: points.value, space: null, exact: false, pointsError: null, familyError: family.error }
  return { points: points.value, space: generate(points.value, family.value), exact: checkTopology(family.value, points.value.length).holds, pointsError: null, familyError: null }
}

export function SpaceFields({
  name = "X",
  pointsText,
  familyText,
  onPoints,
  onFamily,
  input,
  max = MAX_POINTS,
}: {
  name?: string
  pointsText: string
  familyText: string
  onPoints: (value: string) => void
  onFamily: (value: string) => void
  input: SpaceInput
  max?: number
}) {
  return (
    <>
      <TextField label={`Conjunto ${name}`} value={pointsText} onChange={onPoints} error={input.pointsError} hint={`Hasta ${max} puntos, separados por espacios.`} />
      <TextAreaField
        label={`Abiertos de ${name} (o una familia que los genere)`}
        value={familyText}
        onChange={onFamily}
        error={input.familyError}
        rows={3}
        hint={`Como ∅, ${name}, {a}, {c, d}.`}
      />
    </>
  )
}

export function GeneratedNotice({ name, input, total = name }: { name: string; input: SpaceInput; total?: string }) {
  if (input.exact || !input.space) return null
  const { space } = input
  return (
    <Callout tone="warning">
      La familia de {name} no es una topología. Se usa la que genera, con {space.opens.length} abiertos: {space.opens.length <= 24 ? space.opens.map((set) => setText(set, space.points, total)).join(", ") : "son demasiados para escribirlos aquí"}.
    </Callout>
  )
}

// Conjuntos en fila, uno por etiqueta.
export function SetList({ title, sets, points, total = "X", note, limit = 64 }: { title: string; sets: number[]; points: string[]; total?: string; note?: React.ReactNode; limit?: number }) {
  return (
    <section className="space-y-2 rounded-xl border bg-card p-4">
      <h2 className="text-sm font-semibold">
        {title} <span className="font-normal text-muted-foreground">({sets.length})</span>
      </h2>
      <ul className="flex flex-wrap gap-1.5">
        {sets.slice(0, limit).map((set) => (
          <li key={set} className="rounded-md border bg-muted/40 px-2 py-1 text-sm tabular-nums">
            {setText(set, points, total)}
          </li>
        ))}
        {sets.length > limit && <li className="px-2 py-1 text-sm text-muted-foreground">y {sets.length - limit} más</li>}
      </ul>
      {note && <p className="text-sm text-muted-foreground">{note}</p>}
    </section>
  )
}

export const SEPARATION_LABELS: Record<SeparationId, string> = {
  T0: "T₀",
  T1: "T₁",
  T2: "T₂ (Hausdorff)",
  regular: "Regular",
  normal: "Normal",
  T3: "T₃ (T₁ y regular)",
  T4: "T₄ (T₁ y normal)",
}

export function SeparationTable({ space }: { space: Space }) {
  const list = separation(space)
  const holds = (id: SeparationId) => list.find((item) => item.id === id)?.holds
  const name = (i: number) => space.points[i]
  const text = (set: number) => setText(set, space.points)
  return (
    <DataTable
      caption="Axiomas de separación (un espacio finito T₁ es siempre discreto)"
      columns={["Axioma", "¿Se cumple?", "Por qué no"]}
      rows={list.map((item) => ({
        key: item.id,
        cells: [
          SEPARATION_LABELS[item.id],
          item.holds ? "Sí" : "No",
          <span key="why" className="block min-w-48 text-left whitespace-normal">
            {item.holds
              ? "—"
              : item.id === "T0"
                ? `${name(item.points![0])} y ${name(item.points![1])} están en los mismos abiertos`
                : item.id === "T1"
                  ? `todo abierto con ${name(item.points![0])} contiene también a ${name(item.points![1])}`
                  : item.id === "T2"
                    ? `los menores abiertos de ${name(item.points![0])} y ${name(item.points![1])} se cortan`
                    : item.id === "regular"
                      ? `no se separan ${name(item.point!)} y el cerrado ${text(item.closed![0])}`
                      : item.id === "normal"
                        ? `no se separan los cerrados ${text(item.closed![0])} y ${text(item.closed![1])}`
                        : [!holds("T1") && "no es T₁", item.id === "T3" ? !holds("regular") && "no es regular" : !holds("normal") && "no es normal"].filter(Boolean).join(" y ")}
          </span>,
        ],
      }))}
    />
  )
}

const ROW = 52
const CHAR = 7

// Retículo de abiertos: ∅ abajo, X arriba y una línea de cada abierto a los que lo contienen sin otro en medio.
export function OpenSetsLattice({ space, total = "X" }: { space: Space; total?: string }) {
  const { opens, points } = space
  if (opens.length > 20) return null
  const label = (set: number) => setText(set, points, total)
  const { rows: levels, covers } = latticeRows(space)
  const need = Math.max(...levels.map((level) => level.reduce((sum, set) => sum + label(set).length * CHAR + 24, 0)))
  const height = levels.length * ROW
  return (
    <ToolFigure caption="Los abiertos ordenados por inclusión: cada línea va de un abierto al siguiente que lo contiene.">
      {({ width: available }) => {
        const width = Math.max(available, need)
        const at = new Map(levels.flatMap((level, row) => level.map((set, i) => [set, { x: ((i + 0.5) * width) / level.length, y: height - ROW / 2 - row * ROW }] as const)))
        return (
          <div className="overflow-x-auto">
            <svg width={width} height={height} role="img" aria-label={`Retículo de los ${opens.length} abiertos`}>
              {covers.map(([a, b]) => (
                <line key={`${a}-${b}`} x1={at.get(a)!.x} y1={at.get(a)!.y} x2={at.get(b)!.x} y2={at.get(b)!.y} className="stroke-border" strokeWidth={1.5} />
              ))}
              {opens.map((set) => {
                const { x, y } = at.get(set)!
                const w = label(set).length * CHAR + 14
                return (
                  <g key={set}>
                    <rect x={x - w / 2} y={y - 12} width={w} height={24} rx={6} className="fill-card stroke-border" />
                    <text x={x} y={y + 4} textAnchor="middle" className="fill-foreground text-[12px]">
                      {label(set)}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        )
      }}
    </ToolFigure>
  )
}

// Botones que rellenan los campos con un caso conocido.
export function ExampleButtons<T extends Record<string, string>>({ examples, onPick }: { examples: { label: string; values: T }[]; onPick: (values: T) => void }) {
  return (
    <div className="space-y-1.5">
      <div className="text-sm font-medium">Ejemplos</div>
      <div className="flex flex-wrap gap-1.5">
        {examples.map((example) => (
          <button key={example.label} type="button" onClick={() => onPick(example.values)} className="rounded-md border px-2 py-1 text-xs hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            {example.label}
          </button>
        ))}
      </div>
    </div>
  )
}
