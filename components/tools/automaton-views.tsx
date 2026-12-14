"use client"

import { useMemo } from "react"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField, TextField } from "@/components/tools/fields"
import { GraphDrawing } from "@/components/tools/graph-drawing"
import { automatonDiagram } from "@/lib/tools/automata/diagram"
import { dfaAsAutomaton, type CompleteDfa } from "@/lib/tools/automata/dfa"
import { parseAutomaton, type Automaton } from "@/lib/tools/automata/fa"

// Piezas comunes de las herramientas de autómatas: los campos para escribir un autómata, su dibujo y su tabla.

export const AUTOMATON_HINT =
  "Una por línea: origen, símbolo -> destino. Varios destinos separados por comas (AFND). ε para la transición vacía. Símbolos de un carácter."

// Campos de un autómata: sus claves en el estado de la herramienta son `${prefix}trans`, `${prefix}inicial` y `${prefix}finales`.
export function AutomatonFields({
  values,
  setValue,
  prefix = "",
  title,
  error,
  rows = 8,
}: {
  values: Record<string, string>
  setValue: (key: never, value: string) => void
  prefix?: string
  title?: string
  error?: string | null
  rows?: number
}) {
  const set = (key: string, value: string) => (setValue as (key: string, value: string) => void)(`${prefix}${key}`, value)
  const suffix = title ? ` ${title}` : ""
  return (
    <>
      <TextAreaField
        label={`Transiciones${suffix}`}
        value={values[`${prefix}trans`]}
        onChange={(v) => set("trans", v)}
        rows={rows}
        error={error}
        hint={AUTOMATON_HINT}
      />
      <TextField label={`Estado inicial${suffix}`} value={values[`${prefix}inicial`]} onChange={(v) => set("inicial", v)} />
      <TextField label={`Estados de aceptación${suffix}`} value={values[`${prefix}finales`]} onChange={(v) => set("finales", v)} hint="Separados por comas." />
    </>
  )
}

export function useAutomaton(values: Record<string, string>, prefix = "") {
  const trans = values[`${prefix}trans`]
  const inicial = values[`${prefix}inicial`]
  const finales = values[`${prefix}finales`]
  return useMemo(() => parseAutomaton(trans, inicial, finales), [trans, inicial, finales])
}

export function AutomatonDrawing({
  automaton,
  highlighted = [],
  caption,
  label,
}: {
  automaton: Automaton
  highlighted?: string[]
  caption: React.ReactNode
  label: string
}) {
  const { nodes, edges } = useMemo(() => {
    const diagram = automatonDiagram(automaton)
    return {
      nodes: diagram.nodes.map((node) => ({
        ...node,
        highlighted: highlighted.includes(node.id),
      })),
      edges: diagram.edges,
    }
  }, [automaton, highlighted])
  return <GraphDrawing nodes={nodes} edges={edges} directed layout="layers" caption={caption} label={label} />
}

export const stateLabel = (name: string, start: boolean, accepting: boolean) => `${start ? "→" : ""}${accepting ? "*" : ""} ${name}`.trim()

// Tabla de transiciones de un AFD (→ estado inicial, * de aceptación; — sin transición).
export function TransitionTable({ automaton, caption }: { automaton: Automaton; caption?: string }) {
  return (
    <DataTable
      caption={caption ?? "Tabla de transiciones (→ estado inicial, * estado de aceptación; — sin transición)"}
      columns={["Estado", ...automaton.alphabet]}
      rows={automaton.states.map((state) => ({
        key: state,
        cells: [
          stateLabel(state, state === automaton.start, automaton.accepting.includes(state)),
          ...automaton.alphabet.map((symbol) => automaton.transitions.find((t) => t.from === state && t.symbol === symbol)?.to ?? "—"),
        ],
      }))}
    />
  )
}

export function CompleteDfaTable({ dfa, caption }: { dfa: CompleteDfa; caption: string }) {
  return <TransitionTable automaton={dfaAsAutomaton(dfa)} caption={caption} />
}
