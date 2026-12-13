"use client"

import { useCallback, useMemo } from "react"
import { CONTINUOUS_DEFAULTS, ContinuousFields, ContinuousResults } from "@/components/tools/continuous-results"
import { ToolActions } from "@/components/tools/copy-link-button"
import { NumberField } from "@/components/tools/fields"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { F_MAX_DF, fisher } from "@/lib/tools/stats/continuous"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const DEFAULTS = { ...CONTINUOUS_DEFAULTS, gl1: "5", gl2: "10", x: "3,326", a: "0,5", b: "2" }

export function FisherTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const first = parseIntegerIn(values.gl1, "ν₁", 1, F_MAX_DF)
  const second = parseIntegerIn(values.gl2, "ν₂", 1, F_MAX_DF)
  const d1 = first.ok ? first.value : null
  const d2 = second.ok ? second.value : null
  const distribution = useMemo(() => (d1 == null || d2 == null ? null : fisher(d1, d2)), [d1, d2])
  // Con 1 o 2 grados en el numerador la densidad se dispara en 0: se empieza algo después.
  const domain = useCallback(
    (edges: number[]): [number, number] => {
      const to = Math.max(distribution ? Math.min(distribution.quantile(0.98), 50) : 5, ...edges.map((edge) => edge * 1.2))
      return [d1 != null && d1 <= 2 ? to / 200 : 0, to]
    },
    [distribution, d1],
  )

  return (
    <ToolLayout
      inputs={
        <>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="G. l. numerador (ν₁)" value={values.gl1} onChange={(v) => setValue("gl1", v)} error={first.ok ? null : first.error} />
            <NumberField label="G. l. denominador (ν₂)" value={values.gl2} onChange={(v) => setValue("gl2", v)} error={second.ok ? null : second.error} />
          </div>
          <ContinuousFields name="F" values={values} onChange={setValue} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      <ContinuousResults
        name="F"
        values={values}
        distribution={distribution}
        domain={domain}
        chartLabel={`Densidad de la F de Fisher con ${d1} y ${d2} grados de libertad con la zona calculada resaltada`}
        cdfTex={(x) => `F_{${d1},${d2}}(${String(Number(x.toPrecision(6))).replace(".", "{,}")})`}
      />
    </ToolLayout>
  )
}
