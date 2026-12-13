"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { NumberField } from "@/components/tools/fields"
import { NegativeBinomialBody, NegativeBinomialFields, parseSuccesses } from "@/components/tools/negative-binomial-form"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"

const DEFAULTS = { r: "3", p: "0,4", cuenta: "ensayos", modo: "eq", k: "7", a: "4", b: "8" }

export function NegativeBinomialTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const r = parseSuccesses(values.r)
  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="Éxitos que se esperan (r)" value={values.r} onChange={(v) => setValue("r", v)} error={r.ok ? null : r.error} />
          <NegativeBinomialFields values={values} onChange={setValue} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      <NegativeBinomialBody values={values} />
    </ToolLayout>
  )
}
