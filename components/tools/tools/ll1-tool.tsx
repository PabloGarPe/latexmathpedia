"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField, TextField } from "@/components/tools/fields"
import { GrammarBlock } from "@/components/tools/grammar-block"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { SymbolButtons } from "@/components/tools/symbol-buttons"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseGrammar, productionText, rhsText, type Grammar } from "@/lib/tools/grammar/cfg"
import { analyzeLl1, cellKey, parseWithTable, type Ll1Analysis } from "@/lib/tools/grammar/ll1"

// Gramática de expresiones sin recursión por la izquierda (E' y T' son los «primas» del libro del dragón).
const DEFAULTS = { g: "E -> T E'\nE' -> + T E' | ε\nT -> F T'\nT' -> * F T' | ε\nF -> ( E ) | i", palabra: "i+i*i" }

const SYMBOLS = [
  { symbol: "→", title: "Flecha de producción" },
  { symbol: "|", title: "Alternativa" },
  { symbol: "ε", title: "Palabra vacía" },
] as const

const setText = (items: string[]) => `{ ${items.join(", ")} }`

export function Ll1Tool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const grammar = useMemo(() => parseGrammar(values.g), [values.g])
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Gramática"
            value={values.g}
            onChange={(v) => setValue("g", v)}
            rows={7}
            error={grammar.ok ? null : grammar.error}
            hint="Una línea por no terminal: E -> T E' | ε. Los no terminales son mayúsculas (con dígitos o apóstrofes: E', A1) y el resto, terminales de un carácter. El inicial es el de la primera línea."
          />
          <SymbolButtons label="Símbolos" symbols={SYMBOLS} onInsert={(symbol) => setValue("g", `${values.g}${symbol}`)} />
          <TextField label="Palabra a analizar" value={values.palabra} onChange={(v) => setValue("palabra", v)} hint="Sin espacios, por ejemplo i+i*i. Solo se analiza si la gramática es LL(1)." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {grammar.ok ? <Results grammar={grammar.value} word={values.palabra} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ grammar, word }: { grammar: Grammar; word: string }) {
  const analysis = useMemo(() => analyzeLl1(grammar), [grammar])
  const trace = useMemo(() => (analysis.isLl1 ? parseWithTable(grammar, analysis, word) : null), [grammar, analysis, word])
  return (
    <>
      <ResultCard
        label="¿Es LL(1)?"
        value={analysis.isLl1 ? "Sí, es LL(1)" : "No es LL(1)"}
        detail={reasons(analysis)}
      />
      <StatGrid>
        <Stat label="No terminales" value={grammar.nonterminals.length} />
        <Stat label="Terminales" value={grammar.terminals.length} />
        <Stat label="Anulables" value={analysis.nullable.length === 0 ? "ninguno" : analysis.nullable.join(", ")} />
        <Stat label="Conflictos" value={analysis.conflicts.length} />
      </StatGrid>
      <GrammarBlock grammar={grammar} label="Gramática analizada" />
      <DataTable
        caption="PRIMEROS y SIGUIENTES"
        columns={["No terminal", "PRIMEROS", "SIGUIENTES"]}
        rows={grammar.nonterminals.map((n) => ({ key: n, cells: [n, setText(analysis.first[n]), setText(analysis.follow[n])] }))}
      />
      <DataTable
        caption="Conjunto de predicción de cada producción"
        columns={["Producción", "PRIMEROS(α)", "Predicción"]}
        rows={analysis.predict.map(({ production, first, predict }, index) => ({
          key: index,
          cells: [productionText(production), setText(first), setText(predict)],
        }))}
      />
      <TableView grammar={grammar} analysis={analysis} />
      {analysis.conflicts.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 text-sm">
          <h2 className="mb-2 font-semibold">Conflictos</h2>
          <ul className="space-y-1">
            {analysis.conflicts.map((conflict) => (
              <li key={`${conflict.nonterminal}-${conflict.terminal}`}>
                En ({conflict.nonterminal}, {conflict.terminal}) caben {conflict.productions.length} producciones:{" "}
                <span className="font-mono">{conflict.productions.map(productionText).join("  ·  ")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {trace && (
        <DataTable
          caption={trace.accepted ? `Análisis de «${word}»: aceptada` : `Análisis de «${word}»: ${trace.error ?? "rechazada"}`}
          columns={["Pila", "Entrada", "Acción"]}
          rows={trace.steps.map((step, index) => ({
            key: index,
            highlighted: index === trace.steps.length - 1,
            cells: [<span key="p" className="font-mono">{step.stack.map(shown).join(" ")}</span>, <span key="i" className="font-mono">{step.input.join("")}</span>, step.action],
          }))}
          moreLabel={`Ver los ${trace.steps.length} pasos`}
        />
      )}
      <Steps title="Cómo se calcula">
        <p>
          PRIMEROS(α) son los terminales con los que puede empezar una cadena derivada de α (y ε si puede desaparecer). SIGUIENTES(A) son los terminales que pueden
          venir justo después de A en alguna forma sentencial, con $ al final de la entrada.
        </p>
        <p>
          La producción A → α se coloca en la celda (A, a) para cada a de PRIMEROS(α); si α es anulable, también para cada a de SIGUIENTES(A). La gramática es LL(1)
          si ninguna celda tiene dos producciones y no hay recursión por la izquierda. Para quitar un conflicto se factoriza por la izquierda y se elimina la recursión.
        </p>
        <p>Productos con varios símbolos como T E' se escriben con espacios: {rhsText(["T", "E'"])}.</p>
      </Steps>
    </>
  )
}

const shown = (symbol: string) => (symbol === "$" ? "$" : symbol)

function reasons(analysis: Ll1Analysis): string {
  if (analysis.isLl1) return "Ninguna celda de la tabla tiene dos producciones y no hay recursión por la izquierda."
  const parts: string[] = []
  if (analysis.leftRecursive.length > 0) parts.push(`tiene recursión por la izquierda en ${analysis.leftRecursive.join(", ")}`)
  if (analysis.conflicts.length > 0) parts.push(`hay ${analysis.conflicts.length} ${analysis.conflicts.length === 1 ? "celda con conflicto" : "celdas con conflicto"}`)
  return `No lo es porque ${parts.join(" y ")}.`
}

function TableView({ grammar, analysis }: { grammar: Grammar; analysis: Ll1Analysis }) {
  return (
    <DataTable
      caption="Tabla del analizador predictivo (una celda vacía es un error)"
      columns={["", ...analysis.columns]}
      rows={grammar.nonterminals.map((n) => ({
        key: n,
        cells: [
          n,
          ...analysis.columns.map((column) => {
            const cell = analysis.table.get(cellKey(n, column)) ?? []
            return cell.length === 0 ? "" : (
              <span key={column} className={cell.length > 1 ? "font-medium text-amber-600" : undefined}>
                {cell.map((p) => `${p.lhs} → ${rhsText(p.rhs)}`).join(" | ")}
              </span>
            )
          }),
        ],
      }))}
    />
  )
}
