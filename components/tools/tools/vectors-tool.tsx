"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseMatrix, parseVector, round, type Matrix, type Vector } from "@/lib/tools/geometry/motions"
import { classifyForm, mixedReport, vectorReport } from "@/lib/tools/geometry/vectors"

const MODES = [
  { value: "dos", label: "Dos vectores: escalar y vectorial" },
  { value: "tres", label: "Tres vectores: producto mixto" },
  { value: "forma", label: "Forma cuadrática" },
] as const

const DEFAULTS = { modo: "dos", u: "1 2 3", v: "-2 0 4", w: "0 1 1", q: "2 1 0\n1 2 0\n0 0 3" }

const n = (value: number) => String(round(value)).replace(".", ",")
const vec = (v: Vector) => `(${v.map(n).join(", ")})`

export function VectorsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = (MODES.some((m) => m.value === values.modo) ? values.modo : "dos") as (typeof MODES)[number]["value"]
  const u = parseVector(values.u, 3)
  const v = parseVector(values.v, 3)
  const w = parseVector(values.w, 3)
  const q = parseMatrix(values.q)
  const symmetric = q.ok && q.value.every((row, i) => row.every((x, j) => Math.abs(x - q.value[j][i]) < 1e-9))
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres hacer" value={mode} onChange={(x) => setValue("modo", x)} options={MODES} />
          {mode !== "forma" ? (
            <>
              <TextField label="a" value={values.u} onChange={(x) => setValue("u", x)} error={u.ok ? null : u.error} hint="Tres números separados por espacios (valen fracciones y sqrt(2))." />
              <TextField label="b" value={values.v} onChange={(x) => setValue("v", x)} error={v.ok ? null : v.error} />
              {mode === "tres" && <TextField label="c" value={values.w} onChange={(x) => setValue("w", x)} error={w.ok ? null : w.error} />}
            </>
          ) : (
            <TextAreaField label="Matriz simétrica A de Q(x) = xᵀAx" value={values.q} onChange={(x) => setValue("q", x)} rows={4} error={q.ok ? (symmetric ? null : "La matriz tiene que ser simétrica.") : q.error} hint="De 2×2 o 3×3." />
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "forma" ? (
        q.ok && symmetric ? <Form matrix={q.value} /> : <InvalidNotice>{q.ok ? "La matriz tiene que ser simétrica." : q.error}</InvalidNotice>
      ) : !u.ok || !v.ok || (mode === "tres" && !w.ok) ? (
        <InvalidNotice>{!u.ok ? u.error : !v.ok ? v.error : !w.ok ? w.error : ""}</InvalidNotice>
      ) : mode === "dos" ? (
        <Two a={u.value} b={v.value} />
      ) : (
        <Three a={u.value} b={v.value} c={w.ok ? w.value : [0, 0, 0]} />
      )}
    </ToolLayout>
  )
}

function Two({ a, b }: { a: Vector; b: Vector }) {
  const r = vectorReport(a, b)
  return (
    <>
      <ResultCard label="a × b" statement={<span className="font-mono text-sm">{`a = ${vec(a)},  b = ${vec(b)}`}</span>} value={<span className="font-mono">{vec(r.crossProduct)}</span>} detail={r.parallel ? "El producto vectorial es 0: a y b son paralelos (linealmente dependientes)." : "Es ortogonal a a y a b, y {a, b, a × b} es una base de ℝ³."} />
      <DataTable
        caption="Medidas"
        columns={["Magnitud", "Valor"]}
        rows={[
          { key: "dot", cells: ["a · b", n(r.dot)] },
          { key: "na", cells: ["|a|", n(r.normA)] },
          { key: "nb", cells: ["|b|", n(r.normB)] },
          { key: "ang", cells: ["Ángulo entre a y b", r.angle == null ? "—" : `${n(r.angle)}°`] },
          { key: "par", cells: ["Área del paralelogramo |a × b|", n(r.parallelogram)] },
          { key: "tri", cells: ["Área del triángulo", n(r.triangle)] },
          { key: "proj", cells: ["Proyección de a sobre b", r.projection ? vec(r.projection) : "—"] },
          { key: "orth", cells: ["¿Ortogonales?", r.orthogonal ? "Sí" : "No"] },
          { key: "para", cells: ["¿Paralelos?", r.parallel ? "Sí" : "No"] },
        ]}
      />
    </>
  )
}

function Three({ a, b, c }: { a: Vector; b: Vector; c: Vector }) {
  const r = mixedReport(a, b, c)
  return (
    <>
      <ResultCard label="Producto mixto [a, b, c] = a · (b × c)" value={n(r.mixed)} detail={r.coplanar ? "Es 0: los tres vectores son coplanarios (no forman una base)." : `Forman una base de ℝ³ con orientación ${r.orientation}.`} />
      <DataTable
        caption="Volúmenes"
        columns={["Magnitud", "Valor"]}
        rows={[
          { key: "p", cells: ["Volumen del paralelepípedo |[a, b, c]|", n(r.parallelepiped)] },
          { key: "t", cells: ["Volumen del tetraedro", n(r.tetrahedron)] },
          { key: "b", cells: ["¿Base de ℝ³?", r.basis ? "Sí" : "No"] },
        ]}
      />
    </>
  )
}

function Form({ matrix }: { matrix: Matrix }) {
  const r = classifyForm(matrix)
  return (
    <>
      <ResultCard label="La forma cuadrática es…" value={r.kind} detail={`${r.degenerate ? "Degenerada (det A = 0)" : "No degenerada (det A ≠ 0)"} · det A = ${n(r.determinant)}`} />
      <DataTable
        caption="Signatura y criterio de Sylvester"
        columns={["Dato", "Valor"]}
        rows={[
          { key: "ev", cells: ["Autovalores de A", r.eigenvalues.map(n).join(", ")] },
          { key: "sig", cells: ["Positivos / negativos / nulos", `${r.positive} / ${r.negative} / ${r.zero}`] },
          { key: "min", cells: ["Menores principales dominantes", r.minors.map(n).join(", ")] },
        ]}
      />
    </>
  )
}
