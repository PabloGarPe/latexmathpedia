"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { classify, compose, membership, parseMatrix, parseVector, round, type Fixed, type Matrix, type Vector } from "@/lib/tools/geometry/motions"

const MODES = [
  { value: "una", label: "Clasificar f(x) = Ax + b" },
  { value: "comp", label: "Componer g∘f" },
] as const

const DEFAULTS = { modo: "una", a: "0 -1\n1 0", b: "2 0", a2: "1 0\n0 -1", b2: "0 0" }

const yes = (value: boolean) => (value ? "Sí" : "No")
const vec = (v: Vector) => `(${v.map((x) => String(round(x)).replace(".", ",")).join(", ")})`
const matrixText = (m: Matrix) => m.map((row) => `[${row.map((x) => String(round(x)).replace(".", ",")).join("  ")}]`).join("  ")
const angle = (value: number) => `${String(Number(value.toFixed(6))).replace(".", ",")}°`

function fixedText(fixed: Fixed) {
  if (fixed.kind === "none") return "Ninguno"
  if (fixed.kind === "point") return `El punto ${vec(fixed.point)}`
  return `${fixed.directions.length === 1 ? "Una recta" : "Un plano"} por ${vec(fixed.point)} con dirección ${fixed.directions.map(vec).join(" y ")}`
}

export function MotionsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = values.modo === "comp" ? "comp" : "una"
  const a = parseMatrix(values.a)
  const n = a.ok ? a.value.length : 2
  const b = parseVector(values.b, n)
  const a2 = mode === "comp" ? parseMatrix(values.a2) : null
  const b2 = mode === "comp" && a2?.ok ? parseVector(values.b2, a2.value.length) : null
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres hacer" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          <TextAreaField label={mode === "comp" ? "Matriz A de f" : "Matriz A"} value={values.a} onChange={(v) => setValue("a", v)} rows={3} error={a.ok ? null : a.error} hint="De 2×2 o 3×3: una fila por línea, entradas separadas por espacios. Valen fracciones y sqrt(3)/2, cos(pi/6)…" />
          <TextField label={mode === "comp" ? "Vector b de f" : "Vector b"} value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? null : b.error} />
          {mode === "comp" && (
            <>
              <TextAreaField label="Matriz A′ de g" value={values.a2} onChange={(v) => setValue("a2", v)} rows={3} error={a2 && !a2.ok ? a2.error : null} />
              <TextField label="Vector b′ de g" value={values.b2} onChange={(v) => setValue("b2", v)} error={b2 && !b2.ok ? b2.error : null} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!a.ok ? <InvalidNotice>{a.error}</InvalidNotice> : !b.ok ? <InvalidNotice>{b.error}</InvalidNotice> : mode === "una" ? <One a={a.value} b={b.value} /> : a2?.ok && b2?.ok ? a2.value.length !== a.value.length ? <InvalidNotice>Las dos matrices tienen que tener el mismo tamaño.</InvalidNotice> : <Composition a={a.value} b={b.value} a2={a2.value} b2={b2.value} /> : <InvalidNotice>Corrige g.</InvalidNotice>}
    </ToolLayout>
  )
}

function One({ a, b }: { a: Matrix; b: Vector }) {
  const member = membership(a)
  const motion = classify(a, b)
  const details: string[] = []
  if (motion.angle != null) details.push(`Ángulo ${angle(motion.angle)}`)
  if (motion.axis) details.push(a.length === 2 ? `Dirección ${vec(motion.axis)}` : `Eje (o normal) ${vec(motion.axis)}`)
  if (motion.glide != null && motion.glide !== 0) details.push(`Traslación a lo largo del eje ${String(round(motion.glide)).replace(".", ",")}`)
  return (
    <>
      <ResultCard label="La aplicación f(x) = Ax + b es una…" statement={<span className="font-mono text-sm">{`A = ${matrixText(a)},  b = ${vec(b)}`}</span>} value={motion.kind} detail={details.join(" · ") || undefined} />
      <DataTable
        caption="Pertenencia de A a los grupos de matrices (y de f a los de afinidades)"
        columns={["Grupo", "¿Pertenece?"]}
        rows={[
          { key: "det", cells: ["det A", String(round(member.determinant)).replace(".", ",")] },
          { key: "gl", cells: ["GL — invertible (det ≠ 0): f está en el grupo afín", yes(member.gl)] },
          { key: "sl", cells: ["SL — det = 1", yes(member.sl)] },
          { key: "o", cells: ["O — ortogonal (AᵀA = I): f es un movimiento", yes(member.o)] },
          { key: "so", cells: ["SO — ortogonal con det = 1: f es un movimiento directo", yes(member.so)] },
        ]}
      />
      <DataTable caption="Puntos fijos f(x) = x, es decir (I − A)x = b" columns={["Conjunto", "Descripción"]} rows={[{ key: "f", cells: ["Puntos fijos", fixedText(motion.fixed)] }, ...motion.notes.map((note, i) => ({ key: `n${i}`, cells: ["Nota", note] }))]} />
    </>
  )
}

function Composition({ a, b, a2, b2 }: { a: Matrix; b: Vector; a2: Matrix; b2: Vector }) {
  const result = compose(a2, b2, a, b)
  const motion = classify(result.a, result.b)
  return (
    <>
      <ResultCard label="g∘f(x) = A′Ax + (A′b + b′)" value={motion.kind} detail={`A′A = ${matrixText(result.a)} · A′b + b′ = ${vec(result.b)}`} />
      <DataTable
        caption="El tipo de cada una"
        columns={["Aplicación", "Tipo"]}
        rows={[
          { key: "f", cells: ["f", classify(a, b).kind] },
          { key: "g", cells: ["g", classify(a2, b2).kind] },
          { key: "c", cells: ["g∘f", motion.kind], highlighted: true },
        ]}
      />
    </>
  )
}
