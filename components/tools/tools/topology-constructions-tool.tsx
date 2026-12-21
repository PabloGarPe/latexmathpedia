"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { GeneratedNotice, OpenSetsLattice, readSpace, SeparationTable, SetList, SpaceFields } from "@/components/tools/topology-parts"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import {
  components,
  finalTopology,
  initialTopology,
  isOpen,
  minimalBase,
  parseMap,
  parsePartition,
  parsePoints,
  parseSubset,
  preimage,
  product,
  quotient,
  saturation,
  setText,
  subspace,
  sum,
  type Parsed,
  type Space,
} from "@/lib/tools/topology/finite"

const KINDS = [
  { value: "cociente", label: "Cociente por una relación, X/R" },
  { value: "producto", label: "Producto, X × Y" },
  { value: "suma", label: "Suma (unión disjunta), X ⊔ Y" },
  { value: "subespacio", label: "Subespacio A ⊆ X" },
  { value: "inicial", label: "Inicial (débil) por f: X → Y" },
  { value: "final", label: "Final (fuerte) por f: X → Y" },
] as const
type Kind = (typeof KINDS)[number]["value"]

const DEFAULTS = {
  modo: "cociente",
  x: "a b c d e",
  tx: "∅, X, {a, b, c}, {a, b, c, d}, {d}",
  r: "{a, b, c}, {d, e}",
  w: "{a, d}",
  a: "{a, d, e}",
  y: "1 2",
  ty: "∅, Y, {1}",
  f: "a→1, b→1, c→1, d→2, e→2",
}
const PRODUCT_LIMIT = 12

type Built = { space: Space; name: string; total: string; summary: string }

export function TopologyConstructionsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const kind: Kind = KINDS.find((item) => item.value === values.modo)?.value ?? "cociente"
  const x = useMemo(() => readSpace(values.x, values.tx), [values.x, values.tx])
  const y = useMemo(() => readSpace(values.y, values.ty, "Y"), [values.y, values.ty])
  const needsX = kind !== "inicial"
  const needsY = kind === "producto" || kind === "suma" || kind === "inicial"
  const needsMap = kind === "inicial" || kind === "final"

  const partition = useMemo(() => (x.points ? parsePartition(values.r, x.points) : null), [x.points, values.r])
  const subset = useMemo(() => (x.points ? parseSubset(values.a, x.points) : null), [x.points, values.a])
  const saturated = useMemo(() => (x.points ? parseSubset(values.w, x.points) : null), [x.points, values.w])
  const map = useMemo(() => (x.points && y.points ? parseMap(values.f, x.points, y.points) : null), [x.points, y.points, values.f])
  const target = parsePoints(values.y)

  const pairError = useMemo(() => {
    if (!x.points || !y.points) return null
    if (kind === "producto" && x.points.length * y.points.length > PRODUCT_LIMIT) return `X × Y tendría ${x.points.length * y.points.length} puntos; el máximo es ${PRODUCT_LIMIT}. Quita puntos de X o de Y.`
    if (kind === "suma" && x.points.length + y.points.length > PRODUCT_LIMIT) return `X ⊔ Y tendría ${x.points.length + y.points.length} puntos; el máximo es ${PRODUCT_LIMIT}.`
    const common = kind === "suma" ? x.points.find((point) => y.points!.includes(point)) : undefined
    return common ? `X e Y tienen que ser disjuntos, y los dos tienen el punto «${common}».` : null
  }, [kind, x.points, y.points])

  const errorOf = <T,>(parsed: Parsed<T> | null) => (parsed && !parsed.ok ? parsed.error : null)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Construcción" value={kind} onChange={(v) => setValue("modo", v)} options={KINDS} />
          {needsX ? (
            <SpaceFields pointsText={values.x} familyText={values.tx} onPoints={(v) => setValue("x", v)} onFamily={(v) => setValue("tx", v)} input={x} />
          ) : (
            <TextField label="Conjunto X (sin topología)" value={values.x} onChange={(v) => setValue("x", v)} error={x.pointsError} />
          )}
          {needsY && <SpaceFields name="Y" pointsText={values.y} familyText={values.ty} onPoints={(v) => setValue("y", v)} onFamily={(v) => setValue("ty", v)} input={y} />}
          {kind === "final" && <TextField label="Conjunto Y (sin topología)" value={values.y} onChange={(v) => setValue("y", v)} error={target.ok ? null : target.error} />}
          {needsMap && <TextField label="Aplicación f: X → Y" value={values.f} onChange={(v) => setValue("f", v)} error={errorOf(map)} hint="Como a→1, b→2 (o a->1)." />}
          {kind === "cociente" && (
            <>
              <TextField label="Clases de R" value={values.r} onChange={(v) => setValue("r", v)} error={errorOf(partition)} hint="Como {a, b, c}, {d, e}. Los puntos que no pongas forman su propia clase." />
              <TextField label="Conjunto W para saturar" value={values.w} onChange={(v) => setValue("w", v)} error={errorOf(saturated)} />
            </>
          )}
          {kind === "subespacio" && <TextField label="Subconjunto A" value={values.a} onChange={(v) => setValue("a", v)} error={subset?.ok && subset.value === 0 ? "A no puede ser vacío." : errorOf(subset)} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {needsX && <GeneratedNotice name="X" input={x} />}
      {needsY && <GeneratedNotice name="Y" input={y} />}
      {pairError ? (
        <InvalidNotice>{pairError}</InvalidNotice>
      ) : kind === "cociente" ? (
        x.space && partition?.ok && saturated?.ok ? <QuotientResults space={x.space} partition={partition.value} w={saturated.value} /> : <InvalidNotice />
      ) : kind === "producto" ? (
        x.space && y.space ? <PairResults x={x.space} y={y.space} kind="producto" /> : <InvalidNotice />
      ) : kind === "suma" ? (
        x.space && y.space ? <PairResults x={x.space} y={y.space} kind="suma" /> : <InvalidNotice />
      ) : kind === "subespacio" ? (
        x.space && subset?.ok && subset.value ? <SubspaceResults space={x.space} set={subset.value} /> : <InvalidNotice />
      ) : kind === "inicial" ? (
        x.points && y.space && map?.ok ? <InitialResults points={x.points} target={y.space} map={map.value} /> : <InvalidNotice />
      ) : x.space && y.points && map?.ok ? (
        <FinalResults space={x.space} points={y.points} map={map.value} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function SpaceResults({ built, children, detail }: { built: Built; children?: React.ReactNode; detail: string }) {
  const { space, name, total, summary } = built
  const parts = components(space).length
  return (
    <>
      <ResultCard label={summary} value={`${space.opens.length} abiertos`} detail={detail} />
      <SetList title={`Abiertos de ${name}`} sets={space.opens} points={space.points} total={total} limit={40} />
      {children}
      <OpenSetsLattice space={space} total={total} />
      <SetList title={`Base mínima de ${name}`} sets={minimalBase(space)} points={space.points} total={total} />
      <StatGrid>
        <Stat label="Puntos" value={space.points.length} />
        <Stat label="Abiertos" value={space.opens.length} />
        <Stat label="Componentes conexas" value={parts} />
      </StatGrid>
      {space.points.length <= 7 && <SeparationTable space={space} />}
    </>
  )
}

function QuotientResults({ space, partition, w }: { space: Space; partition: number[]; w: number }) {
  const { space: result, saturatedOpens } = useMemo(() => quotient(space, partition), [space, partition])
  const text = (set: number) => setText(set, space.points)
  const full = saturation(partition, w)
  return (
    <>
      <SpaceResults
        built={{ space: result, name: "X/R", total: "X/R", summary: "La topología cociente de X/R tiene" }}
        detail={`Uno por cada abierto saturado de X. Las clases son ${partition.map((block, i) => `${result.points[i]} = ${setText(block, space.points, "")}`).join(", ")}.`}
      >
        <DataTable
          caption="Los abiertos de X y su saturación R[U] = p⁻¹(p(U)): los saturados son los que bajan al cociente"
          columns={["U abierto de X", "R[U]", "¿Saturado?"]}
          rows={space.opens.map((set) => ({ key: set, highlighted: saturatedOpens.includes(set), cells: [text(set), text(saturation(partition, set)), saturatedOpens.includes(set) ? "Sí" : "No"] }))}
        />
        <DataTable
          caption="Saturación del conjunto W"
          columns={["W", "p(W)", "R[W]", "¿Saturado?"]}
          rows={[{ key: "w", cells: [text(w), partition.map((block, i) => (block & w ? result.points[i] : null)).filter(Boolean).join(", ") || "∅", text(full), full === w ? "Sí" : "No"] }]}
        />
      </SpaceResults>
      <Steps title="Cómo se hace a mano">
        <p>Un conjunto V de clases es abierto en X/R si su preimagen p⁻¹(V), la unión de esas clases, es abierta en X. Así que se recorren los abiertos de X y se guardan los que son unión de clases completas: los saturados.</p>
        <p>La cociente es la topología más fina de X/R que hace continua a la proyección p. Compacidad y conexión pasan al cociente; T₀, T₁ y T₂, en general, no.</p>
      </Steps>
    </>
  )
}

function PairResults({ x, y, kind }: { x: Space; y: Space; kind: "producto" | "suma" }) {
  const isProduct = kind === "producto"
  const space = useMemo(() => (isProduct ? product(x, y) : sum(x, y)), [x, y, isProduct])
  const name = isProduct ? "X × Y" : "X ⊔ Y"
  return (
    <>
      <SpaceResults
        built={{ space, name, total: name, summary: isProduct ? "La topología producto de X × Y tiene" : "La topología suma de X ⊔ Y tiene" }}
        detail={
          isProduct
            ? `Las uniones de cajas U × V. Hay ${new Set(x.opens.flatMap((u) => y.opens.map((v) => (u && v ? `${u},${v}` : "0")))).size} cajas distintas.`
            : `Cada abierto es U ∪ V con U abierto de X y V abierto de Y: ${x.opens.length} · ${y.opens.length} = ${space.opens.length}.`
        }
      />
      <Steps title="Cómo se hace a mano">
        {isProduct ? (
          <>
            <p>Una base de la topología producto la forman los U × V con U abierto de X y V abierto de Y. Los demás abiertos son uniones de cajas y no tienen por qué ser una caja.</p>
            <p>El menor abierto que contiene a (x, y) es U(x) × U(y). El producto es conexo si y solo si lo son X e Y: hay {components(x).length} · {components(y).length} = {components(space).length} componentes.</p>
            <p>Con una cantidad finita de factores, la topología producto y la de cajas son la misma.</p>
          </>
        ) : (
          <p>W ⊆ X ⊔ Y es abierto si W ∩ X es abierto en X y W ∩ Y lo es en Y. X e Y quedan abiertos y cerrados a la vez, así que la suma nunca es conexa.</p>
        )}
      </Steps>
    </>
  )
}

function SubspaceResults({ space, set }: { space: Space; set: number }) {
  const sub = useMemo(() => subspace(space, set), [space, set])
  const text = (value: number) => setText(value, space.points)
  return (
    <>
      <SpaceResults
        built={{ space: sub, name: "A", total: "A", summary: `La topología inducida en A = ${text(set)} tiene` }}
        detail={isOpen(space, set) ? "A es abierto en X, así que los abiertos de A son los abiertos de X contenidos en A." : "A no es abierto en X: hay abiertos de A que no lo son en X."}
      >
        <DataTable
          caption="La traza de cada abierto de X"
          columns={["U abierto de X", "U ∩ A", "¿U ∩ A abierto en X?"]}
          rows={space.opens.map((open) => ({ key: open, cells: [text(open), setText(open & set, space.points, ""), isOpen(space, open & set) ? "Sí" : "No"] }))}
        />
      </SpaceResults>
      <Steps title="Cómo se hace a mano">
        <p>Se corta cada abierto de X con A y se quitan los repetidos. Con los cerrados pasa lo mismo: los cerrados de A son los C ∩ A con C cerrado de X.</p>
      </Steps>
    </>
  )
}

function InitialResults({ points, target, map }: { points: string[]; target: Space; map: number[] }) {
  const { space, subbase } = useMemo(() => initialTopology(points, [{ map, target }]), [points, target, map])
  return (
    <>
      <SpaceResults built={{ space, name: "X", total: "X", summary: "La topología inicial de X por f tiene" }} detail="Es la menos fina que hace continua a f.">
        <DataTable
          caption="Preimágenes de los abiertos de Y (con una sola aplicación ya forman la topología)"
          columns={["V abierto de Y", "f⁻¹(V)"]}
          rows={target.opens.map((set) => ({ key: set, cells: [setText(set, target.points, "Y"), setText(preimage(map, set), points)] }))}
        />
      </SpaceResults>
      <Steps title="Cómo se hace a mano">
        <p>Se calculan las preimágenes de los abiertos de Y: aquí salen {subbase.length} distintas. Con varias aplicaciones, la unión de todas las preimágenes es solo una subbase, y hay que hacer intersecciones finitas y uniones. El producto es el caso de las proyecciones, y el subespacio, el de la inclusión.</p>
      </Steps>
    </>
  )
}

function FinalResults({ space, points, map }: { space: Space; points: string[]; map: number[] }) {
  const result = useMemo(() => finalTopology(space, points, map), [space, points, map])
  const all = Array.from({ length: 1 << points.length }, (_, set) => set)
  return (
    <>
      <SpaceResults built={{ space: result, name: "Y", total: "Y", summary: "La topología final de Y por f tiene" }} detail="Es la más fina que hace continua a f.">
        <DataTable
          caption="Qué subconjuntos de Y son abiertos: los que tienen preimagen abierta en X"
          columns={["V ⊆ Y", "f⁻¹(V)", "¿Abierto?"]}
          rows={all.map((set) => ({ key: set, highlighted: isOpen(result, set), cells: [setText(set, points, "Y"), setText(preimage(map, set), space.points), isOpen(result, set) ? "Sí" : "No"] }))}
        />
      </SpaceResults>
      <Steps title="Cómo se hace a mano">
        <p>Se prueba cada subconjunto V de Y: es abierto si f⁻¹(V) es abierto en X. Los puntos de Y que no son imagen de nadie quedan aislados, porque su preimagen es ∅. Si f es suprayectiva, es la topología cociente por la relación x ~ x′ si f(x) = f(x′).</p>
      </Steps>
    </>
  )
}
