"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { implicitFunction, inverseFunction, parseScalar } from "@/lib/tools/analysis/multivariable"
import { formatNumber } from "@/lib/tools/format"
import type { Node } from "@/lib/tools/numeric/expression"
import { Formula, numberMatrix, parsePoint } from "./multivariable-parts"

const MODES = [
  { value: "implicita", label: "Función implícita: F(x, y, …) = 0" },
  { value: "inversa", label: "Función inversa: f(x, y) = (u, v)" },
] as const

const DEFAULTS = { modo: "implicita", vars: "2", F: "x^2 + y^2 - 25", punto: "3, 4", comp: "x*cos(y)\nx*sin(y)", p2: "2, 0,5" }

export function ImplicitInverseTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = values.modo === "inversa" ? "inversa" : "implicita"
  const implicit = mode === "implicita"
  const vars = implicit ? (values.vars === "3" ? ["x", "y", "z"] : ["x", "y"]) : ["x", "y"]
  const F = useMemo(() => parseScalar(values.F, vars), [values.F, values.vars]) // eslint-disable-line react-hooks/exhaustive-deps
  const comps = values.comp.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => parseScalar(l, ["x", "y"]))
  const compBad = comps.length !== 2 ? "Escribe exactamente dos componentes (u y v), una por línea." : (comps.find((c) => !c.ok) as { error: string } | undefined)?.error ?? null
  const split = (t: string) => parsePoint(t.split(/[;\s]+|,\s+/).filter(Boolean))
  const pt = split(implicit ? values.punto : values.p2)
  const ptError = !pt || pt.length !== vars.length ? `Escribe ${vars.length} coordenadas separadas por «, ».` : null
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué calcular" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {implicit ? (
            <>
              <SelectField label="Variables" value={values.vars} onChange={(v) => setValue("vars", v)} options={[{ value: "2", label: "F(x, y) = 0 → y = g(x)" }, { value: "3", label: "F(x, y, z) = 0 → z = g(x, y)" }]} />
              <TextField label="F" value={values.F} onChange={(v) => setValue("F", v)} error={F.ok ? null : F.error} hint="Se despeja la última variable. Con x, y, z, + − * / ^, sin, cos, exp, ln, sqrt y pi." />
              <TextField label="Punto (x₀, y₀…)" value={values.punto} onChange={(v) => setValue("punto", v)} error={ptError} hint="Debe cumplir F = 0." />
            </>
          ) : (
            <>
              <TextAreaField label="Componentes u(x, y) y v(x, y)" value={values.comp} onChange={(v) => setValue("comp", v)} rows={2} error={compBad} />
              <TextField label="Punto (x₀, y₀)" value={values.p2} onChange={(v) => setValue("p2", v)} error={ptError} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {pt && !ptError ? (
        implicit && F.ok ? (
          <ImplicitResults node={F.value} vars={vars} point={pt} />
        ) : !implicit && !compBad ? (
          <InverseResults comps={comps.map((c) => (c as { value: Node }).value)} vars={vars} point={pt} />
        ) : (
          <InvalidNotice />
        )
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function ImplicitResults({ node, vars, point }: { node: Node; vars: string[]; point: number[] }) {
  const r = implicitFunction(node, vars, point)
  const last = vars[vars.length - 1]
  const onCurve = Math.abs(r.value) < 1e-6 * Math.max(1, ...point.map(Math.abs))
  return (
    <>
      <ResultCard
        label={`Función implícita ${last} = g(${vars.slice(0, -1).join(", ")}) cerca del punto`}
        value={!r.applicable ? "No se puede aplicar" : r.derivatives!.map((d, i) => `∂${last}/∂${vars[i]} = ${formatNumber(d, 8)}`).join(" · ")}
        detail={!r.applicable ? `∂F/∂${last} = 0 en el punto: el teorema de la función implícita no permite despejar ${last} (puede haber tangente vertical).` : `Como ∂F/∂${last} = ${formatNumber(r.partials[r.partials.length - 1], 8)} ≠ 0, se puede despejar ${last} y ∂${last}/∂${vars[0]} = −F${vars[0]}/F${last}.${onCurve ? "" : ` Aviso: F(x₀) = ${formatNumber(r.value, 6)} ≠ 0, el punto no está sobre la curva.`}`}
      />
      <DataTable caption="Derivadas parciales de F en el punto" columns={["Derivada", "Valor"]} rows={[{ key: "F", cells: ["F", formatNumber(r.value, 8)] }, ...vars.map((v, i) => ({ key: v, cells: [`∂F/∂${v}`, formatNumber(r.partials[i], 8)] }))]} />
      <Callout>El teorema asegura que existe una función g de clase C¹ definida cerca del punto con F(x, g(x)) = 0 y g(x₀) = y₀; da sus derivadas aunque no se sepa despejar g.</Callout>
    </>
  )
}

function InverseResults({ comps, vars, point }: { comps: Node[]; vars: string[]; point: number[] }) {
  const r = inverseFunction(comps, vars, point)
  return (
    <>
      <ResultCard
        label="Teorema de la función inversa"
        value={r.inverse ? "f es localmente invertible" : "No se puede aplicar"}
        detail={r.inverse ? `det Df(x₀) = ${formatNumber(r.determinant, 8)} ≠ 0: f tiene inversa C¹ cerca de x₀ y D(f⁻¹)(f(x₀)) = Df(x₀)⁻¹.` : "det Df(x₀) = 0: el teorema no garantiza inversa local (puede no existir)."}
      />
      <Formula>{`Df(x_0)=${numberMatrix(r.jacobian)}${r.inverse ? `\\qquad D(f^{-1})(f(x_0))=${numberMatrix(r.inverse)}` : ""}`}</Formula>
      <DataTable caption="Datos" columns={["Dato", "Valor"]} rows={[{ key: "i", cells: ["f(x₀) = (u₀, v₀)", `(${r.image.map((v) => formatNumber(v, 8)).join("; ")})`] }, { key: "d", cells: ["det Df(x₀)", formatNumber(r.determinant, 8)] }]} />
    </>
  )
}
