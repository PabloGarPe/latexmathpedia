"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { CodeOutput } from "@/components/tools/code-output"
import { ToolActions } from "@/components/tools/copy-link-button"
import { NumberField, SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { ENVIRONMENTS, matrixFormTex, matrixLatex, parseRaw, parseSystem, systemLatex, type MatrixEnvironment } from "@/lib/tools/latex/matrix-latex"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const DEFAULTS = { mode: "matriz", m: "1 2 3\n4 5 6\n7 8 9", env: "pmatrix", aug: "0", s: "2x + 3y - z = 5\nx - y + 2z = 1\n3x + y = 4", style: "cases" }

export function MatrixLatexTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const isSystem = values.mode === "sistema"
  const env = (ENVIRONMENTS as readonly string[]).includes(values.env) ? (values.env as MatrixEnvironment) : "pmatrix"
  const aug = parseIntegerIn(values.aug, "La columna de la barra", 0, 11)
  const raw = useMemo(() => parseRaw(values.m), [values.m])
  const system = useMemo(() => parseSystem(values.s), [values.s])
  const style = values.style === "aligned" || values.style === "array" ? values.style : "cases"
  const outputs = useMemo(() => {
    if (isSystem && system.ok) return [{ label: style === "array" ? "Matriz ampliada" : "Sistema de ecuaciones", code: systemLatex(system.value, style) }, { label: "Forma matricial Ax = b", code: matrixFormTex(system.value) }]
    if (!isSystem && raw.ok && aug.ok) return [{ label: "Matriz", code: matrixLatex(raw.value, env, aug.value || null) }]
    return null
  }, [isSystem, system, raw, aug, env, style])
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Convertir" value={isSystem ? "sistema" : "matriz"} onChange={(v) => setValue("mode", v)} options={[{ value: "matriz", label: "Una matriz" }, { value: "sistema", label: "Un sistema de ecuaciones" }]} />
          {isSystem ? (
            <>
              <TextAreaField label="Ecuaciones (una por línea)" value={values.s} onChange={(v) => setValue("s", v)} rows={5} error={system.ok ? null : system.error} hint="Por ejemplo 2x + 3y = 5. Admite fracciones, decimales y variables con subíndice (x1, x2)." />
              <SelectField label="Escribirlo como" value={style} onChange={(v) => setValue("style", v)} options={[{ value: "cases", label: "Sistema con llave (cases)" }, { value: "aligned", label: "Alineado por el igual" }, { value: "array", label: "Matriz ampliada" }]} />
            </>
          ) : (
            <>
              <TextAreaField label="Matriz" value={values.m} onChange={(v) => setValue("m", v)} rows={5} error={raw.ok ? null : raw.error} hint="Una fila por línea, valores separados por espacios. Valen 1/2, sqrt(2), pi, x1…" />
              <SelectField label="Delimitadores" value={env} onChange={(v) => setValue("env", v)} options={ENVIRONMENTS.map((e) => ({ value: e, label: e }))} />
              <NumberField label="Barra vertical tras la columna (0 = ninguna)" value={values.aug} onChange={(v) => setValue("aug", v)} error={aug.ok ? null : aug.error} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {outputs ? (
        outputs.map((o) => (
          <div key={o.label} className="space-y-2">
            <CodeOutput label={o.label} code={o.code} />
            <MathBlock tex={o.code} />
          </div>
        ))
      ) : (
        <InvalidNotice />
      )}
      <Callout>Los entornos pmatrix, bmatrix… necesitan el paquete amsmath. La matriz ampliada usa array con una barra entre los coeficientes y los términos independientes. Todo se escribe aquí mismo, sin enviar nada a ningún servidor.</Callout>
    </ToolLayout>
  )
}
