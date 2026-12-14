"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { GrammarBlock } from "@/components/tools/grammar-block"
import { SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { SymbolButtons } from "@/components/tools/symbol-buttons"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { cleanGrammar, isChomsky, parseGrammar, removeEpsilon, removeUnit, toChomsky, type Grammar, type Stage } from "@/lib/tools/grammar/cfg"

const OPERATIONS = [
  { value: "chomsky", label: "Forma normal de Chomsky (todos los pasos)" },
  { value: "limpieza", label: "Limpieza: símbolos no generadores e inaccesibles" },
  { value: "epsilon", label: "Eliminar las producciones ε" },
  { value: "unitarias", label: "Eliminar las producciones unitarias" },
] as const

type Operation = (typeof OPERATIONS)[number]["value"]

// Ejemplo de Sipser con dos símbolos inútiles añadidos (C inaccesible; D no generador e inaccesible).
const DEFAULTS = { g: "S -> ASB | ε\nA -> aAS | a\nB -> SbS | A | bb\nC -> c\nD -> Dd", op: "chomsky" }

const SYMBOLS = [
  { symbol: "→", title: "Flecha de producción" },
  { symbol: "|", title: "Alternativa" },
  { symbol: "ε", title: "Palabra vacía" },
] as const

function stagesFor(operation: Operation, grammar: Grammar): { stages: Stage[]; result: Grammar; empty: boolean } {
  if (operation === "chomsky") {
    const chomsky = toChomsky(grammar)
    return { stages: chomsky.stages, result: chomsky.grammar, empty: chomsky.empty }
  }
  const stages = operation === "limpieza" ? cleanGrammar(grammar) : operation === "epsilon" ? [removeEpsilon(grammar)] : [removeUnit(grammar)]
  const result = stages[stages.length - 1].grammar
  return { stages, result, empty: result.productions.length === 0 }
}

export function GrammarTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const operation: Operation = OPERATIONS.some((item) => item.value === values.op) ? (values.op as Operation) : "chomsky"
  const grammar = useMemo(() => parseGrammar(values.g), [values.g])

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Gramática"
            value={values.g}
            onChange={(v) => setValue("g", v)}
            rows={8}
            error={grammar.ok ? null : grammar.error}
            hint="Una línea por no terminal: S -> aSb | ε. Los no terminales son letras mayúsculas (con dígitos o apóstrofes: A1, S'); el resto son terminales. El inicial es el de la primera línea."
          />
          <SymbolButtons label="Símbolos" symbols={SYMBOLS} onInsert={(symbol) => setValue("g", `${values.g}${symbol}`)} />
          <SelectField label="Operación" value={operation} onChange={(v) => setValue("op", v)} options={OPERATIONS} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {grammar.ok ? <Results grammar={grammar.value} operation={operation} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ grammar, operation }: { grammar: Grammar; operation: Operation }) {
  const { stages, result, empty } = useMemo(() => stagesFor(operation, grammar), [operation, grammar])
  const label = OPERATIONS.find((item) => item.value === operation)?.label ?? ""
  return (
    <>
      <ResultCard
        label={operation === "chomsky" ? "Gramática en forma normal de Chomsky" : "Gramática resultante"}
        value={empty ? "Lenguaje vacío" : <GrammarBlock grammar={result} label="Gramática resultante" />}
        detail={
          empty
            ? `El símbolo inicial ${grammar.start} no genera ninguna palabra: L(G) = ∅.`
            : operation === "chomsky"
              ? isChomsky(result)
                ? "Cumple la forma normal: A → BC o A → a (y S → ε solo si ε ∈ L y S no aparece a la derecha)."
                : undefined
              : undefined
        }
      />
      <StatGrid>
        <Stat label="Producciones antes" value={grammar.productions.length} />
        <Stat label="Producciones después" value={result.productions.length} />
        <Stat label="No terminales" value={`${grammar.nonterminals.length} → ${result.nonterminals.length}`} />
        <Stat label="Pasos" value={stages.length} />
      </StatGrid>
      <div className="space-y-2 rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Gramática de partida</h2>
        <GrammarBlock grammar={grammar} label="Gramática de partida" />
      </div>
      <ol className="space-y-3">
        {stages.map((stage, index) => (
          <li key={index} className="space-y-2 rounded-xl border bg-card p-4">
            <h2 className="text-sm font-semibold">
              {index + 1}. {stage.title}
            </h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {stage.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
            <GrammarBlock grammar={stage.grammar} label={stage.title} />
          </li>
        ))}
      </ol>
      <Steps title="Por qué se hace en este orden">
        <p>
          Para la forma normal de Chomsky se quitan primero las producciones ε (y se crea un inicial nuevo si ε está en el lenguaje y el inicial aparece a la
          derecha) y las unitarias, porque ambos pasos pueden dejar símbolos inútiles. Después se limpia (no generadores y luego inaccesibles: al revés no
          basta) y por último se aíslan los terminales de las producciones largas y se parten las de más de dos símbolos.
        </p>
        <p>Operación elegida: {label.toLowerCase()}.</p>
      </Steps>
    </>
  )
}
