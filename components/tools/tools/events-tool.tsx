"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { parseNumber } from "@/lib/tools/parse-number"
import { threeEvents, twoEvents } from "@/lib/tools/stats/events"

const MODES = [
  { value: "dos", label: "Dos sucesos A y B" },
  { value: "tres", label: "Tres sucesos A, B y C" },
] as const

const DEFAULTS = { modo: "dos", a: "0,5", b: "0,4", ab: "0,2", c: "0,5", ac: "0,25", bc: "0,25", abc: "0,25" }
const f = formatNumber

// Una probabilidad: decimal o fracción entre 0 y 1.
function probability(text: string, name: string): { value: number; error: null } | { value: null; error: string } {
  const v = parseNumber(text)
  if (v == null || v < 0 || v > 1) return { value: null, error: `${name} es una probabilidad entre 0 y 1.` }
  return { value: v, error: null }
}

export function EventsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = values.modo === "tres" ? "tres" : "dos"
  const p = { a: probability(values.a, "P(A)"), b: probability(values.b, "P(B)"), ab: probability(values.ab, "P(A∩B)"), c: probability(values.c, "P(C)"), ac: probability(values.ac, "P(A∩C)"), bc: probability(values.bc, "P(B∩C)"), abc: probability(values.abc, "P(A∩B∩C)") }
  const needed = mode === "dos" ? [p.a, p.b, p.ab] : Object.values(p)
  const firstError = needed.find((x) => x.error)?.error
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Cuántos sucesos" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="P(A)" value={values.a} onChange={(v) => setValue("a", v)} error={p.a.error} />
            <NumberField label="P(B)" value={values.b} onChange={(v) => setValue("b", v)} error={p.b.error} />
            <NumberField label="P(A ∩ B)" value={values.ab} onChange={(v) => setValue("ab", v)} error={p.ab.error} />
            {mode === "tres" && (
              <>
                <NumberField label="P(C)" value={values.c} onChange={(v) => setValue("c", v)} error={p.c.error} />
                <NumberField label="P(A ∩ C)" value={values.ac} onChange={(v) => setValue("ac", v)} error={p.ac.error} />
                <NumberField label="P(B ∩ C)" value={values.bc} onChange={(v) => setValue("bc", v)} error={p.bc.error} />
                <NumberField label="P(A ∩ B ∩ C)" value={values.abc} onChange={(v) => setValue("abc", v)} error={p.abc.error} />
              </>
            )}
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {firstError ? (
        <InvalidNotice>{firstError}</InvalidNotice>
      ) : mode === "dos" ? (
        <Two a={p.a.value!} b={p.b.value!} ab={p.ab.value!} />
      ) : (
        <Three e={{ pA: p.a.value!, pB: p.b.value!, pC: p.c.value!, pAB: p.ab.value!, pAC: p.ac.value!, pBC: p.bc.value!, pABC: p.abc.value! }} />
      )}
    </ToolLayout>
  )
}

function Two({ a, b, ab }: { a: number; b: number; ab: number }) {
  const r = twoEvents({ pA: a, pB: b, pAB: ab })
  if (!r.valid) return <InvalidNotice>{`Con P(A) = ${f(a)} y P(B) = ${f(b)}, P(A∩B) tiene que estar entre ${f(r.minAB)} y ${f(r.maxAB)}.`}</InvalidNotice>
  return (
    <>
      <ResultCard label="P(A ∪ B) = P(A) + P(B) − P(A ∩ B)" value={f(r.union)} detail={r.independent ? "A y B son independientes: P(A∩B) = P(A)·P(B)." : r.incompatible ? "A y B son incompatibles (P(A∩B) = 0), y por tanto dependientes si ambos tienen probabilidad positiva." : `A y B no son independientes: P(A∩B) − P(A)P(B) = ${f(r.dependence)} (${r.dependence > 0 ? "se favorecen" : "se perjudican"}).`} />
      <DataTable
        caption="Probabilidades derivadas"
        columns={["Suceso", "Probabilidad"]}
        rows={[
          { key: "ab", cells: ["A ∩ B", f(ab)] },
          { key: "ob", cells: ["Solo A: A ∩ B̄", f(r.onlyA)] },
          { key: "ba", cells: ["Solo B: Ā ∩ B", f(r.onlyB)] },
          { key: "ne", cells: ["Ninguno: Ā ∩ B̄ = 1 − P(A∪B)", f(r.neither)] },
          { key: "xor", cells: ["Exactamente uno de los dos", f(r.exactlyOne)] },
          { key: "ag", cells: ["P(A | B) = P(A∩B)/P(B)", r.aGivenB == null ? "—" : f(r.aGivenB)] },
          { key: "bg", cells: ["P(B | A) = P(A∩B)/P(A)", r.bGivenA == null ? "—" : f(r.bGivenA)] },
        ]}
      />
    </>
  )
}

function Three({ e }: { e: Parameters<typeof threeEvents>[0] }) {
  const r = threeEvents(e)
  if (!r.valid) return <InvalidNotice>Esas probabilidades son incoherentes: alguna de las ocho regiones del diagrama sale negativa.</InvalidNotice>
  return (
    <>
      <ResultCard label="P(A ∪ B ∪ C) por inclusión–exclusión" value={f(r.union)} detail={r.mutuallyIndependent ? "Los tres sucesos son independientes en conjunto." : r.pairwiseIndependent ? "Son independientes dos a dos, pero NO en conjunto: falta P(A∩B∩C) = P(A)P(B)P(C)." : `No son independientes (se cumplen ${r.conditionsMet} de las 4 igualdades).`} />
      <DataTable caption="Las ocho regiones del diagrama de Venn" columns={["Región", "Probabilidad"]} rows={r.atoms.map((a, i) => ({ key: `${i}`, cells: [a.label, f(a.probability)] }))} />
      <Callout>La independencia en conjunto exige las 4 igualdades: tres de pareja y la triple. Cumplir las de pareja no basta.</Callout>
    </>
  )
}
