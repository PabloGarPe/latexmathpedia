"use client"

import { useMemo } from "react"
import { TextAreaField, TextField } from "@/components/tools/fields"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { ResultCard, Stat } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseAutomaton, run, toDfa, type Automaton, type Dfa } from "@/lib/tools/automata/fa"

const DEFAULTS = {
  trans: "q0, a -> q0, q1\nq0, b -> q0\nq1, b -> q2",
  inicial: "q0",
  finales: "q2",
  palabra: "aab",
}

const kind = (automaton: Automaton) => (automaton.hasEpsilon ? "AFND con transiciones ε" : automaton.deterministic ? "AFD" : "AFND")
const stateSet = (states: string[]) => (states.length === 0 ? "∅" : `{${states.join(", ")}}`)

export function AutomataTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)

  const automaton = useMemo(() => parseAutomaton(values.trans, values.inicial, values.finales), [values.trans, values.inicial, values.finales])
  const word = values.palabra.trim()
  const result = useMemo(() => (automaton.ok ? run(automaton.value, word) : null), [automaton, word])
  const dfa = useMemo(() => (automaton.ok && !automaton.value.deterministic ? toDfa(automaton.value) : null), [automaton])
  const unknown = useMemo(
    () => (automaton.ok ? [...new Set(Array.from(word).filter((symbol) => !automaton.value.alphabet.includes(symbol)))] : []),
    [automaton, word],
  )

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Transiciones"
            value={values.trans}
            onChange={(v) => setValue("trans", v)}
            rows={8}
            error={automaton.ok ? null : automaton.error}
            hint="Una por línea: origen, símbolo -> destino. Varios destinos separados por comas (AFND). ε para la transición vacía. Símbolos de un carácter."
          />
          <TextField label="Estado inicial" value={values.inicial} onChange={(v) => setValue("inicial", v)} />
          <TextField label="Estados de aceptación" value={values.finales} onChange={(v) => setValue("finales", v)} hint="Separados por comas." />
          <TextField label="Palabra a leer" value={values.palabra} onChange={(v) => setValue("palabra", v)} hint="Déjala vacía para la palabra vacía." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {automaton.ok && result ? (
        <>
          <ResultCard
            label={`La palabra ${word ? `«${word}»` : "vacía"} se…`}
            value={result.accepted ? "Acepta" : "Rechaza"}
            detail={
              result.accepted
                ? `Termina en ${stateSet(result.steps[result.steps.length - 1].states)}, que contiene un estado de aceptación (${automaton.value.accepting.filter((state) => result.steps[result.steps.length - 1].states.includes(state)).join(", ")}).`
                : `Termina en ${stateSet(result.steps[result.steps.length - 1].states)}, sin ningún estado de aceptación.`
            }
          />
          {unknown.length > 0 && (
            <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
              {unknown.length === 1 ? "El símbolo" : "Los símbolos"} {unknown.map((symbol) => `«${symbol}»`).join(", ")} no {unknown.length === 1 ? "está" : "están"} en el alfabeto del autómata
              ({automaton.value.alphabet.join(", ")}): sin transición, la lectura se queda sin estados.
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Tipo" value={kind(automaton.value)} />
            <Stat label="Estados" value={String(automaton.value.states.length)} />
            <Stat label="Alfabeto" value={`{${automaton.value.alphabet.join(", ")}}`} />
          </div>
          <DataTable
            caption={automaton.value.hasEpsilon ? "Lectura paso a paso (el primer paso incluye la clausura-ε del estado inicial)" : "Lectura paso a paso"}
            columns={["Paso", "Símbolo leído", "Estados activos"]}
            rows={result.steps.map((step, index) => ({
              key: index,
              highlighted: index === result.steps.length - 1,
              cells: [String(index), step.symbol ?? "—", stateSet(step.states)],
            }))}
          />
          {automaton.value.deterministic ? (
            <TransitionTable automaton={automaton.value} />
          ) : dfa?.ok ? (
            <DfaTable dfa={dfa.value} />
          ) : dfa ? (
            <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
              {dfa.error}
            </p>
          ) : null}
        </>
      ) : (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Corrige los campos marcados para ver el resultado.</p>
      )}
    </ToolLayout>
  )
}

const label = (name: string, start: boolean, accepting: boolean) => `${start ? "→" : ""}${accepting ? "*" : ""} ${name}`.trim()

// Tabla del propio autómata cuando ya es determinista (→ inicial, * de aceptación).
function TransitionTable({ automaton }: { automaton: Automaton }) {
  return (
    <DataTable
      caption="Tabla de transiciones (→ estado inicial, * estado de aceptación; — sin transición)"
      columns={["Estado", ...automaton.alphabet]}
      rows={automaton.states.map((state) => ({
        key: state,
        cells: [
          label(state, state === automaton.start, automaton.accepting.includes(state)),
          ...automaton.alphabet.map((symbol) => automaton.transitions.find((t) => t.from === state && t.symbol === symbol)?.to ?? "—"),
        ],
      }))}
    />
  )
}

// AFD equivalente por construcción de subconjuntos.
function DfaTable({ dfa }: { dfa: Dfa }) {
  const pretty = (name: string) => (name === "∅" ? "∅" : name.replace(/,/g, ", "))
  return (
    <DataTable
      caption="AFD equivalente (construcción de subconjuntos; → estado inicial, * estado de aceptación)"
      columns={["Estado", ...dfa.alphabet]}
      rows={dfa.states.map((state) => ({
        key: state.name,
        highlighted: state.accepting,
        cells: [label(pretty(state.name), state.start, state.accepting), ...dfa.alphabet.map((symbol) => pretty(dfa.delta[state.name][symbol]))],
      }))}
    />
  )
}

