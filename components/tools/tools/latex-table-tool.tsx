"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { CodeOutput } from "@/components/tools/code-output"
import { ToolActions } from "@/components/tools/copy-link-button"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseGrid, toLatex, type Align } from "@/lib/tools/latex/tables"

const DEFAULTS = { g: "Asignatura\tCréditos\tNota\nÁlgebra\t6\t8,5\nAnálisis\t6\t7,0\nTotal\t<\t7,75", style: "booktabs", align: "lcc", header: "si", vl: "no", cap: "", lab: "", esc: "si", cen: "no" }
const YES_NO = [
  { value: "si", label: "Sí" },
  { value: "no", label: "No" },
]
const TEXT_ALIGN = { l: "left", c: "center", r: "right" } as const

function mergedAfter(row: string[], c: number) {
  let n = 0
  while (row[c + 1 + n] === "<") n++
  return n
}

export function LatexTableTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const grid = useMemo(() => parseGrid(values.g), [values.g])
  const style = values.style === "tabular" ? "tabular" : "booktabs"
  const aligns = [...values.align.toLowerCase()].filter((c): c is Align => c === "l" || c === "c" || c === "r")
  const header = values.header !== "no"
  const code = useMemo(
    () => (grid.ok ? toLatex(grid.value, { style, align: aligns.length ? aligns : "l", header, verticalLines: values.vl === "si", caption: values.cap, label: values.lab, escape: values.esc !== "no", centering: values.cen === "si", mergeMarker: "<" }) : ""),
    [grid, style, values.align, header, values.vl, values.cap, values.lab, values.esc, values.cen], // eslint-disable-line react-hooks/exhaustive-deps
  )
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Datos de la tabla" value={values.g} onChange={(v) => setValue("g", v)} rows={8} error={grid.ok ? null : grid.error} hint="Pega desde Excel o una hoja de cálculo (tabuladores) o escribe un CSV con «;» o «,». Un «<» fusiona la celda con la de su izquierda." />
          <SelectField label="Estilo" value={style} onChange={(v) => setValue("style", v)} options={[{ value: "booktabs", label: "booktabs (toprule, midrule)" }, { value: "tabular", label: "tabular clásico (hline)" }]} />
          <TextField label="Alineación de columnas" value={values.align} onChange={(v) => setValue("align", v)} hint="Una letra por columna: l izquierda, c centro, r derecha. Una sola letra vale para todas." />
          <SelectField label="Primera fila en negrita" value={header ? "si" : "no"} onChange={(v) => setValue("header", v)} options={YES_NO} />
          {style === "tabular" && <SelectField label="Líneas verticales" value={values.vl === "si" ? "si" : "no"} onChange={(v) => setValue("vl", v)} options={YES_NO} />}
          <SelectField label="Escapar caracteres especiales (& % $ # _)" value={values.esc === "no" ? "no" : "si"} onChange={(v) => setValue("esc", v)} options={YES_NO} />
          <TextField label="Título (opcional)" value={values.cap} onChange={(v) => setValue("cap", v)} />
          <TextField label="Etiqueta (opcional)" value={values.lab} onChange={(v) => setValue("lab", v)} hint="Por ejemplo tab:notas." />
          <SelectField label="Centrar" value={values.cen === "si" ? "si" : "no"} onChange={(v) => setValue("cen", v)} options={YES_NO} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {grid.ok ? (
        <>
          <CodeOutput label="Código LaTeX" code={code} />
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Vista previa</h3>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full border-collapse text-sm">
                <tbody>
                  {grid.value.map((row, r) => (
                    <tr key={r} className={r === 0 && header ? "border-b-2 font-semibold" : "border-b"}>
                      {row.map((cell, c) =>
                        cell === "<" ? null : (
                          <td key={c} className="px-3 py-1.5" style={{ textAlign: TEXT_ALIGN[aligns[c] ?? aligns[0] ?? "l"] }} colSpan={1 + mergedAfter(row, c)}>
                            {cell}
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <InvalidNotice />
      )}
      <Callout>Con booktabs hay que cargar el paquete en el preámbulo: \usepackage&#123;booktabs&#125;. Las celdas combinadas usan \multicolumn y las líneas verticales solo existen en el estilo clásico, porque booktabs las desaconseja.</Callout>
    </ToolLayout>
  )
}
