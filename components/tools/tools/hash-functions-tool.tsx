"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { folding, MAX_STRING, MAX_TABLE, middleSquare, modular, parseKey, STRING_METHODS, stringHash, type HashResult, type StringMethod } from "@/lib/tools/structures/hash-functions"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const KINDS = [
  { value: "mod", label: "Entero: aritmética modular" },
  { value: "fold", label: "Entero: plegamiento" },
  { value: "mid", label: "Entero: mitad del cuadrado" },
  { value: "str", label: "Cadena" },
] as const

const DEFAULTS = { tipo: "str", n: "100", k: "445642", g: "3", s: "GATO", m: "weights32", lim: "3" }

export function HashFunctionsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const kind = KINDS.some((k) => k.value === values.tipo) ? (values.tipo as (typeof KINDS)[number]["value"]) : "str"
  const method = (STRING_METHODS.some((m) => m.value === values.m) ? values.m : "weights32") as StringMethod
  const size = parseIntegerIn(values.n, "El tamaño de la tabla", 2, MAX_TABLE)

  let result: HashResult | null = null
  let error: string | null = null
  let formula = ""
  if (!size.ok) error = size.error
  else if (kind === "str") {
    const limit = parseIntegerIn(values.lim, "El límite k", 1, MAX_STRING)
    if (!values.s) error = "Escribe una cadena."
    else if (values.s.length > MAX_STRING) error = `La cadena no puede tener más de ${MAX_STRING} caracteres.`
    else if (!limit.ok) error = limit.error
    else {
      result = stringHash(values.s, size.value, method, limit.value)
      formula = `h("${values.s}")`
    }
  } else {
    const key = parseKey(values.k)
    if (!key.ok) error = key.error
    else if (kind === "mod") result = modular(key.value, size.value)
    else if (kind === "mid") result = middleSquare(key.value, size.value)
    else {
      const group = parseIntegerIn(values.g, "Los dígitos por parte", 1, 18)
      if (!group.ok) error = group.error
      else result = folding(key.value, size.value, group.value)
    }
    formula = `h(${values.k.trim()})`
  }

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Función hash" value={kind} onChange={(v) => setValue("tipo", v)} options={KINDS} />
          <NumberField label="Tamaño de la tabla n" value={values.n} onChange={(v) => setValue("n", v)} hint="Conviene un número primo." />
          {kind === "str" ? (
            <>
              <TextField label="Cadena" value={values.s} onChange={(v) => setValue("s", v)} />
              <SelectField label="Método" value={method} onChange={(v) => setValue("m", v)} options={STRING_METHODS} />
              {method === "weights27" && <NumberField label="Letras que se usan (k)" value={values.lim} onChange={(v) => setValue("lim", v)} />}
            </>
          ) : (
            <>
              <NumberField label="Clave" value={values.k} onChange={(v) => setValue("k", v)} />
              {kind === "fold" && <NumberField label="Dígitos por parte" value={values.g} onChange={(v) => setValue("g", v)} hint="Se parte de izquierda a derecha; la última parte lleva lo que sobre." />}
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {result ? (
        <>
          <ResultCard label="Posición en la tabla" statement={<span className="font-mono text-sm">{formula}</span>} value={String(result.value)} detail={`Entre 0 y ${size.ok ? size.value - 1 : "n − 1"}.`} />
          <DataTable caption="Cálculo" columns={["Paso", "Operación"]} rows={result.steps.map((text, i) => ({ key: i, cells: [String(i + 1), <span key="t" className="block text-left font-mono break-all">{text}</span>] }))} />
        </>
      ) : (
        <InvalidNotice>{error}</InvalidNotice>
      )}
    </ToolLayout>
  )
}
