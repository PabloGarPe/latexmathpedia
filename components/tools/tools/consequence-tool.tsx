"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { SymbolButtons } from "@/components/tools/symbol-buttons"
import { LOGIC_SYMBOLS } from "@/components/tools/tools/truth-table-tool"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import {
  consequenceByTable,
  MAX_PREMISES,
  originText,
  refute,
  clausalForm,
  type ConsequenceTable,
  type Refutation,
} from "@/lib/tools/logic/consequence"
import { clauseText, formulaTex, normalFormTex, parseFormula, type Formula } from "@/lib/tools/logic/propositional"

const DEFAULTS = { g: "p -> q\nq -> r\np", c: "r" }

export function ConsequenceTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)

  const premises = useMemo(() => {
    const lines = values.g.split(/\r?\n/).filter((line) => line.trim() !== "" && !line.trim().startsWith("#"))
    if (lines.length > MAX_PREMISES) return { ok: false as const, error: `Demasiadas premisas (máximo ${MAX_PREMISES}).` }
    const formulas: Formula[] = []
    for (const [index, line] of lines.entries()) {
      const parsed = parseFormula(line)
      if (!parsed.ok) return { ok: false as const, error: `Premisa ${index + 1}: ${parsed.error}` }
      formulas.push(parsed.value)
    }
    return { ok: true as const, value: formulas }
  }, [values.g])
  const conclusion = useMemo(() => parseFormula(values.c), [values.c])

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Premisas Γ"
            value={values.g}
            onChange={(v) => setValue("g", v)}
            rows={6}
            error={premises.ok ? null : premises.error}
            hint="Una fórmula por línea. Conectivas: ¬ ! · ∧ & · ∨ | · → -> · ↔ <->."
          />
          <TextField label="Conclusión φ" value={values.c} onChange={(v) => setValue("c", v)} error={conclusion.ok ? null : conclusion.error} />
          <SymbolButtons label="Símbolos lógicos (se añaden a la conclusión)" symbols={LOGIC_SYMBOLS} onInsert={(symbol) => setValue("c", `${values.c}${symbol}`)} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {premises.ok && conclusion.ok ? <Results premises={premises.value} conclusion={conclusion.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

const bit = (value: boolean) => (value ? 1 : 0)
const assignmentText = (variables: string[], row: ConsequenceTable["rows"][number]) => variables.map((name, i) => `${name} = ${bit(row.assignment[i])}`).join(", ")

function Results({ premises, conclusion }: { premises: Formula[]; conclusion: Formula }) {
  const table = useMemo(() => consequenceByTable(premises, conclusion), [premises, conclusion])
  const refutation = useMemo(() => refute(premises, conclusion), [premises, conclusion])
  const holds = refutation.ok && refutation.value.entails != null ? refutation.value.entails : table.ok ? table.value.holds : null
  const statement = `\\{${premises.map(formulaTex).join(",\\ ")}\\}\\models ${formulaTex(conclusion)}`.replace("\\{\\}", "\\varnothing")

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={statement} />}
        label="¿La conclusión se sigue de las premisas?"
        value={holds == null ? "Sin determinar" : holds ? "Sí, Γ ⊨ φ" : "No, Γ ⊭ φ"}
        detail={
          holds == null
            ? "La resolución ha generado demasiadas cláusulas para decidirlo."
            : holds
              ? table.ok && premises.length > 0 && table.value.models.length === 0
                ? "Las premisas son contradictorias (ninguna valuación las hace verdaderas todas), así que implican cualquier conclusión."
                : "Toda valuación que hace verdaderas las premisas hace verdadera la conclusión."
              : table.ok
                ? `Contraejemplo: ${assignmentText(table.value.variables, table.value.rows[table.value.counterexamples[0]])}. Hace verdaderas todas las premisas y falsa la conclusión.`
                : "La resolución se satura sin llegar a la cláusula vacía."
        }
      />
      {table.ok && (
        <StatGrid>
          <Stat label="Variables" value={table.value.variables.length === 0 ? "ninguna" : table.value.variables.join(", ")} />
          <Stat label="Modelos de Γ" value={`${table.value.models.length} de ${table.value.rows.length}`} />
          <Stat label="Contraejemplos" value={table.value.counterexamples.length} />
        </StatGrid>
      )}
      {table.ok ? (
        <TableResult table={table.value} premises={premises} />
      ) : (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {table.error}
        </p>
      )}
      {refutation.ok ? (
        <ResolutionResult refutation={refutation.value} premises={premises} conclusion={conclusion} />
      ) : (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {refutation.error}
        </p>
      )}
    </>
  )
}

function TableResult({ table, premises }: { table: ConsequenceTable; premises: Formula[] }) {
  return (
    <DataTable
      caption="Por tablas de verdad: se resaltan las filas donde valen 1 todas las premisas; en todas ellas φ tiene que valer 1"
      columns={[...table.variables, ...premises.map((_, i) => `Γ${i + 1}`), "φ"]}
      rows={table.rows.map((row, index) => ({
        key: index,
        highlighted: row.allPremises,
        cells: [...row.assignment.map(bit), ...row.premises.map(bit), bit(row.conclusion)],
      }))}
      moreLabel={`Ver las ${table.rows.length} valuaciones`}
    />
  )
}

function ResolutionResult({ refutation, premises, conclusion }: { refutation: Refutation; premises: Formula[]; conclusion: Formula }) {
  const clauseRows = (entries: Refutation["initial"]) =>
    entries.map((entry) => ({ key: entry.id, cells: [entry.id, clauseText(entry.clause), originText(entry)] }))
  return (
    <>
      <DataTable
        caption="Forma clausal de Γ ∪ {¬φ}: cada premisa en FNC y la negación de la conclusión, una cláusula por fila"
        columns={["N.º", "Cláusula", "Origen"]}
        rows={clauseRows(refutation.initial)}
      />
      {refutation.proof ? (
        <DataTable
          caption="Refutación por resolución (solo las cláusulas necesarias para llegar a ☐)"
          columns={["N.º", "Cláusula", "Origen"]}
          rows={refutation.proof
            .filter((entry) => entry.origin.kind === "resolvent")
            .map((entry) => ({ key: entry.id, highlighted: entry.clause.length === 0, cells: [entry.id, clauseText(entry.clause), originText(entry)] }))}
        />
      ) : (
        <p className="rounded-xl border p-4 text-sm text-muted-foreground">
          {refutation.entails === false
            ? `Se han calculado todos los resolventes posibles (${refutation.generated} cláusulas nuevas) y no aparece ☐: Γ ∪ {¬φ} es satisfacible, así que φ no es consecuencia de Γ.`
            : "Se ha cortado la búsqueda por tamaño sin llegar a ☐."}
        </p>
      )}
      <Steps title="Cómo se pasa a forma clausal">
        {premises.map((premise, index) => {
          const cnf = clausalForm(premise)
          return (
            <div key={index}>
              <p>Premisa {index + 1}:</p>
              <MathBlock tex={`${formulaTex(premise)}\\ \\equiv\\ ${cnf ? normalFormTex(cnf, "cnf") : "\\dots"}`} />
            </div>
          )
        })}
        <div>
          <p>Negación de la conclusión:</p>
          <MathBlock tex={`\\lnot(${formulaTex(conclusion)})\\ \\equiv\\ ${normalFormTex(clausalForm({ type: "not", arg: conclusion }) ?? [], "cnf")}`} />
        </div>
      </Steps>
    </>
  )
}
