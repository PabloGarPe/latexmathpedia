"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { SymbolButtons } from "@/components/tools/symbol-buttons"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import {
  canonicalForm,
  classify,
  eliminateConditionals,
  falseRows,
  formulaText,
  formulaTex,
  MAX_VARIABLES,
  normalForm,
  normalFormTex,
  parseFormula,
  toNnf,
  trueRows,
  truthTable,
  variablesOf,
  type Classification,
  type Formula,
} from "@/lib/tools/logic/propositional"

const DEFAULTS = { f: "(p -> q) & (q -> r) -> (p -> r)" }

export const LOGIC_SYMBOLS = [
  { symbol: "¬", title: "Negación" },
  { symbol: "∧", title: "Conjunción (y)" },
  { symbol: "∨", title: "Disyunción (o)" },
  { symbol: "→", title: "Implicación" },
  { symbol: "↔", title: "Doble implicación" },
] as const

const KIND: Record<Classification, { name: string; detail: string }> = {
  tautology: { name: "Tautología", detail: "Vale 1 en todas las valuaciones." },
  contradiction: { name: "Contradicción", detail: "Vale 0 en todas las valuaciones." },
  contingency: { name: "Contingencia", detail: "Según la valuación, vale 1 o 0." },
}

export function TruthTableTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = useMemo(() => parseFormula(values.f), [values.f])
  const tooMany = parsed.ok && variablesOf(parsed.value).length > MAX_VARIABLES
  const error = !parsed.ok ? parsed.error : tooMany ? `Tiene más de ${MAX_VARIABLES} variables: la tabla pasaría de ${2 ** MAX_VARIABLES} filas.` : null

  return (
    <ToolLayout
      inputs={
        <>
          <TextField
            label="Fórmula"
            value={values.f}
            onChange={(v) => setValue("f", v)}
            error={error}
            hint="Variables: p, q, r… Conectivas: ¬ ! ~ · ∧ & · ∨ | · → -> · ↔ <->. También ⊤ y ⊥ (o 1 y 0)."
          />
          <SymbolButtons label="Símbolos lógicos" symbols={LOGIC_SYMBOLS} onInsert={(symbol) => setValue("f", `${values.f}${symbol}`)} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok && !tooMany ? <Results formula={parsed.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ formula }: { formula: Formula }) {
  const table = truthTable(formula)
  const last = table.columns.length - 1
  const results = table.rows.map((row) => row.values[last])
  const kind = classify(results)
  const ones = trueRows(table)
  const zeros = falseRows(table)
  const total = table.rows.length
  const dnf = normalForm(formula, "dnf")
  const cnf = normalForm(formula, "cnf")
  const canonicalDnf = canonicalForm(table, "dnf")
  const canonicalCnf = canonicalForm(table, "cnf")
  const nnf = toNnf(formula)

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={formulaTex(formula)} />}
        label="La fórmula es una…"
        value={KIND[kind].name}
        detail={`${KIND[kind].detail} Es verdadera en ${ones.length} de las ${total} valuaciones.`}
      />
      <StatGrid>
        <Stat label="Variables" value={table.variables.length === 0 ? "ninguna" : table.variables.join(", ")} />
        <Stat label="Valuaciones" value={total} />
        <Stat label="Modelos (valen 1)" value={ones.length} />
        <Stat label="Contramodelos (valen 0)" value={zeros.length} />
      </StatGrid>
      <DataTable
        caption="Tabla de verdad (1 = verdadero, 0 = falso; la última columna es la fórmula entera)"
        columns={[...table.variables, ...table.columns.map((column) => (column === formula ? "φ" : formulaText(column)))]}
        rows={table.rows.map((row, index) => ({
          key: index,
          highlighted: kind === "contingency" && row.values[last],
          cells: [...row.assignment.map(bit), ...row.values.map(bit)],
        }))}
      />
      {table.variables.length > 0 && (
        <div className="space-y-3 rounded-xl border bg-card p-4">
          <div>
            <h2 className="text-sm font-semibold">Forma normal disyuntiva (FND)</h2>
            <MathBlock tex={dnf ? normalFormTex(dnf, "dnf") : "\\text{demasiado larga}"} />
            <p className="text-xs text-muted-foreground">
              Canónica, con un mintérmino por cada fila con 1: {canonicalDnf.length === 0 ? "ninguna (nunca vale 1)." : `Σm(${ones.join(", ")}).`}
            </p>
          </div>
          <div className="border-t pt-3">
            <h2 className="text-sm font-semibold">Forma normal conjuntiva (FNC)</h2>
            <MathBlock tex={cnf ? normalFormTex(cnf, "cnf") : "\\text{demasiado larga}"} />
            <p className="text-xs text-muted-foreground">
              Canónica, con un maxtérmino por cada fila con 0: {canonicalCnf.length === 0 ? "ninguna (nunca vale 0)." : `ΠM(${zeros.join(", ")}).`} Las filas se numeran desde 0, de arriba abajo.
            </p>
          </div>
        </div>
      )}
      <Steps title="Cómo se llega a la FNC y a la FND">
        <p>1. Se eliminan → y ↔ con p → q ≡ ¬p ∨ q y p ↔ q ≡ (¬p ∨ q) ∧ (¬q ∨ p):</p>
        <MathBlock tex={formulaTex(eliminateConditionals(formula))} />
        <p>2. Se bajan las negaciones a las variables con De Morgan y la doble negación (forma normal negativa):</p>
        <MathBlock tex={formulaTex(nnf)} />
        <p>3. Se distribuye ∨ sobre ∧ (para la FNC) o ∧ sobre ∨ (para la FND), se quitan las cláusulas con p y ¬p y las que otra ya absorbe.</p>
        {canonicalDnf.length > 0 && (
          <>
            <p>Forma canónica por la tabla: cada fila con 1 da un mintérmino (variable tal cual si vale 1, negada si vale 0).</p>
            <MathBlock tex={normalFormTex(canonicalDnf, "dnf")} />
          </>
        )}
        {canonicalCnf.length > 0 && (
          <>
            <p>Cada fila con 0 da un maxtérmino (variable negada si vale 1, tal cual si vale 0):</p>
            <MathBlock tex={normalFormTex(canonicalCnf, "cnf")} />
          </>
        )}
      </Steps>
    </>
  )
}

const bit = (value: boolean) => (value ? 1 : 0)
