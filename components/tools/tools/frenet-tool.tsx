"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { PlotChart, type PlotSeries } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { arcLength, diagnose, frenetAt, parameterAtLength, parseCurve, position, type Curve } from "@/lib/tools/geometry/curves"
import { parseReal } from "@/lib/tools/stats/inputs"

const PROJECTIONS = [
  { value: "xy", label: "Plano XY" },
  { value: "xz", label: "Plano XZ" },
  { value: "yz", label: "Plano YZ" },
] as const

const DEFAULTS = { x: "2cos(t)", y: "2sin(t)", z: "3t", t0: "1", a: "0", b: "6,2832", s: "", p: "xy" }

const num = (value: number) => String(Number(value.toPrecision(6))).replace(".", ",")
const vec = (v: number[]) => `(${v.map(num).join(", ")})`

export function FrenetTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const curve = useMemo(() => parseCurve([values.x, values.y, values.z]), [values.x, values.y, values.z])
  const t0 = parseReal(values.t0, "El punto t₀")
  const a = parseReal(values.a, "El extremo a")
  const b = parseReal(values.b, "El extremo b")
  const bad = [t0, a, b].find((x) => !x.ok)
  const projection = (PROJECTIONS.some((p) => p.value === values.p) ? values.p : "xy") as "xy" | "xz" | "yz"

  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="x(t)" value={values.x} onChange={(v) => setValue("x", v)} error={!curve.ok && curve.error.startsWith("x") ? curve.error : null} hint="Funciones de t: sin, cos, exp, ln, sqrt, ^… y pi." />
          <TextField label="y(t)" value={values.y} onChange={(v) => setValue("y", v)} error={!curve.ok && curve.error.startsWith("y") ? curve.error : null} />
          <TextField label="z(t) (vacío en el plano)" value={values.z} onChange={(v) => setValue("z", v)} error={!curve.ok && curve.error.startsWith("z") ? curve.error : null} />
          <NumberField label="Punto t₀" value={values.t0} onChange={(v) => setValue("t0", v)} />
          <NumberField label="Intervalo: desde a" value={values.a} onChange={(v) => setValue("a", v)} />
          <NumberField label="Intervalo: hasta b" value={values.b} onChange={(v) => setValue("b", v)} />
          <NumberField label="Longitud de arco s (opcional)" value={values.s} onChange={(v) => setValue("s", v)} hint="Da el t cuyo arco desde a mide s." />
          {curve.ok && curve.value.dimension === 3 && <SelectField label="Proyección del dibujo" value={projection} onChange={(v) => setValue("p", v)} options={PROJECTIONS} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!curve.ok ? (
        <InvalidNotice>{curve.error}</InvalidNotice>
      ) : bad && !bad.ok ? (
        <InvalidNotice>{bad.error}</InvalidNotice>
      ) : t0.ok && a.ok && b.ok ? (
        a.value >= b.value ? (
          <InvalidNotice>El intervalo necesita a menor que b.</InvalidNotice>
        ) : (
          <Results curve={curve.value} t0={t0.value} a={a.value} b={b.value} arcTarget={values.s} projection={projection} />
        )
      ) : null}
    </ToolLayout>
  )
}

function Results({ curve, t0, a, b, arcTarget, projection }: { curve: Curve; t0: number; a: number; b: number; arcTarget: string; projection: "xy" | "xz" | "yz" }) {
  const frame = frenetAt(curve, t0)
  const length = arcLength(curve, a, b)
  const diagnosis = diagnose(curve, a, b)
  const target = arcTarget.trim() === "" ? null : parseReal(arcTarget, "La longitud s")
  const parameter = target && target.ok ? parameterAtLength(curve, a, target.value, b) : null
  const planar = curve.dimension === 2
  const [i, j] = projection === "xy" ? [0, 1] : projection === "xz" ? [0, 2] : [1, 2]
  const index = planar ? ([0, 1] as const) : ([i, j] as const)

  const series = useMemo(() => {
    const points = Array.from({ length: 301 }, (_, k) => {
      const p = position(curve, a + ((b - a) * k) / 300)
      return { x: p[index[0]], y: p[index[1]] }
    })
    const list: PlotSeries[] = [{ label: "Curva", points, className: "stroke-primary fill-primary" }]
    const here = position(curve, t0)
    list.push({ label: `α(t₀)`, points: [{ x: here[index[0]], y: here[index[1]] }], className: "stroke-amber-600 fill-amber-600", dots: true })
    return list
  }, [curve, a, b, t0, index])

  const circle = useMemo(() => {
    if (!planar || "singular" in frame || !frame.center || Math.abs(frame.curvature) < 1e-12) return null
    const radius = 1 / Math.abs(frame.curvature)
    if (radius > 1e6) return null
    return Array.from({ length: 121 }, (_, k) => ({ x: frame.center![0] + radius * Math.cos((2 * Math.PI * k) / 120), y: frame.center![1] + radius * Math.sin((2 * Math.PI * k) / 120) }))
  }, [planar, frame])
  const allSeries = circle ? [...series, { label: "Círculo osculador", points: circle, className: "stroke-emerald-600 fill-emerald-600", dash: "5 4" }] : series

  if ("singular" in frame) {
    return (
      <>
        <Callout tone="warning">En t₀ = {num(t0)} la velocidad α′(t₀) es 0: el punto no es regular y no hay triedo de Frenet ni curvatura.</Callout>
        <PlotChart series={series} label="Curva parametrizada" square xLabel={planar ? "x" : projection[0]} />
      </>
    )
  }
  return (
    <>
      <ResultCard
        label="Curvatura κ(t₀)"
        statement={<span className="font-mono text-sm">{`t₀ = ${num(t0)}, α(t₀) = ${vec(frame.point)}`}</span>}
        value={num(frame.curvature)}
        detail={frame.curvature === 0 || Math.abs(frame.curvature) < 1e-12 ? "Curvatura 0: la curva es una recta en ese punto." : `Radio de curvatura ${num(1 / Math.abs(frame.curvature))}${frame.torsion != null ? `, torsión τ = ${num(frame.torsion)}` : ""}.`}
      />
      <StatGrid>
        <Stat label="Velocidad |α′|" value={num(frame.speed)} />
        <Stat label="Curvatura κ" value={num(frame.curvature)} />
        {frame.torsion != null && <Stat label="Torsión τ" value={num(frame.torsion)} />}
        <Stat label={`Longitud de arco de a a b`} value={length.reliable ? num(length.value) : `≈ ${num(length.value)}`} />
      </StatGrid>
      <DataTable
        caption="Vectores en t₀"
        columns={["Vector", "Valor"]}
        rows={[
          { key: "v", cells: ["α′(t₀)", vec(frame.velocity)] },
          { key: "a", cells: ["α″(t₀)", vec(frame.acceleration)] },
          { key: "T", cells: ["Tangente T", vec(frame.tangent)] },
          ...(frame.normal ? [{ key: "N", cells: ["Normal N", vec(frame.normal)] }] : []),
          ...(frame.binormal ? [{ key: "B", cells: ["Binormal B", vec(frame.binormal)] }] : []),
          ...(frame.center ? [{ key: "C", cells: ["Centro del círculo osculador", vec(frame.center)] }] : []),
        ]}
      />
      <PlotChart series={allSeries} label={planar ? "Curva plana y círculo osculador" : `Proyección de la curva en el plano ${projection.toUpperCase()}`} square xLabel={planar ? "x" : projection[0]} />
      {target && !target.ok && <Callout tone="warning">{target.error}</Callout>}
      {target?.ok && (
        <Callout>{parameter == null ? `La curva en [a, b] no llega a longitud ${num(target.value)}.` : `El arco desde a mide ${num(target.value)} en t = ${num(parameter)}.`}</Callout>
      )}
      <DataTable
        caption="Diagnóstico en [a, b] (200 muestras)"
        columns={["Propiedad", "Resultado"]}
        rows={[
          { key: "r", cells: ["Regular (velocidad siempre ≠ 0)", diagnosis.singular.length === 0 ? "Sí" : `No: se anula cerca de t = ${diagnosis.singular.slice(0, 3).map(num).join(", ")}`] },
          { key: "p", cells: ["Plana", diagnosis.planar == null ? "—" : diagnosis.planar ? "Sí (τ = 0)" : "No"] },
          { key: "k", cells: ["Curvatura constante", diagnosis.constantCurvature ? "Sí" : "No"] },
          ...(diagnosis.constantTorsion == null ? [] : [{ key: "t", cells: ["Torsión constante", diagnosis.constantTorsion ? "Sí" : "No"] }]),
          ...(diagnosis.constantCurvature && diagnosis.constantTorsion ? [{ key: "h", cells: ["Hélice circular", "Curvatura y torsión constantes, no nulas"] }] : []),
        ]}
      />
    </>
  )
}

