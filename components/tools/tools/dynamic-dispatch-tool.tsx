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
import { isSubtype, parseHierarchy, parseMethods, resolveCall } from "@/lib/tools/programming/java-types"

const DEFAULTS = {
  jerarquia: "Animal\nPerro extends Animal\nPastor extends Perro",
  metodos: "Animal: hablar(), come(Animal)\nPerro: hablar(), come(Perro)",
  estatico: "Animal",
  dinamico: "Perro",
  metodo: "hablar",
  args: "",
}

const sig = (m: { owner: string; name: string; params: string[] }) => `${m.owner}.${m.name}(${m.params.join(", ")})`

export function DynamicDispatchTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const h = useMemo(() => parseHierarchy(values.jerarquia), [values.jerarquia])
  const methods = useMemo(() => (h.ok ? parseMethods(values.metodos, h.value) : null), [h, values.metodos])
  const names = h.ok ? [...h.value.keys()].filter((n) => n !== "Object" && h.value.get(n)!.kind === "class").sort() : []
  const options = names.map((n) => ({ value: n, label: n }))
  const pick = (key: "estatico" | "dinamico") => (names.includes(values[key]) ? values[key] : names[0] ?? "")
  const args = values.args.split(",").map((a) => a.trim()).filter(Boolean)
  const call = h.ok && methods?.ok && names.length > 0 ? resolveCall(h.value, methods.value, pick("estatico"), pick("dinamico"), values.metodo.trim(), args) : null
  const wrongDynamic = h.ok && call && !(h.value && pick("dinamico") && isSubtype(h.value, pick("dinamico"), pick("estatico")))
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Jerarquía de clases" value={values.jerarquia} onChange={(v) => setValue("jerarquia", v)} rows={5} error={h.ok ? null : h.error} hint="Una línea por clase: «Perro extends Animal»." />
          <TextAreaField label="Métodos de cada clase" value={values.metodos} onChange={(v) => setValue("metodos", v)} rows={5} error={methods && !methods.ok ? methods.error : null} hint="«Clase: metodo(Tipo, Tipo), otro()». Una redefinición es el mismo nombre y los mismos parámetros en una subclase." />
          {names.length > 0 && (
            <>
              <SelectField label="Tipo estático del receptor (Tipo x)" value={pick("estatico")} onChange={(v) => setValue("estatico", v)} options={options} />
              <SelectField label="Clase real del objeto (new Clase())" value={pick("dinamico")} onChange={(v) => setValue("dinamico", v)} options={options} />
            </>
          )}
          <TextField label="Método llamado" value={values.metodo} onChange={(v) => setValue("metodo", v)} />
          <TextField label="Tipos estáticos de los argumentos" value={values.args} onChange={(v) => setValue("args", v)} hint="Separados por comas; vacío si no hay. Admite también int, double…" />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {call ? (
        "error" in call.compileTime ? (
          <ResultCard label="Compilación" value="No compila" detail={call.compileTime.error} />
        ) : (
          <>
            <ResultCard
              label={`${pick("estatico")} x = new ${pick("dinamico")}();  x.${values.metodo.trim()}(${args.join(", ")})`}
              value={call.runtime ? `Se ejecuta ${sig(call.runtime)}` : "Sin implementación"}
              detail={wrongDynamic ? `Aviso: ${pick("dinamico")} no es subtipo de ${pick("estatico")}, así que esa asignación no compilaría.` : call.runtime ? `En compilación se elige la firma ${call.compileTime.method.name}(${call.compileTime.method.params.join(", ")}) por los tipos estáticos; en ejecución se busca esa firma empezando por ${pick("dinamico")}.` : "La firma elegida es abstracta o no tiene cuerpo en la cadena de herencia del objeto."}
            />
            <DataTable caption="Candidatos aplicables en compilación (sobrecarga)" columns={["Método", "Elegido"]} rows={call.compileTime.candidates.map((c) => ({ key: sig(c), cells: [sig(c), c === (call.compileTime as { method: unknown }).method ? "Sí (el más específico)" : "No"], highlighted: c === (call.compileTime as { method: unknown }).method }))} />
            <p className="text-sm text-muted-foreground">Búsqueda en ejecución: {call.path.join(" → ")}.</p>
            <Callout>La <strong>sobrecarga</strong> se decide al compilar con los tipos estáticos (de los argumentos y del receptor); la <strong>redefinición</strong> se decide al ejecutar con el tipo dinámico del receptor (enlace dinámico).</Callout>
          </>
        )
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

