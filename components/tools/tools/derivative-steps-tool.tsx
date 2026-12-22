"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { derive, MAX_ORDER, VARIABLES } from "@/lib/tools/numeric/derivation-steps"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const DEFAULTS = { f: "x^2*sin(3*x)", v: "x", n: "1" }

export function DerivativeStepsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const order = parseIntegerIn(values.n, "El orden", 1, MAX_ORDER)
  const variable = (VARIABLES as readonly string[]).includes(values.v) ? values.v : "x"
  const result = useMemo(() => (order.ok ? derive(values.f, variable, order.value) : null), [values.f, variable, order])
  const prime = (k: number) => (variable === "x" ? (k <= 3 ? `f${"′".repeat(k)}(x)` : `f^{(${k})}(x)`) : `\\frac{\\partial^{${k}} f}{\\partial ${variable}^{${k}}}`)
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Función" value={values.f} onChange={(v) => setValue("f", v)} error={result && !result.ok ? result.error : null} hint="Variables x, y, z o t; las demás se tratan como constantes (derivada parcial). Funciones: sin, cos, tan, exp, ln, sqrt, atan…" />
          <SelectField label="Derivar respecto a" value={variable} onChange={(v) => setValue("v", v)} options={VARIABLES.map((v) => ({ value: v, label: v }))} />
          <NumberField label="Orden de la derivada" value={values.n} onChange={(v) => setValue("n", v)} error={order.ok ? null : order.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {result && result.ok ? (
        <>
          <ResultCard
            statement={<MathBlock tex={`\\frac{d${result.value.order > 1 ? `^{${result.value.order}}` : ""}}{d${variable}${result.value.order > 1 ? `^{${result.value.order}}` : ""}}\\left(${result.value.function}\\right)`} />}
            label={result.value.order > 1 ? `Derivada de orden ${result.value.order}` : "Derivada"}
            value="Resultado"
            detail="Simplificada con las reglas de signo, potencia y constantes."
          />
          <MathBlock tex={`${prime(result.value.order)}=${result.value.resultTex}`} />
          <div className="space-y-2">
            <p className="text-sm font-semibold">Reglas aplicadas a la primera derivada, de fuera hacia dentro</p>
            {result.value.steps.map((s, i) => (
              <div key={i}>
                <p className="text-sm font-medium">
                  {i + 1}. {s.rule}
                </p>
                <MathBlock tex={s.tex} />
              </div>
            ))}
            {result.value.steps.length === 0 && <p className="text-sm text-muted-foreground">La función no depende de {variable}: su derivada es 0.</p>}
          </div>
          {result.value.chain.length > 1 && (
            <div className="space-y-1">
              <p className="text-sm font-semibold">Derivadas sucesivas</p>
              {result.value.chain.map((t, k) => (
                <MathBlock key={k} tex={`${prime(k + 1)}=${t}`} />
              ))}
            </div>
          )}
        </>
      ) : (
        <InvalidNotice />
      )}
      <Callout>Las reglas se señalan en el orden en que aparecen al recorrer la expresión de fuera hacia dentro; cada «u» o «w» es la subexpresión indicada. El resultado se simplifica (se quitan factores 1 y términos nulos), pero no se factoriza.</Callout>
    </ToolLayout>
  )
}
