"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { GroupLegend, KarnaughMap } from "@/components/tools/karnaugh-map"
import { ToolFigure } from "@/components/tools/tool-figure"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { compileExpression, formulaText, MAX_VARIABLES, minimize, parseIndexList, rowValues, truthTable } from "@/lib/tools/digital/boolean"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "expresion", label: "Una expresión" },
  { value: "minterminos", label: "Lista de minterminos" },
] as const
const FORMS = [
  { value: "sop", label: "Agrupar unos (suma de productos)" },
  { value: "pos", label: "Agrupar ceros (producto de sumas)" },
] as const

const DEFAULTS = { entrada: "expresion", f: "A'B + AB' + AB", vars: "4", m: "1 3 7 11 15", d: "", forma: "sop" }
const LETTERS = ["A", "B", "C", "D", "E", "F"]

export function BooleanTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = values.entrada === "minterminos" ? "minterminos" : "expresion"
  const form = values.forma === "pos" ? "pos" : "sop"

  const expression = useMemo(() => compileExpression(values.f), [values.f])
  const count = parseIntegerIn(values.vars, "El número de variables", 1, MAX_VARIABLES)
  const size = count.ok ? count.value : 1
  const minterms = parseIndexList(values.m, size)
  const dontCares = parseIndexList(values.d, size)
  const overlap = minterms.ok && dontCares.ok ? dontCares.value.find((row) => minterms.value.includes(row)) : undefined

  let problem: { variables: string[]; cells: string[] } | null = null
  if (mode === "expresion" && expression.ok) {
    problem = { variables: expression.variables, cells: truthTable(expression.node, expression.variables).map((value) => (value ? "1" : "0")) }
  } else if (mode === "minterminos" && count.ok && minterms.ok && dontCares.ok && overlap == null) {
    problem = {
      variables: LETTERS.slice(0, size),
      cells: Array.from({ length: 2 ** size }, (_, row) => (minterms.value.includes(row) ? "1" : dontCares.value.includes(row) ? "X" : "0")),
    }
  }

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Entrada" value={mode} onChange={(v) => setValue("entrada", v)} options={MODES} />
          {mode === "expresion" ? (
            <TextField label="Expresión" value={values.f} onChange={(v) => setValue("f", v)} error={expression.ok ? null : expression.error} hint="Y: AB, A·B, &. O: +, |. No: A', !A, ¬A. XOR: ^. También -> y <->." />
          ) : (
            <>
              <TextField label="Número de variables" value={values.vars} onChange={(v) => setValue("vars", v)} error={count.ok ? null : count.error} />
              <TextField label="Minterminos (valen 1)" value={values.m} onChange={(v) => setValue("m", v)} error={minterms.ok ? null : minterms.error} />
              <TextField label="Indiferentes (opcional)" value={values.d} onChange={(v) => setValue("d", v)} error={!dontCares.ok ? dontCares.error : overlap != null ? `El ${overlap} está también en los minterminos.` : null} />
            </>
          )}
          <SelectField label="En el mapa de Karnaugh" value={form} onChange={(v) => setValue("forma", v)} options={FORMS} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {problem ? <Results variables={problem.variables} cells={problem.cells} form={form} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ variables, cells, form }: { variables: string[]; cells: string[]; form: "sop" | "pos" }) {
  const rows = (value: string) => cells.flatMap((cell, row) => (cell === value ? [row] : []))
  const ones = rows("1")
  const zeros = rows("0")
  const dontCares = rows("X")
  const n = variables.length
  const sop = minimize(ones, dontCares, n)
  const pos = minimize(zeros, dontCares, n)
  const groups = form === "sop" ? sop.terms : pos.terms
  const d = dontCares.length ? ` + d(${dontCares.join(", ")})` : ""

  return (
    <>
      <ResultCard label="Suma de productos mínima" value={formulaText(sop.terms, variables, "sop")} />
      <ResultCard peek={false} label="Producto de sumas mínimo" value={formulaText(pos.terms, variables, "pos")} />
      {n > 0 && (
        <div className="space-y-1 rounded-xl border p-3 font-mono text-sm break-words">
          <p>
            f = Σm({ones.join(", ")}){d}
          </p>
          <p>
            f = ΠM({zeros.join(", ")}){d}
          </p>
          <p className="font-sans text-muted-foreground">
            {zeros.length === 0 ? "Es una tautología: nunca vale 0." : ones.length === 0 ? "Es una contradicción: nunca vale 1." : "Es contingente: según los valores, da 0 o 1."}
          </p>
        </div>
      )}
      {n >= 2 && n <= 5 ? (
        <ToolFigure className="overflow-x-auto" caption={<GroupLegend variables={variables} groups={groups} form={form} />}>
          <h2 className="mb-3 text-sm font-semibold text-foreground">Mapa de Karnaugh</h2>
          <KarnaughMap variables={variables} cells={cells} groups={groups} />
        </ToolFigure>
      ) : (
        n === 6 && <p className="text-sm text-muted-foreground">El mapa de Karnaugh se dibuja hasta 5 variables; la simplificación sí se calcula.</p>
      )}
      <DataTable
        caption="Tabla de verdad"
        columns={["m", ...variables, "f"]}
        rows={cells.map((cell, row) => {
          const values = rowValues(variables, row)
          return { key: row, highlighted: cell === "1", cells: [row, ...variables.map((name) => (values[name] ? 1 : 0)), cell] }
        })}
      />
      <Steps title="Cómo se simplifica">
        <p>Método de Quine-McCluskey (lo que hace el mapa, sin límite visual): se combinan términos que difieren en un bit hasta obtener los implicantes primos.</p>
        <p>
          Implicantes primos de la suma: <span className="font-mono">{sop.primes.map((prime) => formulaText([prime], variables, "sop")).join(", ") || "ninguno"}</span>.
        </p>
        <p>
          Esenciales (cubren algún 1 que nadie más cubre): <span className="font-mono">{sop.essential.map((prime) => formulaText([prime], variables, "sop")).join(", ") || "ninguno"}</span>.
        </p>
        <p>Con los esenciales y los mínimos necesarios se cubren todos los unos.</p>
      </Steps>
    </>
  )
}
