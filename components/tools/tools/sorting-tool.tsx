"use client"

import { Shuffle } from "lucide-react"
import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { SortFigure } from "@/components/tools/sort-figure"
import { Stepper } from "@/components/tools/stepper"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { Button } from "@/components/ui/button"
import { MAX_SORT_ITEMS, runSort, SORT_ALGORITHMS, type SortAlgorithm } from "@/lib/tools/algorithms/sorting"
import { formatNumber } from "@/lib/tools/format"
import { parseNumberList } from "@/lib/tools/parse-number"
import { stepIndex } from "@/lib/tools/structures/ops"

const DEFAULTS = { datos: "5 2 9 1 7 3 8 6 4", alg: "bubble", paso: "0", vel: "400" }

const SPEEDS = [
  { value: "900", label: "Lenta" },
  { value: "400", label: "Normal" },
  { value: "120", label: "Rápida" },
  { value: "30", label: "Muy rápida" },
] as const

export function SortingTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const algorithm: SortAlgorithm = SORT_ALGORITHMS.some((item) => item.value === values.alg) ? (values.alg as SortAlgorithm) : "bubble"
  const list = useMemo(() => parseNumberList(values.datos), [values.datos])
  const error = list.invalid !== null ? `«${list.invalid}» no es un número.` : list.values.length < 2 ? "Escribe al menos dos números." : list.values.length > MAX_SORT_ITEMS ? `Como mucho ${MAX_SORT_ITEMS} números.` : null
  const data = error ? null : list.values
  const steps = useMemo(() => (data ? runSort(algorithm, data) : []), [data, algorithm])
  const all = useMemo(() => (data ? SORT_ALGORITHMS.map((item) => ({ item, last: runSort(item.value, data).at(-1)! })) : []), [data])
  const current = stepIndex(values.paso, steps.length || 1)
  const step = steps[current]
  const name = SORT_ALGORITHMS.find((item) => item.value === algorithm)!.label
  const speed = Number(values.vel) || 400

  const randomize = () => {
    const n = 10
    setValue("datos", Array.from({ length: n }, () => Math.floor(Math.random() * 90) + 10).join(" "))
    setValue("paso", "0")
  }

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Algoritmo" value={algorithm} onChange={(v) => { setValue("alg", v); setValue("paso", "0") }} options={SORT_ALGORITHMS} />
          <TextField label="Datos" value={values.datos} onChange={(v) => { setValue("datos", v); setValue("paso", "0") }} error={error} hint={`Entre 2 y ${MAX_SORT_ITEMS} números separados por espacios (decimales con coma).`} />
          <Button type="button" variant="outline" size="sm" onClick={randomize} className="cursor-pointer">
            <Shuffle aria-hidden="true" />
            Datos aleatorios
          </Button>
          <SelectField label="Velocidad de la reproducción" value={SPEEDS.some((item) => item.value === values.vel) ? values.vel : "400"} onChange={(v) => setValue("vel", v)} options={SPEEDS} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {data && step ? (
        <>
          <ResultCard label={`${name} · paso ${current} de ${steps.length - 1}`} value={`${step.comparisons} ${step.comparisons === 1 ? "comparación" : "comparaciones"}`} detail={step.note} />
          <Stepper count={steps.length} index={current} onChange={(i) => setValue("paso", String(i))} intervalMs={speed} />
          <SortFigure step={step} label={`Barras con los valores ${step.array.join(", ")}`} />
          <StatGrid>
            <Stat label="Comparaciones" value={String(step.comparisons)} />
            <Stat label="Intercambios" value={String(step.swaps)} />
            <Stat label="Escrituras (mezcla)" value={String(step.writes)} />
            <Stat label="Elementos" value={String(data.length)} />
          </StatGrid>
          <DataTable
            caption="El coste de cada algoritmo con estos mismos datos, hasta el final"
            columns={["Algoritmo", "Comparaciones", "Intercambios", "Escrituras"]}
            rows={all.map(({ item, last }) => ({ key: item.value, highlighted: item.value === algorithm, cells: [item.short, formatNumber(last.comparisons), formatNumber(last.swaps), formatNumber(last.writes)] }))}
          />
        </>
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}
