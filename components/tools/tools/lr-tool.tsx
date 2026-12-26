"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { GrammarBlock } from "@/components/tools/grammar-block"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { SymbolButtons } from "@/components/tools/symbol-buttons"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseGrammar, productionText, type Grammar } from "@/lib/tools/grammar/cfg"
import { actionText, analyzeLr, cellKey, itemText, parseLr, type LrAnalysis } from "@/lib/tools/grammar/lr"

const DEFAULTS = { g: "E -> E + T | T\nT -> T * F | F\nF -> ( E ) | i", palabra: "i+i*i", metodo: "slr" }

const SYMBOLS = [
  { symbol: "→", title: "Flecha de producción" },
  { symbol: "|", title: "Alternativa" },
  { symbol: "ε", title: "Palabra vacía" },
] as const

export function LrTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const grammar = useMemo(() => parseGrammar(values.g), [values.g])
  const method = values.metodo === "lr0" ? "lr0" : "slr"
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Gramática"
            value={values.g}
            onChange={(v) => setValue("g", v)}
            rows={6}
            error={grammar.ok ? null : grammar.error}
            hint="Una línea por no terminal: E -> E + T | T. Los no terminales son mayúsculas y los terminales, un carácter. El inicial es el de la primera línea; se aumenta con S′ → S."
          />
          <SymbolButtons label="Símbolos" symbols={SYMBOLS} onInsert={(symbol) => setValue("g", `${values.g}${symbol}`)} />
          <SelectField
            label="Método"
            value={method}
            onChange={(v) => setValue("metodo", v)}
            options={[
              { value: "slr", label: "SLR(1): reducir con SIGUIENTES" },
              { value: "lr0", label: "LR(0): reducir siempre" },
            ]}
          />
          <TextField label="Palabra a analizar" value={values.palabra} onChange={(v) => setValue("palabra", v)} hint="Sin espacios, por ejemplo i+i*i." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {grammar.ok ? <Results grammar={grammar.value} word={values.palabra} method={method} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ grammar, word, method }: { grammar: Grammar; word: string; method: "lr0" | "slr" }) {
  const lr = useMemo(() => analyzeLr(grammar, method), [grammar, method])
  const trace = useMemo(() => parseLr(grammar, lr, word), [grammar, lr, word])
  const name = method === "lr0" ? "LR(0)" : "SLR(1)"
  return (
    <>
      <ResultCard
        label={`¿Es ${name}?`}
        value={lr.isDeterministic ? `Sí, es ${name}` : `No es ${name}`}
        detail={
          lr.truncated
            ? "La colección tiene demasiados estados y se ha cortado."
            : lr.isDeterministic
              ? "Ninguna celda de la tabla ACCIÓN tiene dos acciones."
              : `Hay ${lr.conflicts.length} ${lr.conflicts.length === 1 ? "celda con conflicto" : "celdas con conflicto"}.`
        }
      />
      <StatGrid>
        <Stat label="Estados" value={lr.states.length} />
        <Stat label="Producciones" value={grammar.productions.length} />
        <Stat label="Conflictos" value={lr.conflicts.length} />
      </StatGrid>
      <GrammarBlock grammar={grammar} label="Gramática analizada" />
      <DataTable
        caption="Gramática aumentada (producciones numeradas)"
        columns={["Nº", "Producción"]}
        rows={lr.productions.map((p, i) => ({ key: i, cells: [String(i), productionText(p)] }))}
      />
      <DataTable
        caption="Colección canónica de elementos LR(0)"
        columns={["Estado", "Elementos", "Transiciones"]}
        rows={lr.states.map((s) => ({
          key: s.id,
          cells: [
            `I${s.id}`,
            <span key="i" className="block whitespace-pre-line font-mono text-xs">{s.items.map((item) => itemText(lr.productions, item)).join("\n")}</span>,
            Object.entries(s.transitions).map(([symbol, target]) => `${symbol}→I${target}`).join("  ") || "—",
          ],
        }))}
        moreLabel="Ver todos los estados"
      />
      <TableView lr={lr} grammar={grammar} />
      {lr.conflicts.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 text-sm">
          <h2 className="mb-2 font-semibold">Conflictos</h2>
          <ul className="space-y-1">
            {lr.conflicts.map((c) => (
              <li key={`${c.state}-${c.symbol}`}>
                Estado {c.state}, símbolo {c.symbol}: {c.kind} ({c.actions.map(actionText).join(" / ")})
              </li>
            ))}
          </ul>
        </div>
      )}
      <DataTable
        caption={trace.accepted ? `Análisis de «${word}»: aceptada` : `Análisis de «${word}»: ${trace.error ?? "rechazada"}`}
        columns={["Pila", "Entrada", "Acción"]}
        rows={trace.steps.map((step, i) => ({
          key: i,
          highlighted: i === trace.steps.length - 1,
          cells: [<span key="p" className="font-mono">{step.stack}</span>, <span key="e" className="font-mono">{step.input.join("")}</span>, step.action],
        }))}
        moreLabel={`Ver los ${trace.steps.length} pasos`}
      />
      <Steps title="Cómo se construye">
        <p>
          Se aumenta la gramática con S′ → S y se parte del elemento S′ → •S. La <em>clausura</em> añade los elementos A → •γ de cada no terminal que tiene el
          punto delante, y <em>ir_a(I, X)</em> avanza el punto sobre X. Los estados son los conjuntos distintos que salen.
        </p>
        <p>
          Se desplaza (dN) con cada terminal tras el punto y se reduce (rK) en los estados con el punto al final: en LR(0) con todos los terminales y en SLR(1) solo con
          los SIGUIENTES de la cabeza. S′ → S• con $ es aceptar. Si una celda tiene dos acciones hay conflicto de desplazamiento/reducción o de reducción/reducción;
          en la traza se desplaza antes que reducir.
        </p>
      </Steps>
    </>
  )
}

function TableView({ lr, grammar }: { lr: LrAnalysis; grammar: Grammar }) {
  return (
    <DataTable
      caption="Tablas ACCIÓN (terminales y $) e IR_A (no terminales)"
      columns={["Estado", ...lr.columns.map((c) => `acc ${c}`), ...grammar.nonterminals.map((n) => `ir ${n}`)]}
      rows={lr.states.map((s) => ({
        key: s.id,
        cells: [
          String(s.id),
          ...lr.columns.map((c) => {
            const actions = lr.action.get(cellKey(s.id, c)) ?? []
            return <span key={c} className={actions.length > 1 ? "font-medium text-amber-600" : undefined}>{actions.map(actionText).join("/")}</span>
          }),
          ...grammar.nonterminals.map((n) => (s.transitions[n] === undefined ? "" : String(s.transitions[n]))),
        ],
      }))}
      moreLabel="Ver todos los estados"
    />
  )
}
