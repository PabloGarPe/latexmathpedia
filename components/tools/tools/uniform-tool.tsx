"use client"

import { useCallback, useMemo } from "react"
import { CONTINUOUS_DEFAULTS, ContinuousFields, ContinuousResults } from "@/components/tools/continuous-results"
import { ToolActions } from "@/components/tools/copy-link-button"
import { NumberField } from "@/components/tools/fields"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { texNumber } from "@/lib/tools/format"
import { uniform } from "@/lib/tools/stats/continuous"
import { parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { ...CONTINUOUS_DEFAULTS, min: "0", max: "10", x: "3", a: "2", b: "5" }

export function UniformTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const low = parseReal(values.min, "El mínimo")
  const high = parseReal(values.max, "El máximo")
  const from = low.ok ? low.value : null
  const to = high.ok ? high.value : null
  const valid = from != null && to != null && to > from
  const distribution = useMemo(() => (valid ? uniform(from, to) : null), [valid, from, to])
  const domain = useCallback((): [number, number] => {
    const margin = ((to ?? 1) - (from ?? 0)) * 0.15
    return [(from ?? 0) - margin, (to ?? 1) + margin]
  }, [from, to])

  return (
    <ToolLayout
      inputs={
        <>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Mínimo (α)" value={values.min} onChange={(v) => setValue("min", v)} error={low.ok ? null : low.error} />
            <NumberField label="Máximo (β)" value={values.max} onChange={(v) => setValue("max", v)} error={!high.ok ? high.error : from != null && high.value <= from ? "β tiene que ser mayor que α." : null} />
          </div>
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
        chartLabel={`Densidad de la uniforme entre ${from} y ${to} con la zona calculada resaltada`}
        cdfTex={(x) =>
          x <= (from ?? 0) ? "0" : x >= (to ?? 0) ? "1" : `\\frac{${texNumber(x)}-(${texNumber(from ?? 0)})}{${texNumber(to ?? 0)}-(${texNumber(from ?? 0)})}`
        }
      />
    </ToolLayout>
  )
}
