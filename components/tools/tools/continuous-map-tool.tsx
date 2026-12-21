"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { ExampleButtons, GeneratedNotice, readSpace, SEPARATION_LABELS, SpaceFields } from "@/components/tools/topology-parts"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { analyseMap, components, has, homeomorphisms, image, isOpen, parseMap, preimage, separation, setText, size, type Space } from "@/lib/tools/topology/finite"

const DEFAULTS = { x: "a b c", tx: "∅, X, {a}, {a, b}", y: "1 2 3", ty: "∅, Y, {1}, {1, 2}", f: "a→1, b→3, c→2" }

const EXAMPLES = [
  { label: "Homeomorfismo", values: { ...DEFAULTS, f: "a→1, b→2, c→3" } },
  { label: "Biyectiva y continua, sin inversa continua", values: { x: "a b", tx: "{a}, {b}", y: "1 2", ty: "∅, Y, {1}", f: "a→1, b→2" } },
  { label: "Identificación", values: { x: "a b c", tx: "∅, X, {a, b}, {c}", y: "1 2", ty: "{1}, {2}", f: "a→1, b→1, c→2" } },
  { label: "Embebimiento", values: { x: "a b", tx: "∅, X, {a}", y: "1 2 3", ty: "∅, Y, {1}, {1, 2}", f: "a→1, b→2" } },
]

export function ContinuousMapTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const x = useMemo(() => readSpace(values.x, values.tx), [values.x, values.tx])
  const y = useMemo(() => readSpace(values.y, values.ty, "Y"), [values.y, values.ty])
  const map = useMemo(() => (x.points && y.points ? parseMap(values.f, x.points, y.points) : null), [x.points, y.points, values.f])
  return (
    <ToolLayout
      inputs={
        <>
          <SpaceFields pointsText={values.x} familyText={values.tx} onPoints={(v) => setValue("x", v)} onFamily={(v) => setValue("tx", v)} input={x} />
          <SpaceFields name="Y" pointsText={values.y} familyText={values.ty} onPoints={(v) => setValue("y", v)} onFamily={(v) => setValue("ty", v)} input={y} />
          <TextField label="Aplicación f: X → Y" value={values.f} onChange={(v) => setValue("f", v)} error={map && !map.ok ? map.error : null} hint="La imagen de cada punto: a→1, b→2 (o a->1)." />
          <ExampleButtons examples={EXAMPLES} onPick={(example) => (Object.keys(example) as (keyof typeof DEFAULTS)[]).forEach((key) => setValue(key, example[key]))} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      <GeneratedNotice name="X" input={x} />
      <GeneratedNotice name="Y" input={y} />
      {x.space && y.space && map?.ok ? <Results x={x.space} y={y.space} map={map.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ x, y, map }: { x: Space; y: Space; map: number[] }) {
  const report = useMemo(() => analyseMap(x, y, map), [x, y, map])
  const iso = useMemo(() => homeomorphisms(x, y), [x, y])
  const inX = (set: number) => setText(set, x.points)
  const inY = (set: number) => setText(set, y.points, "Y")
  const yes = (holds: boolean) => (holds ? "Sí" : "No")
  const rows: [string, boolean, string][] = [
    ["Continua", report.continuous, report.badOpen === null ? "" : `f⁻¹(${inY(report.badOpen)}) = ${inX(preimage(map, report.badOpen))} no es abierto`],
    ["Abierta", report.open, report.badImage === null ? "" : `f(${inX(report.badImage)}) = ${inY(image(map, report.badImage))} no es abierto`],
    ["Cerrada", report.closed, report.badClosedImage === null ? "" : `f(${inX(report.badClosedImage)}) = ${inY(image(map, report.badClosedImage))} no es cerrado`],
    ["Inyectiva", report.injective, "dos puntos tienen la misma imagen"],
    ["Suprayectiva", report.surjective, `la imagen es ${inY(image(map, (1 << map.length) - 1))}`],
    ["Homeomorfismo", report.homeomorphism, [!(report.injective && report.surjective) && "no es biyectiva", !report.continuous && "no es continua", report.injective && report.surjective && !report.open && "su inversa no es continua"].filter(Boolean).join(" y ")],
    ["Embebimiento", report.embedding, !report.injective ? "no es inyectiva" : !report.continuous ? "no es continua" : "la topología de X tiene más abiertos que la que induce f(X)"],
    ["Identificación", report.identification, !report.surjective ? "no es suprayectiva" : !report.continuous ? "no es continua" : "la topología de Y no es la cociente: tiene menos abiertos"],
  ]
  const badPoints = x.points.filter((_, i) => !has(report.continuousAt, i))
  return (
    <>
      <ResultCard
        statement={<p className="text-sm">{map.map((j, i) => `${x.points[i]} ↦ ${y.points[j]}`).join(", ")}</p>}
        label="f: X → Y es"
        value={report.homeomorphism ? "un homeomorfismo" : report.continuous ? "continua" : "no continua"}
        detail={
          report.continuous
            ? report.homeomorphism
              ? "Biyectiva, continua y abierta."
              : "La preimagen de cada abierto de Y es un abierto de X, pero f no es un homeomorfismo."
            : `No es continua en ${badPoints.join(", ")}. La preimagen de ${inY(report.badOpen!)} es ${inX(preimage(map, report.badOpen!))}, que no es abierto.`
        }
      />
      <DataTable
        caption="Propiedades de f"
        columns={["Propiedad", "¿Se cumple?", "Por qué no"]}
        rows={rows.map(([name, holds, why]) => ({ key: name, cells: [name, yes(holds), <span key="w" className="block min-w-48 text-left whitespace-normal">{holds ? "—" : why}</span>] }))}
      />
      <DataTable
        caption="Preimagen de cada abierto de Y"
        columns={["V", "f⁻¹(V)", "¿Abierto en X?"]}
        rows={y.opens.map((set) => ({ key: set, highlighted: !isOpen(x, preimage(map, set)), cells: [inY(set), inX(preimage(map, set)), yes(isOpen(x, preimage(map, set)))] }))}
      />
      <DataTable
        caption="Continuidad en cada punto: f(U(x)) tiene que caber en el menor abierto que contiene a f(x)"
        columns={["x", "f(x)", "f(U(x))", "U(f(x))", "¿Continua en x?"]}
        rows={x.points.map((name, i) => ({ key: name, cells: [name, y.points[map[i]], inY(image(map, x.minimal[i])), inY(y.minimal[map[i]]), yes(has(report.continuousAt, i))] }))}
      />
      <Callout>
        {iso.first
          ? `X e Y son homeomorfos. ${iso.count === 1 ? "El único homeomorfismo es" : `Hay ${iso.count} homeomorfismos entre ellos, por ejemplo`} ${iso.first.map((j, i) => `${x.points[i]} ↦ ${y.points[j]}`).join(", ")}.`
          : `X e Y no son homeomorfos: ${difference(x, y)}.`}
      </Callout>
      <Steps title="Cómo se hace a mano">
        <p>f es continua si la preimagen de todo abierto de Y es abierta en X. Basta comprobarlo con los abiertos de una base, o incluso de una subbase, de Y.</p>
        <p>También sirve con cerrados, o con clausuras: f(cl(W)) ⊆ cl(f(W)) para todo W ⊆ X.</p>
        <p>Un homeomorfismo es una biyección continua con inversa continua, y eso equivale a que sea biyectiva, continua y abierta (o cerrada). Que sea biyectiva y continua no basta.</p>
        <p>Para ver que dos espacios no son homeomorfos se busca una propiedad topológica que tenga uno y el otro no: el número de abiertos, ser conexo, ser T₀…</p>
      </Steps>
    </>
  )
}

function difference(x: Space, y: Space): string {
  if (x.points.length !== y.points.length) return `X tiene ${x.points.length} puntos e Y tiene ${y.points.length}`
  if (x.opens.length !== y.opens.length) return `X tiene ${x.opens.length} abiertos e Y tiene ${y.opens.length}`
  const [cx, cy] = [components(x).length, components(y).length]
  if (cx !== cy) return `X tiene ${cx} componentes conexas e Y tiene ${cy}`
  const [sx, sy] = [separation(x), separation(y)]
  const axiom = sx.find((item, i) => item.holds !== sy[i].holds)
  if (axiom) return `solo uno de los dos es ${SEPARATION_LABELS[axiom.id].replace(/ \(.*/, "").replace(/^[RN]/, (letter) => letter.toLowerCase())}`
  const sizes = (space: Space) => space.opens.map(size).join(" ")
  if (sizes(x) !== sizes(y)) return "sus abiertos no tienen los mismos tamaños"
  return "ninguna biyección lleva los abiertos de uno en los del otro"
}
