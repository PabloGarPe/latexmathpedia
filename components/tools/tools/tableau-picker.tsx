"use client"

import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { texNumber } from "@/lib/tools/format"
import { collocation, parseNodes, parseTableau, PRESETS, type Tableau, type TableauTex } from "@/lib/tools/numeric/butcher"

// La tabla de Butcher de las dos herramientas de Runge-Kutta: un método conocido, una escrita a mano o
// la de colocación en unos nodos.

export type PickerValues = { metodo: string; tabla: string; nodos: string }
export const PICKER_DEFAULTS: PickerValues = { metodo: "rk4", tabla: "", nodos: "1/2-sqrt(3)/6 1/2+sqrt(3)/6" }

const OPTIONS = [...PRESETS.map(({ id, label }) => ({ value: id as string, label: label as string })), { value: "nodos", label: "Construir desde los nodos" }, { value: "propia", label: "Tabla propia" }]

const preset = (id: string) => PRESETS.find((item) => item.id === id)

// Un número como fracción si lo es con un denominador razonable.
export function rationalTex(value: number) {
  for (let d = 1; d <= 720; d++) {
    const n = Math.round(value * d)
    if (Math.abs(value * d - n) < 1e-9) return d === 1 ? String(n) : `${n < 0 ? "-" : ""}\\frac{${Math.abs(n)}}{${d}}`
  }
  return texNumber(value, 6)
}

export function resolveTableau({ metodo, tabla, nodos }: PickerValues): { ok: true; value: Tableau; tex: TableauTex } | { ok: false; error: string } {
  if (metodo === "nodos") {
    const nodes = parseNodes(nodos)
    if (!nodes.ok) return nodes
    const built = collocation(nodes.value)
    if (!built) return { ok: false, error: "Con esos nodos no se puede construir la tabla." }
    return { ok: true, value: built, tex: { c: built.c.map(rationalTex), a: built.a.map((row) => row.map(rationalTex)), b: built.b.map(rationalTex) } }
  }
  return parseTableau(metodo === "propia" ? tabla : (preset(metodo) ?? preset("rk4")!).text)
}

export const tableauTex = ({ c, a, b }: TableauTex) =>
  `\\begin{array}{c|${"c".repeat(b.length)}}${a.map((row, i) => `${c[i]}&${row.join("&")}`).join("\\\\[4pt]")}\\\\[4pt]\\hline&${b.join("&")}\\end{array}`

export function TableauPicker({ values, setValue, error }: { values: PickerValues; setValue: (key: keyof PickerValues, value: string) => void; error: string | null }) {
  const method = OPTIONS.some((item) => item.value === values.metodo) ? values.metodo : "rk4"
  const text = method === "propia" ? values.tabla : (preset(method)?.text ?? "")
  return (
    <>
      <SelectField
        label="Método"
        value={method}
        onChange={(v) => {
          // Al pasar a «Tabla propia» se parte de la que se estaba viendo.
          if (v === "propia" && values.tabla === "") setValue("tabla", text)
          setValue("metodo", v)
        }}
        options={OPTIONS}
      />
      {method === "nodos" ? (
        <TextField label="Nodos cᵢ" value={values.nodos} onChange={(v) => setValue("nodos", v)} error={error} hint="Ej.: 1/2, o 0 1, o 1/2-sqrt(3)/6 1/2+sqrt(3)/6." />
      ) : (
        <TextAreaField
          label="Tabla de Butcher"
          value={text}
          onChange={(v) => {
            setValue("tabla", v)
            setValue("metodo", "propia")
          }}
          rows={Math.min(8, Math.max(3, text.split("\n").length + 1))}
          error={error}
          hint="Una línea «c | a…» por etapa y al final «| b…»."
        />
      )}
    </>
  )
}
