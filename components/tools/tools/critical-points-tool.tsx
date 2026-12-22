"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { criticalPoints, parseScalar } from "@/lib/tools/analysis/multivariable"
import { formatNumber } from "@/lib/tools/format"
import { parsePositive } from "@/lib/tools/stats/inputs"
import { Formula, numberMatrix, VAR_OPTIONS, varsOf } from "./multivariable-parts"

const DEFAULTS = { n: "2", f: "x^3 - 3*x + y^2", r: "5" }

export function CriticalPointsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const vars = varsOf(values.n)
  const f = useMemo(() => parseScalar(values.f, vars), [values.f, values.n]) // eslint-disable-line react-hooks/exhaustive-deps
  const r = parsePositive(values.r, "El radio de búsqueda")
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Variables" value={values.n} onChange={(v) => setValue("n", v)} options={VAR_OPTIONS} />
          <TextField label="f" value={values.f} onChange={(v) => setValue("f", v)} error={f.ok ? null : f.error} hint="Con x, y, z, + − * / ^, sin, cos, exp, ln, sqrt y pi." />
          <NumberField label="Buscar en el cubo [−R, R]ⁿ" value={values.r} onChange={(v) => setValue("r", v)} error={r.ok ? null : r.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {f.ok && r.ok ? <Results node={f.value} vars={vars} range={r.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ node, vars, range }: { node: Parameters<typeof criticalPoints>[0]; vars: string[]; range: number }) {
  const points = useMemo(() => criticalPoints(node, vars, range), [node, vars, range])
  const show = (p: number[]) => `(${p.map((v) => formatNumber(v, 6)).join("; ")})`
  return (
    <>
      <ResultCard
        label="Puntos críticos (∇f = 0)"
        value={points.length === 0 ? "No se han encontrado" : `${points.length} encontrado${points.length === 1 ? "" : "s"}`}
        detail={`Se resuelve ∇f = 0 con Newton desde una malla de puntos de partida dentro de [−${formatNumber(range, 4)}, ${formatNumber(range, 4)}]. Puede haber más fuera de ese cubo o que Newton no encuentre alguno.`}
      />
      {points.length > 0 && (
        <DataTable
          caption="Clasificación por la matriz hessiana"
          columns={["Punto", "f", "Autovalores de H", "Tipo"]}
          rows={points.map((c, i) => ({ key: i, cells: [show(c.point), formatNumber(c.value, 6), c.form.eigenvalues.map((v) => formatNumber(v, 4)).join("; "), c.kind] }))}
        />
      )}
      {points.slice(0, 4).map((c, i) => (
        <Formula key={i}>{`H${vars.length === 2 ? "" : ""}_f${show(c.point).replace(/;/g, ",\\,")}=${numberMatrix(c.hessian)}`}</Formula>
      ))}
      <Callout>Hessiana definida positiva: mínimo relativo; definida negativa: máximo relativo; indefinida (autovalores de los dos signos): punto de silla. Si es semidefinida (algún autovalor 0) el criterio no concluye y hay que estudiar la función con más cuidado.</Callout>
    </>
  )
}
