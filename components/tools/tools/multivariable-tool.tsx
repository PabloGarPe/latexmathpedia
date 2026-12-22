"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { directional, evalMatrix, gradientNodes, hessianNodes, jacobianNodes, parseScalar, taylor2, valueAt } from "@/lib/tools/analysis/multivariable"
import { formatNumber, texNumber } from "@/lib/tools/format"
import type { Node } from "@/lib/tools/numeric/expression"
import { Formula, nodeMatrix, numberMatrix, parsePoint, VAR_OPTIONS, varsOf } from "./multivariable-parts"

const DEFAULTS = { n: "2", f: "x^2*y + sin(y)", punto: "2, 1", dir: "1, 1", h: "0,1, 0,1" }

export function MultivariableTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const vars = varsOf(values.n)
  const lines = values.f.split("\n").map((l) => l.trim()).filter(Boolean)
  const parsed = useMemo(() => lines.map((l) => parseScalar(l, vars)), [values.f, values.n]) // eslint-disable-line react-hooks/exhaustive-deps
  const bad = parsed.find((p) => !p.ok)
  const point = parsePoint(values.punto.split(/[;\s]+|,\s+/).filter(Boolean))
  const dir = parsePoint(values.dir.split(/[;\s]+|,\s+/).filter(Boolean))
  const offset = parsePoint(values.h.split(/[;\s]+|,\s+/).filter(Boolean))
  const pointError = !point || point.length !== vars.length ? `Escribe ${vars.length} coordenadas, por ejemplo ${vars.length === 2 ? "2, 1" : "1, 2, 3"}.` : null
  const ready = lines.length > 0 && !bad && !pointError
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Variables" value={values.n} onChange={(v) => setValue("n", v)} options={VAR_OPTIONS} />
          <TextAreaField label="f (una componente por línea)" value={values.f} onChange={(v) => setValue("f", v)} rows={3} error={bad && !bad.ok ? bad.error : lines.length === 0 ? "Escribe al menos una función." : null} hint="Con x, y, z, + − * / ^, sin, cos, exp, ln, sqrt y pi. Varias líneas dan una función vectorial (jacobiana); la hessiana y el resto usan la primera." />
          <TextField label={`Punto (${vars.join(", ")})`} value={values.punto} onChange={(v) => setValue("punto", v)} error={pointError} />
          <TextField label="Dirección v" value={values.dir} onChange={(v) => setValue("dir", v)} error={dir && dir.length === vars.length ? null : `Escribe ${vars.length} coordenadas.`} />
          <TextField label="Incremento h para Taylor" value={values.h} onChange={(v) => setValue("h", v)} hint="Separado por «, » o «;»: se compara f(x₀ + h) con el polinomio de Taylor de orden 2." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ready && point ? <Results nodes={parsed.map((p) => (p as { value: Node }).value)} vars={vars} point={point} dir={dir && dir.length === vars.length ? dir : null} offset={offset && offset.length === vars.length ? offset : null} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ nodes, vars, point, dir, offset }: { nodes: Node[]; vars: string[]; point: number[]; dir: number[] | null; offset: number[] | null }) {
  const f = nodes[0]
  const grad = useMemo(() => gradientNodes(f, vars), [f, vars])
  const g0 = grad.map((g) => valueAt(g, vars, point))
  const hess = useMemo(() => hessianNodes(f, vars), [f, vars])
  const H0 = evalMatrix(hess, vars, point)
  const d = dir ? directional(g0, dir) : null
  const f0 = valueAt(f, vars, point)
  const tay = useMemo(() => taylor2(f, vars, point), [f, vars, point])
  const target = offset ? point.map((p, i) => p + offset[i]) : null
  const exact = target ? valueAt(f, vars, target) : null
  const approx = offset ? tay.at(offset) : null
  const p = `(${point.map((v) => texNumber(v)).join(",\\,")})`
  const tangent = `${vars.length === 2 ? "z" : "w"} = ${texNumber(Number(f0.toPrecision(8)))}${vars.map((v, i) => (g0[i] === 0 ? "" : ` ${g0[i] < 0 ? "-" : "+"} ${texNumber(Math.abs(Number(g0[i].toPrecision(6))))}\\,(${v}${point[i] < 0 ? "+" : "-"}${texNumber(Math.abs(point[i]))})`)).join("")}`
  return (
    <>
      <ResultCard label={`∇f${p}`} value={`(${g0.map((v) => formatNumber(v, 8)).join("; ")})`} detail={`f${p} = ${formatNumber(f0, 8)}`} />
      <Formula>{`\\nabla f=${nodeMatrix([grad])}`}</Formula>
      {nodes.length > 1 && <Formula>{`Df(x)=${nodeMatrix(jacobianNodes(nodes, vars))}\\qquad Df${p}=${numberMatrix(evalMatrix(jacobianNodes(nodes, vars), vars, point))}`}</Formula>}
      <Formula>{`H_f=${nodeMatrix(hess)}\\qquad H_f${p}=${numberMatrix(H0)}`}</Formula>
      <StatGrid>
        <Stat label="‖∇f‖" value={d ? formatNumber(d.norm, 8) : formatNumber(Math.hypot(...g0), 8)} />
        <Stat label="Derivada direccional ∂f/∂v" value={d ? formatNumber(d.value, 8) : "—"} />
        <Stat label="Dirección de máximo crecimiento" value={d?.steepest ? `(${d.steepest.map((v) => formatNumber(v, 4)).join("; ")})` : "—"} />
        <Stat label="Hessiana simétrica (Schwarz)" value={H0.every((r, i) => r.every((v, j) => Math.abs(v - H0[j][i]) < 1e-9)) ? "Sí" : "No"} />
      </StatGrid>
      <Formula>{`\\text{Plano tangente: } ${tangent}`}</Formula>
      {offset && exact !== null && approx !== null && (
        <DataTable
          caption="Polinomio de Taylor de orden 2"
          columns={["Dato", "Valor"]}
          rows={[
            { key: "p", cells: ["x₀ + h", `(${target!.map((v) => formatNumber(v, 6)).join("; ")})`] },
            { key: "f", cells: ["f(x₀ + h)", formatNumber(exact, 10)] },
            { key: "t", cells: ["P₂(x₀ + h)", formatNumber(approx, 10)] },
            { key: "e", cells: ["Error |f − P₂|", formatNumber(Math.abs(exact - approx), 4)] },
          ]}
        />
      )}
      <Callout>La derivada direccional ∇f·v/‖v‖ solo vale si f es diferenciable en el punto; que existan las derivadas parciales no basta.</Callout>
    </>
  )
}
