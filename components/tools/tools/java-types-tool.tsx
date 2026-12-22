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
import { analyzeCatches, checkAssignment, checkCast, isChecked, parseHierarchy, STANDARD_EXCEPTIONS, supertypes, type Hierarchy } from "@/lib/tools/programming/java-types"

const MODES = [
  { value: "cast", label: "Cast: ¿compila y funciona?" },
  { value: "asignacion", label: "Asignación: Tipo x = expresión" },
  { value: "catch", label: "Excepciones: qué catch captura" },
] as const

const ZOO = "Animal\ninterface Mascota\nPerro extends Animal implements Mascota\nPastor extends Perro\nGato extends Animal"
const DEFAULTS = { modo: "cast", jerarquia: ZOO, estatico: "Animal", objetivo: "Perro", dinamico: "Gato", lanzada: "NumberFormatException", catches: "IllegalArgumentException, Exception" }

export function JavaTypesTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = (MODES.some((m) => m.value === values.modo) ? values.modo : "cast") as (typeof MODES)[number]["value"]
  const h = useMemo(() => parseHierarchy(mode === "catch" ? `${STANDARD_EXCEPTIONS}\n${values.jerarquia.split("\n").filter((l) => !/^\s*(Throwable|Exception|Error|RuntimeException)\b/.test(l)).join("\n")}` : values.jerarquia), [mode, values.jerarquia])
  const names = h.ok ? [...h.value.keys()].sort() : []
  const options = names.map((n) => ({ value: n, label: n }))
  const pick = (key: "estatico" | "objetivo" | "dinamico") => (names.includes(values[key]) ? values[key] : names[0] ?? "")
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué comprobar" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode !== "catch" && (
            <TextAreaField label="Jerarquía de tipos" value={values.jerarquia} onChange={(v) => setValue("jerarquia", v)} rows={7} error={h.ok ? null : h.error} hint="Una línea por tipo: «Perro extends Animal implements Mascota» o «interface Mascota». Declara primero los supertipos." />
          )}
          {mode === "cast" && h.ok && (
            <>
              <SelectField label="Tipo estático de la expresión" value={pick("estatico")} onChange={(v) => setValue("estatico", v)} options={options} />
              <SelectField label="Tipo del cast (Tipo) e" value={pick("objetivo")} onChange={(v) => setValue("objetivo", v)} options={options} />
              <SelectField label="Clase real del objeto" value={pick("dinamico")} onChange={(v) => setValue("dinamico", v)} options={options} />
            </>
          )}
          {mode === "asignacion" && h.ok && (
            <>
              <SelectField label="Tipo declarado (Tipo x = …)" value={pick("objetivo")} onChange={(v) => setValue("objetivo", v)} options={options} />
              <SelectField label="Tipo estático de la expresión" value={pick("estatico")} onChange={(v) => setValue("estatico", v)} options={options} />
            </>
          )}
          {mode === "catch" && (
            <>
              <TextField label="Excepción lanzada" value={values.lanzada} onChange={(v) => setValue("lanzada", v)} error={h.ok && !h.value.has(values.lanzada.trim()) ? "No está en la jerarquía de excepciones." : null} hint="Estándar: Throwable, Exception, Error, RuntimeException, IOException, FileNotFoundException, IllegalArgumentException, NumberFormatException, NullPointerException, ArithmeticException, IndexOutOfBoundsException, ClassCastException…" />
              <TextField label="Bloques catch, en orden" value={values.catches} onChange={(v) => setValue("catches", v)} hint="Los tipos separados por comas, en el orden en que se escriben." />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {h.ok && names.length > 0 ? mode === "cast" ? <CastResult h={h.value} s={pick("estatico")} t={pick("objetivo")} d={pick("dinamico")} /> : mode === "asignacion" ? <AssignResult h={h.value} declared={pick("objetivo")} expr={pick("estatico")} /> : <CatchResult h={h.value} thrown={values.lanzada.trim()} catches={values.catches.split(",").map((c) => c.trim()).filter(Boolean)} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function CastResult({ h, s, t, d }: { h: Hierarchy; s: string; t: string; d: string }) {
  const r = checkCast(h, s, t, d)
  const value = !r.compiles ? "No compila" : r.runtimeOk === null ? "Combinación imposible" : r.runtimeOk ? "Funciona" : "ClassCastException"
  return (
    <>
      <ResultCard label={`${s} e = new ${d}();  (${t}) e`} value={value} detail={r.text} />
      <DataTable caption="Supertipos de cada clase" columns={["Tipo", "Es subtipo de"]} rows={[s, t, d].filter((x, i, a) => a.indexOf(x) === i).map((x) => ({ key: x, cells: [x, supertypes(h, x).join(" → ")] }))} />
      <Callout>El compilador solo mira el tipo estático; el tipo dinámico (la clase del objeto) se mira en ejecución. Por eso un down-cast puede compilar y fallar al ejecutarse.</Callout>
    </>
  )
}

function AssignResult({ h, declared, expr }: { h: Hierarchy; declared: string; expr: string }) {
  const r = checkAssignment(h, declared, expr)
  return <ResultCard label={`${declared} x = (expresión de tipo ${expr});`} value={r.ok ? "Compila" : "No compila"} detail={r.text} />
}

function CatchResult({ h, thrown, catches }: { h: Hierarchy; thrown: string; catches: string[] }) {
  const missing = [thrown, ...catches].find((x) => !h.has(x))
  if (!thrown || catches.length === 0 || missing) return <InvalidNotice>{missing ? `${missing} no está en la jerarquía de excepciones.` : "Escribe la excepción lanzada y al menos un catch."}</InvalidNotice>
  const r = analyzeCatches(h, thrown, catches)
  return (
    <>
      <ResultCard
        label={`throw new ${thrown}()`}
        value={r.unreachable.length > 0 ? "No compila" : r.handledBy === null ? "No se captura" : `La captura catch (${catches[r.handledBy]})`}
        detail={r.unreachable.length > 0 ? `Error de compilación: el catch de ${catches[r.unreachable[0].index]} es inalcanzable porque ${catches[r.unreachable[0].shadowedBy]} ya captura todas sus excepciones. Los catch van de lo más específico a lo más general.` : r.handledBy === null ? `Ningún catch captura una ${thrown}: se propaga al método que llamó${r.checked ? " (y, al ser comprobada, el método debería declararla con throws)" : ""}.` : `Se ejecuta el primer catch cuyo tipo es supertipo de ${thrown}.`}
      />
      <DataTable caption="Cada catch" columns={["Orden", "Tipo", "Estado"]} rows={catches.map((c, i) => ({ key: i, cells: [String(i + 1), c, r.unreachable.some((u) => u.index === i) ? "Inalcanzable" : r.handledBy === i ? "Captura" : "No se usa"], highlighted: r.handledBy === i }))} />
      <p className="text-sm text-muted-foreground">{thrown} es una excepción {isChecked(h, thrown) ? "comprobada (hay que capturarla o declararla con throws)" : "no comprobada (RuntimeException o Error)"}. Cadena: {supertypes(h, thrown).join(" → ")}.</p>
    </>
  )
}
