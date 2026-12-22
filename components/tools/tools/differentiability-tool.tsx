"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextField } from "@/components/tools/fields"
import { FunctionChart } from "@/components/tools/function-chart"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolFigure } from "@/components/tools/tool-figure"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { analyze, parsePiece, type Side } from "@/lib/tools/analysis/differentiability"
import { formatNumber } from "@/lib/tools/format"
import { parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { izq: "-x", der: "x", x0: "0" }

const show = (v: Side["derivative"] | number | null) => (v === null ? "no existe" : typeof v === "string" ? v : formatNumber(v, 6))

export function DifferentiabilityTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const left = useMemo(() => parsePiece(values.izq), [values.izq])
  const right = useMemo(() => parsePiece(values.der), [values.der])
  const x0 = parseReal(values.x0, "El punto x₀")
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="f(x) para x < x₀" value={values.izq} onChange={(v) => setValue("izq", v)} error={left.ok ? null : left.error} hint="Con x, + − * / ^, sin, cos, exp, ln, sqrt, cbrt, abs, pi y e." />
          <TextField label="f(x) para x ≥ x₀" value={values.der} onChange={(v) => setValue("der", v)} error={right.ok ? null : right.error} hint="Esta fórmula también da el valor f(x₀)." />
          <NumberField label="Punto x₀" value={values.x0} onChange={(v) => setValue("x0", v)} error={x0.ok ? null : x0.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {left.ok && right.ok && x0.ok ? <Results left={left.value} right={right.value} x0={x0.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ left, right, x0 }: { left: Parameters<typeof analyze>[0]; right: Parameters<typeof analyze>[1]; x0: number }) {
  const r = useMemo(() => analyze(left, right, x0), [left, right, x0])
  const evalAt = (piece: typeof left, x: number) => analyze(piece, piece, x).value
  const f = (x: number) => evalAt(x < x0 ? left : right, x)
  return (
    <>
      <ResultCard label={`Derivabilidad en x₀ = ${formatNumber(x0, 6)}`} value={r.differentiable ? "Derivable" : r.continuous ? "Continua, no derivable" : "No continua"} detail={r.reason} />
      <StatGrid>
        <Stat label="f(x₀)" value={formatNumber(r.value, 8)} />
        <Stat label="Límite por la izquierda" value={show(r.left.limit)} />
        <Stat label="Límite por la derecha" value={show(r.right.limit)} />
        <Stat label="Derivada izquierda · derecha" value={`${show(r.left.derivative)} · ${show(r.right.derivative)}`} />
      </StatGrid>
      <ToolFigure caption="La función a trozos alrededor de x₀.">
        {() => <FunctionChart fn={f} domain={[x0 - 2, x0 + 2]} points={[{ x: x0, y: r.value, highlight: true }]} label="Función definida a trozos" />}
      </ToolFigure>
      <Steps title="Cocientes incrementales">
        <DataTable
          caption="(f(x₀ ± h) − f(x₀)) / (± h)"
          columns={["h", "Por la izquierda", "Por la derecha"]}
          rows={r.left.quotients.map((q, i) => ({ key: i, cells: [String(q.h).replace(".", ","), formatNumber(q.value, 8), formatNumber(r.right.quotients[i].value, 8)] }))}
        />
      </Steps>
    </>
  )
}
