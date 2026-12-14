"use client"

import { useMemo } from "react"
import { AutomatonDrawing, AutomatonFields, CompleteDfaTable, useAutomaton } from "@/components/tools/automaton-views"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { dfaAsAutomaton, minimizeDfa, toCompleteDfa, type CompleteDfa, type Minimization, type Partition } from "@/lib/tools/automata/dfa"
import type { Automaton } from "@/lib/tools/automata/fa"

const DEFAULTS = {
  trans: "a, 0 -> b\na, 1 -> c\nb, 0 -> a\nb, 1 -> d\nc, 0 -> e\nc, 1 -> f\nd, 0 -> e\nd, 1 -> f\ne, 0 -> e\ne, 1 -> f\nf, 0 -> f\nf, 1 -> f",
  inicial: "a",
  finales: "c, d, e",
}

export const partitionText = (partition: Partition) => partition.map((block) => `{${block.join(", ")}}`).join("  ")

export function MinimizationTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const automaton = useAutomaton(values)
  const outcome = useMemo(() => {
    if (!automaton.ok) return null
    const dfa = toCompleteDfa(automaton.value)
    return dfa.ok ? { ok: true as const, dfa: dfa.value, result: minimizeDfa(dfa.value) } : { ok: false as const, error: dfa.error }
  }, [automaton])

  return (
    <ToolLayout
      inputs={
        <>
          <AutomatonFields values={values} setValue={setValue} error={automaton.ok ? null : automaton.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {automaton.ok && outcome?.ok ? (
        <Results original={automaton.value} dfa={outcome.dfa} result={outcome.result} />
      ) : outcome && !outcome.ok ? (
        <InvalidNotice>{outcome.error}</InvalidNotice>
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Results({ original, dfa, result }: { original: Automaton; dfa: CompleteDfa; result: Minimization }) {
  const reachable = dfa.states.length - result.unreachable.length
  const merged = reachable - result.minimal.states.length
  const notes = [
    !original.deterministic && "El autómata no es determinista: se ha pasado antes a AFD por subconjuntos.",
    dfa.sink != null && `Se ha añadido el estado sumidero ${dfa.sink} para completar las transiciones que faltaban.`,
    result.unreachable.length > 0 && `Se eliminan los estados inaccesibles: ${result.unreachable.join(", ")}.`,
  ].filter(Boolean)

  return (
    <>
      <ResultCard
        label="Autómata mínimo"
        value={`${result.minimal.states.length} ${result.minimal.states.length === 1 ? "estado" : "estados"}`}
        detail={
          merged > 0
            ? `Se fusionan ${merged} ${merged === 1 ? "estado" : "estados"} equivalentes de los ${reachable} accesibles.`
            : `Ya era mínimo: no hay estados equivalentes entre los ${reachable} accesibles.`
        }
      />
      <StatGrid>
        <Stat label="Estados de partida" value={dfa.states.length} />
        <Stat label="Accesibles" value={reachable} />
        <Stat label="Estados del mínimo" value={result.minimal.states.length} />
        <Stat label="Pasos de partición" value={result.rounds.length} />
      </StatGrid>
      {notes.length > 0 && (
        <ul className="list-disc space-y-1 rounded-xl border p-4 pl-8 text-sm text-muted-foreground">
          {notes.map((note) => (
            <li key={String(note)}>{note}</li>
          ))}
        </ul>
      )}
      <DataTable
        caption="Partición de estados: se empieza separando finales y no finales y se divide un bloque si, con algún símbolo, sus estados van a bloques distintos"
        columns={["Paso", "Bloques"]}
        rows={result.rounds.map((round, index) => ({
          key: index,
          highlighted: index === result.rounds.length - 1,
          cells: [index === 0 ? "P0 (finales / no finales)" : `P${index}`, partitionText(round)],
        }))}
      />
      <AutomatonDrawing
        automaton={dfaAsAutomaton(result.minimal)}
        label={`Grafo del autómata mínimo, de ${result.minimal.states.length} estados`}
        caption="Grafo del autómata mínimo: cada estado es un bloque de la última partición."
      />
      <CompleteDfaTable dfa={result.minimal} caption="Tabla del autómata mínimo (→ estado inicial, * estado de aceptación)" />
      <Steps title="Cómo se hace a mano">
        <p>1. Se quitan los estados que no se alcanzan desde el inicial y se completa el autómata (un sumidero recoge lo que faltaba).</p>
        <p>2. P0 separa los estados de aceptación de los demás.</p>
        <p>
          3. Se repite: dos estados de un mismo bloque siguen juntos solo si, para cada símbolo, sus destinos están en el mismo bloque de la partición anterior.
          Cuando una ronda no divide ningún bloque, se para.
        </p>
        <p>4. Cada bloque final es un estado del mínimo. Tiene transición con un símbolo al bloque donde caen sus miembros (todos caen en el mismo).</p>
      </Steps>
    </>
  )
}
