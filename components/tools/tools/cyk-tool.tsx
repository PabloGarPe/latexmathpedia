"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SymbolButtons } from "@/components/tools/symbol-buttons"
import { TextAreaField, TextField } from "@/components/tools/fields"
import { GrammarBlock } from "@/components/tools/grammar-block"
import { GraphDrawing } from "@/components/tools/graph-drawing"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { cyk, derivation, formText, MAX_WORD, parseGrammar, parseTree, productionText, toChomsky, treeDiagram, type Grammar } from "@/lib/tools/grammar/cfg"
import { cn } from "@/lib/utils"

const DEFAULTS = { g: "S -> aSb | ab", palabra: "aaabbb" }

const SYMBOLS = [
  { symbol: "→", title: "Flecha de producción" },
  { symbol: "|", title: "Alternativa" },
  { symbol: "ε", title: "Palabra vacía" },
] as const

export function CykTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const grammar = useMemo(() => parseGrammar(values.g), [values.g])
  const word = values.palabra.replace(/\s+/g, "")
  const wordError = Array.from(word).length > MAX_WORD ? `La palabra es demasiado larga (máximo ${MAX_WORD} símbolos).` : null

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
            hint="Una línea por no terminal: S -> aSb | ab. Los no terminales son letras mayúsculas (A1, S'); el resto son terminales. El inicial es el de la primera línea."
          />
          <SymbolButtons label="Símbolos" symbols={SYMBOLS} onInsert={(symbol) => setValue("g", `${values.g}${symbol}`)} />
          <TextField
            label="Palabra"
            value={values.palabra}
            onChange={(v) => setValue("palabra", v)}
            error={wordError}
            hint="Déjala vacía para la palabra vacía."
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {grammar.ok && !wordError ? <Results grammar={grammar.value} word={word} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ grammar, word }: { grammar: Grammar; word: string }) {
  const chomsky = useMemo(() => toChomsky(grammar), [grammar])
  const table = useMemo(() => cyk(chomsky.grammar, word), [chomsky, word])
  const tree = useMemo(() => parseTree(grammar, word), [grammar, word])
  const diagram = useMemo(() => (tree ? treeDiagram(tree) : null), [tree])
  const unknown = [...new Set(Array.from(word).filter((symbol) => !grammar.terminals.includes(symbol)))]
  const n = table.word.length
  const accepted = tree != null

  return (
    <>
      <ResultCard
        label={`La palabra ${word ? `«${word}»` : "vacía"} pertenece a L(G)`}
        value={accepted ? "Sí" : "No"}
        detail={
          accepted
            ? `${grammar.start} deriva la palabra entera: CYK la acepta y hay un árbol de derivación.`
            : `${grammar.start} no deriva la palabra.${chomsky.empty ? " El lenguaje de la gramática es vacío." : ""}`
        }
      />
      {unknown.length > 0 && (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {unknown.length === 1 ? "El símbolo" : "Los símbolos"} {unknown.map((symbol) => `«${symbol}»`).join(", ")} no aparece{unknown.length === 1 ? "" : "n"}{" "}
          en la gramática.
        </p>
      )}
      <StatGrid>
        <Stat label="Longitud de la palabra" value={n} />
        <Stat label="Producciones (FNC)" value={chomsky.grammar.productions.length} />
        <Stat label="CYK y la derivación coinciden" value={table.accepted === accepted ? "sí" : "no"} />
      </StatGrid>
      {n > 0 && !chomsky.empty && <CykTable table={table} start={chomsky.grammar.start} />}
      {n === 0 && (
        <p className="rounded-xl border p-4 text-sm text-muted-foreground">
          La palabra vacía no tiene tabla CYK: pertenece al lenguaje si y solo si la gramática en FNC tiene {chomsky.grammar.start} → ε.
        </p>
      )}
      {tree && diagram && (
        <>
          <GraphDrawing
            nodes={diagram.nodes}
            edges={diagram.edges}
            directed={false}
            layout="tree"
            label="Árbol de derivación"
            caption="Árbol de derivación con la gramática original: las hojas, leídas de izquierda a derecha, dan la palabra."
          />
          {(["left", "right"] as const).map((side) => {
            const steps = derivation(tree, side)
            return (
              <DataTable
                key={side}
                caption={
                  side === "left"
                    ? "Derivación por la izquierda (se expande siempre el no terminal más a la izquierda)"
                    : "Derivación por la derecha (se expande siempre el no terminal más a la derecha)"
                }
                columns={["Paso", "Forma sentencial", "Producción"]}
                rows={steps.map((step, index) => ({
                  key: index,
                  highlighted: index === steps.length - 1,
                  cells: [String(index), formText(step.form), step.production ? productionText(step.production) : "—"],
                }))}
              />
            )
          })}
        </>
      )}
      <div className="space-y-2 rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Gramática en forma normal de Chomsky (la que usa CYK)</h2>
        <GrammarBlock grammar={chomsky.grammar} label="Gramática en forma normal de Chomsky" />
      </div>
      <Steps title="Cómo funciona CYK">
        <p>
          CYK exige la gramática en forma normal de Chomsky, así que la herramienta la convierte antes. La celda (i, l) guarda los no terminales que derivan el
          trozo de la palabra que empieza en la posición i y mide l. Con l = 1 son los A tales que A → a. Con l &gt; 1 se prueban todos los cortes: A está en la
          celda si hay A → BC con B en la celda del trozo izquierdo y C en la del derecho.
        </p>
        <p>La palabra pertenece al lenguaje si el inicial está en la celda de la palabra entera. Cuesta O(n³·|G|).</p>
      </Steps>
    </>
  )
}

function CykTable({ table, start }: { table: ReturnType<typeof cyk>; start: string }) {
  const n = table.word.length
  return (
    <figure className="overflow-x-auto rounded-xl border bg-card p-4">
      <table className="w-full border-collapse text-center text-sm">
        <caption className="pb-2 text-left text-xs text-muted-foreground">
          Tabla CYK: cada fila es una longitud (la de abajo, la palabra entera) y cada columna, la posición donde empieza el trozo
        </caption>
        <thead>
          <tr>
            <th className="border p-1.5 text-xs font-medium text-muted-foreground">longitud \ inicio</th>
            {table.word.map((symbol, i) => (
              <th key={i} scope="col" className="border p-1.5 font-mono">
                {i + 1}: {symbol}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...table.cells.keys()].map((l) => (
            <tr key={l}>
              <th scope="row" className="border p-1.5 font-mono text-xs">
                {l + 1}
              </th>
              {Array.from({ length: n }, (_, i) => {
                const cell = table.cells[l][i]
                const isRoot = l === n - 1 && i === 0
                return (
                  <td
                    key={i}
                    className={cn(
                      "border p-1.5 align-middle font-mono text-xs",
                      cell === undefined && "bg-muted/40",
                      isRoot && table.accepted && "bg-primary/15 font-semibold",
                    )}
                  >
                    {cell === undefined ? "" : cell.length === 0 ? "∅" : cell.join(", ")}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="mt-2 text-xs text-muted-foreground">
        {table.accepted
          ? `El símbolo inicial ${start} está en la celda de la palabra entera: se acepta.`
          : `El símbolo inicial ${start} no está en la celda de la palabra entera: se rechaza.`}
      </figcaption>
    </figure>
  )
}
