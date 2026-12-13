"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { NegativeBinomialBody, NegativeBinomialFields } from "@/components/tools/negative-binomial-form"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"

const DEFAULTS = { p: "0,2", cuenta: "ensayos", modo: "eq", k: "3", a: "2", b: "5" }

// La geométrica es la binomial negativa que espera un solo éxito.
export function GeometricTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  return (
    <ToolLayout
      inputs={
        <>
          <NegativeBinomialFields values={values} onChange={setValue} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      <NegativeBinomialBody values={{ ...values, r: "1" }} />
    </ToolLayout>
  )
}
