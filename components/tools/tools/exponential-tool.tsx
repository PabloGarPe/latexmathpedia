"use client"

import { useCallback, useMemo } from "react"
import { CONTINUOUS_DEFAULTS, ContinuousFields, ContinuousResults } from "@/components/tools/continuous-results"
import { ToolActions } from "@/components/tools/copy-link-button"
import { NumberField } from "@/components/tools/fields"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { texNumber } from "@/lib/tools/format"
import { exponential } from "@/lib/tools/stats/continuous"
import { parsePositive } from "@/lib/tools/stats/inputs"

const DEFAULTS = { ...CONTINUOUS_DEFAULTS, lambda: "0,5", x: "3", a: "1", b: "3" }

export function ExponentialTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const lambda = parsePositive(values.lambda, "λ")
  const rate = lambda.ok ? lambda.value : null
  const distribution = useMemo(() => (rate == null ? null : exponential(rate)), [rate])
  const domain = useCallback((edges: number[]): [number, number] => [0, Math.max(6 / (rate ?? 1), ...edges.map((edge) => edge * 1.15))], [rate])

  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="Tasa (λ)" value={values.lambda} onChange={(v) => setValue("lambda", v)} error={lambda.ok ? null : lambda.error} hint="Sucesos por unidad de tiempo; la media es 1/λ." />
          <ContinuousFields name="X" values={values} onChange={setValue} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      <ContinuousResults
        name="X"
        values={values}
        distribution={distribution}
        domain={domain}
        chartLabel={`Densidad de la exponencial de tasa ${rate} con la zona calculada resaltada`}
        cdfTex={(x) => (x <= 0 ? "0" : `1-e^{-${texNumber(rate ?? 0)}\\cdot ${texNumber(x)}}`)}
      />
    </ToolLayout>
  )
}
