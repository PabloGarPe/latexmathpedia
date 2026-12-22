"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { equationsTex, SpanTex, vecTex } from "@/components/tools/tools/linalg-parts"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { matrixTex, parseMatrix } from "@/lib/tools/algebra/matrix"
import { linearMap, preimage } from "@/lib/tools/algebra/subspaces"

const DEFAULTS = { a: "1 2 3 4\n2 4 6 8\n0 1 1 1", b: "" }

export function LinearMapTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const a = parseMatrix(values.a, 6)
  const b = values.b.trim() === "" ? null : parseMatrix(values.b, 8)
  const report = a.ok ? linearMap(a.value) : null
  const bad = b && b.ok && report && (b.value.length !== 1 || b.value[0].length !== report.rows) ? `El vector b tiene que tener ${report.rows} coordenadas (una fila).` : b && !b.ok ? b.error : null
  const pre = a.ok && b?.ok && !bad ? preimage(a.value, b.value[0]) : null
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Matriz A de f(x) = A·x" value={values.a} onChange={(v) => setValue("a", v)} rows={5} error={a.ok ? null : a.error} hint="Una fila por línea; f va de ℝⁿ (columnas) en ℝᵐ (filas). Valen fracciones." />
          <TextField label="Vector b (opcional, para f⁻¹(b))" value={values.b} onChange={(v) => setValue("b", v)} error={bad} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!a.ok || !report ? (
        <InvalidNotice>{a.ok ? "" : a.error}</InvalidNotice>
      ) : (
        <>
          <ResultCard
            label="Rango + nulidad = dimensión del origen"
            statement={<MathBlock tex={`A=${matrixTex(a.value)}`} />}
            value={`${report.rank} + ${report.nullity} = ${report.columns}`}
            detail={`f: ℝ${report.columns} → ℝ${report.rows} es ${report.injective && report.surjective ? "un isomorfismo (inyectiva y sobreyectiva)" : report.injective ? "inyectiva, pero no sobreyectiva" : report.surjective ? "sobreyectiva, pero no inyectiva" : "ni inyectiva ni sobreyectiva"}.`}
          />
          <SpanTex vectors={report.kernel} label="\\text{Base de }\\ker f" />
          <SpanTex vectors={report.image} label="\\text{Base de }\\operatorname{Im} f" />
          <MathBlock tex={`\\operatorname{Im} f:\\ ${equationsTex(report.imageEquations)}`} />
          <DataTable
            caption="Resumen"
            columns={["Propiedad", "Valor"]}
            rows={[
              { key: "k", cells: ["dim ker f (nulidad)", String(report.nullity)] },
              { key: "i", cells: ["dim Im f (rango)", String(report.rank)] },
              { key: "inj", cells: ["Inyectiva (ker f = {0})", report.injective ? "Sí" : "No"] },
              { key: "sur", cells: ["Sobreyectiva (Im f = ℝᵐ)", report.surjective ? "Sí" : "No"] },
            ]}
          />
          {b?.ok && !bad && (pre ? <Callout>{`f⁻¹(b) = ${pre.particular.map((x) => (x.d === BigInt(1) ? String(x.n) : `${x.n}/${x.d}`)).join(", ")} + ker f${pre.direction.length === 0 ? " (solución única)" : ` (una variedad de dimensión ${pre.direction.length}, con dirección ${pre.direction.map((d) => d.map((x) => (x.d === BigInt(1) ? String(x.n) : `${x.n}/${x.d}`)).join(", ")).join(" ; ")})`}.`}</Callout> : <Callout tone="warning">b no está en la imagen de f: la antiimagen es vacía.</Callout>)}
        </>
      )}
    </ToolLayout>
  )
}
