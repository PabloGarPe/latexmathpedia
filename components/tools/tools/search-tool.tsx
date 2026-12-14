"use client"

import { useMemo } from "react"
import { ArrayStrip } from "@/components/tools/array-strip"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Stepper } from "@/components/tools/stepper"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { binarySearch, linearSearch } from "@/lib/tools/algorithms/search"
import { MAX_SORT_ITEMS } from "@/lib/tools/algorithms/sorting"
import { parseNumber, parseNumberList } from "@/lib/tools/parse-number"
import { stepIndex } from "@/lib/tools/structures/ops"

const DEFAULTS = { datos: "2 5 8 12 16 23 38 56 72 91", valor: "23", alg: "binary", paso: "0" }

const ALGORITHMS = [
  { value: "binary", label: "Búsqueda binaria" },
  { value: "linear", label: "Búsqueda lineal (secuencial)" },
] as const

export function SearchTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const algorithm = values.alg === "linear" ? "linear" : "binary"
  const list = useMemo(() => parseNumberList(values.datos), [values.datos])
  const target = parseNumber(values.valor)
  const error = list.invalid !== null ? `«${list.invalid}» no es un número.` : list.values.length < 1 ? "Escribe al menos un número." : list.values.length > MAX_SORT_ITEMS ? `Como mucho ${MAX_SORT_ITEMS} números.` : null
  const data = error ? null : list.values
  const alreadySorted = data ? data.every((value, i) => i === 0 || data[i - 1] <= value) : true
  const array = useMemo(() => (data ? (algorithm === "binary" ? [...data].sort((a, b) => a - b) : data) : []), [data, algorithm])
  const result = useMemo(() => (data && target !== null ? (algorithm === "binary" ? binarySearch(array, target) : linearSearch(array, target)) : null), [data, array, target, algorithm])
  const current = result ? stepIndex(values.paso, result.steps.length) : 0
  const step = result?.steps[current]
  const n = array.length

  // Lo que se ve en cada paso: el tramo candidato, la posición comparada y, si es el final, la encontrada.
  const dimmed = step && algorithm === "binary" ? array.flatMap((_, i) => (i < step.low || i > step.high ? [i] : [])) : step && algorithm === "linear" && step.index !== null ? array.flatMap((_, i) => (i < step.index! ? [i] : [])) : []
  const isLast = result ? current === result.steps.length - 1 : false
  const hit = isLast && result?.foundAt !== null && result?.foundAt !== undefined

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Algoritmo" value={algorithm} onChange={(v) => { setValue("alg", v); setValue("paso", "0") }} options={ALGORITHMS} />
          <TextField label="Datos" value={values.datos} onChange={(v) => { setValue("datos", v); setValue("paso", "0") }} error={error} hint={`Hasta ${MAX_SORT_ITEMS} números separados por espacios.`} />
          <NumberField label="Valor a buscar" value={values.valor} onChange={(v) => { setValue("valor", v); setValue("paso", "0") }} error={target === null ? "Escribe un número." : null} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {data && target !== null && result && step ? (
        <>
          <ResultCard
            label={`${algorithm === "binary" ? "Búsqueda binaria" : "Búsqueda lineal"} · paso ${current} de ${result.steps.length - 1}`}
            value={isLast ? (result.foundAt !== null ? `Está en la posición ${result.foundAt}` : "No está") : `${step.comparisons} ${step.comparisons === 1 ? "comparación" : "comparaciones"}`}
            detail={step.note}
          />
          {algorithm === "binary" && !alreadySorted && <Callout tone="warning">La búsqueda binaria necesita el array ordenado, así que se ha ordenado antes: {array.join(", ")}.</Callout>}
          <Stepper count={result.steps.length} index={current} onChange={(i) => setValue("paso", String(i))} />
          <div className="rounded-lg border bg-card p-3">
            <ArrayStrip values={array} highlight={step.index !== null && !hit ? [step.index] : []} success={hit ? [result.foundAt!] : []} dimmed={dimmed} label="Array en el que se busca" />
            <p className="mt-2 text-xs text-muted-foreground">
              Naranja: la posición que se compara · verde: encontrado · tachado y gris: ya descartado.
              {algorithm === "binary" && step.index !== null ? ` Tramo candidato: de ${step.low} a ${step.high}.` : ""}
            </p>
          </div>
          <StatGrid>
            <Stat label="Comparaciones hasta aquí" value={String(step.comparisons)} />
            <Stat label="Elementos" value={String(n)} />
            <Stat label={algorithm === "binary" ? "Máximo posible (⌊log₂ n⌋ + 1)" : "Máximo posible (n)"} value={String(algorithm === "binary" ? Math.floor(Math.log2(Math.max(n, 1))) + 1 : n)} />
          </StatGrid>
          <DataTable
            caption="Cuánto cuesta cada método con este array (comparaciones en el peor caso)"
            columns={["Método", "Peor caso", "Esta búsqueda"]}
            rows={[
              { key: "lineal", highlighted: algorithm === "linear", cells: ["Lineal", String(n), String(linearSearch(array, target).comparisons)] },
              { key: "binaria", highlighted: algorithm === "binary", cells: ["Binaria (ordenado)", String(Math.floor(Math.log2(Math.max(n, 1))) + 1), String(binarySearch([...array].sort((a, b) => a - b), target).comparisons)] },
            ]}
          />
        </>
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}
