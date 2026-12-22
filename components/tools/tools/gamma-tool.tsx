"use client"

import { useCallback, useMemo } from "react"
import { CONTINUOUS_DEFAULTS, ContinuousFields, ContinuousResults } from "@/components/tools/continuous-results"
import { ToolActions } from "@/components/tools/copy-link-button"
import { NumberField } from "@/components/tools/fields"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { gamma } from "@/lib/tools/stats/continuous"
import { parsePositive } from "@/lib/tools/stats/inputs"

const DEFAULTS = { ...CONTINUOUS_DEFAULTS, shape: "3", rate: "2", x: "1,5", a: "1", b: "2" }

export function GammaTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const shape = parsePositive(values.shape, "α")
  const rate = parsePositive(values.rate, "λ")
  const alpha = shape.ok ? shape.value : null
  const lambda = rate.ok ? rate.value : null
  const distribution = useMemo(() => (alpha == null || lambda == null ? null : gamma(alpha, lambda)), [alpha, lambda])
  const domain = useCallback((edges: number[]): [number, number] => [0, Math.max(((alpha ?? 1) + 5 * Math.sqrt(alpha ?? 1)) / (lambda ?? 1), ...edges.map((edge) => edge * 1.15))], [alpha, lambda])

  return (
    <ToolLayout
      inputs={
        <>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Forma (α)" value={values.shape} onChange={(v) => setValue("shape", v)} error={shape.ok ? null : shape.error} hint="Con α entero es la suma de α exponenciales (Erlang)." />
            <NumberField label="Tasa (λ)" value={values.rate} onChange={(v) => setValue("rate", v)} error={rate.ok ? null : rate.error} hint="La media es α/λ." />
          </div>
          <ContinuousFields name="X" values={values} onChange={setValue} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      <ContinuousResults name="X" values={values} distribution={distribution} domain={domain} chartLabel={`Densidad de la gamma de forma ${alpha} y tasa ${lambda} con la zona calculada resaltada`} cdfTex={() => "P(\\alpha,\\lambda x)"} />
    </ToolLayout>
  )
}
