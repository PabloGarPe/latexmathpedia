"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { equationsTex, SpanTex, vecTex } from "@/components/tools/tools/linalg-parts"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseMatrix } from "@/lib/tools/algebra/matrix"
import { basisOf, contains, dependencies, dimension, extendToBasis, implicitEquations, twoSubspaces } from "@/lib/tools/algebra/subspaces"

const MODES = [
  { value: "sistema", label: "Un sistema de vectores: dependencia, rango y base" },
  { value: "dos", label: "Dos subespacios U y W: suma e intersección" },
] as const

const DEFAULTS = { modo: "sistema", u: "1 2 3\n2 4 6\n1 0 1\n0 2 2", w: "0 1 0\n0 0 1", v: "" }

export function SubspacesTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = values.modo === "dos" ? "dos" : "sistema"
  const u = parseMatrix(values.u, 6)
  const w = parseMatrix(values.w, 6)
  const probe = values.v.trim() === "" ? null : parseMatrix(values.v, 6)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué estudiar" value={mode} onChange={(x) => setValue("modo", x)} options={MODES} />
          <TextAreaField label={mode === "dos" ? "Generadores de U (un vector por línea)" : "Vectores (uno por línea)"} value={values.u} onChange={(x) => setValue("u", x)} rows={5} error={u.ok ? null : u.error} hint="Coordenadas en ℝⁿ (n ≤ 6) separadas por espacios; valen fracciones como 1/2." />
          {mode === "dos" && <TextAreaField label="Generadores de W" value={values.w} onChange={(x) => setValue("w", x)} rows={4} error={w.ok ? null : w.error} />}
          <TextAreaField label="¿Pertenece este vector? (opcional)" value={values.v} onChange={(x) => setValue("v", x)} rows={1} error={probe && !probe.ok ? probe.error : null} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!u.ok ? (
        <InvalidNotice>{u.error}</InvalidNotice>
      ) : mode === "sistema" ? (
        <System vectors={u.value} probe={probe?.ok ? probe.value[0] : null} />
      ) : !w.ok ? (
        <InvalidNotice>{w.error}</InvalidNotice>
      ) : w.value[0].length !== u.value[0].length ? (
        <InvalidNotice>U y W tienen que estar en el mismo ℝⁿ: sus vectores necesitan el mismo número de coordenadas.</InvalidNotice>
      ) : (
        <Two u={u.value} w={w.value} probe={probe?.ok && probe.value[0].length === u.value[0].length ? probe.value[0] : null} />
      )}
    </ToolLayout>
  )
}

function System({ vectors, probe }: { vectors: ReturnType<typeof basisOf>; probe: ReturnType<typeof basisOf>[number] | null }) {
  const n = vectors[0].length
  const rank = dimension(vectors)
  const independent = rank === vectors.length
  const basis = basisOf(vectors)
  const relations = dependencies(vectors)
  const extension = extendToBasis(basis, n)
  return (
    <>
      <ResultCard label="Rango del sistema = dim ⟨v₁,…,vₖ⟩" statement={<span className="font-mono text-sm">{`${vectors.length} vectores de ℝ${n}`}</span>} value={String(rank)} detail={independent ? "Son linealmente independientes: forman una base de lo que generan." : `Son linealmente dependientes: hay ${vectors.length - rank} relación(es) independiente(s) entre ellos.`} />
      <SpanTex vectors={basis} label="\\text{Base (escalonada reducida)}" />
      <MathBlock tex={`\\text{Ecuaciones implícitas de }\\langle v_1,\\dots,v_k\\rangle:\\quad ${equationsTex(implicitEquations(basis, n))}`} />
      {relations.length > 0 && (
        <DataTable caption="Relaciones de dependencia: Σ cᵢ·vᵢ = 0" columns={["Relación", "Coeficientes (c₁,…,cₖ)"]} rows={relations.map((c, i) => ({ key: `${i}`, cells: [`#${i + 1}`, c.map((x) => (x.d === BigInt(1) ? String(x.n) : `${x.n}/${x.d}`)).join(", ")] }))} />
      )}
      {rank < n && <Callout>Para completar a una base de ℝ{n} basta añadir {extension.added.length === 1 ? "el vector" : "los vectores"} {extension.added.map((v) => `e${v.findIndex((x) => x.n !== BigInt(0)) + 1}`).join(", ")}.</Callout>}
      {probe && probe.length === n && <Callout>{contains(basis, probe) ? "El vector SÍ pertenece al subespacio generado." : "El vector NO pertenece al subespacio generado."}</Callout>}
    </>
  )
}

function Two({ u, w, probe }: { u: ReturnType<typeof basisOf>; w: ReturnType<typeof basisOf>; probe: ReturnType<typeof basisOf>[number] | null }) {
  const r = twoSubspaces(u, w)
  const n = r.n
  return (
    <>
      <ResultCard
        label="dim(U + W) = dim U + dim W − dim(U ∩ W)"
        statement={<span className="font-mono text-sm">{`${r.dimSum} = ${r.dimU} + ${r.dimW} − ${r.dimIntersection}`}</span>}
        value={r.supplementary ? "Suma directa y U ⊕ W = ℝⁿ" : r.direct ? "Suma directa (U ∩ W = {0})" : r.fullSpace ? "U + W = ℝⁿ, pero no es directa" : "No es directa ni llena el espacio"}
        detail={`En ℝ${n}: dim U = ${r.dimU}, dim W = ${r.dimW}, dim(U + W) = ${r.dimSum}, dim(U ∩ W) = ${r.dimIntersection}.`}
      />
      <SpanTex vectors={r.basisU} label="\\text{Base de }U" />
      <SpanTex vectors={r.basisW} label="\\text{Base de }W" />
      <SpanTex vectors={r.sum} label="\\text{Base de }U+W" />
      <SpanTex vectors={r.intersection} label="\\text{Base de }U\\cap W" />
      <MathBlock tex={`U:\\ ${equationsTex(r.equationsU)}\\qquad W:\\ ${equationsTex(r.equationsW)}`} />
      {probe && (
        <Callout>
          {`Vector ${probe.map((x) => (x.d === BigInt(1) ? String(x.n) : `${x.n}/${x.d}`)).join(", ")}: ${contains(r.basisU, probe) ? "está en U" : "no está en U"}, ${contains(r.basisW, probe) ? "está en W" : "no está en W"}, ${contains(r.sum, probe) ? "está en U + W" : "no está en U + W"}.`}
        </Callout>
      )}
    </>
  )
}
