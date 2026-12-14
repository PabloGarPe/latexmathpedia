"use client"

import { useMemo } from "react"
import { AutomatonDrawing, AutomatonFields, useAutomaton } from "@/components/tools/automaton-views"
import { ToolActions } from "@/components/tools/copy-link-button"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { NEW_FINAL, NEW_START, regexText, stateElimination } from "@/lib/tools/automata/regex"

const DEFAULTS = { trans: "e, a -> o\ne, b -> e\no, a -> e\no, b -> o", inicial: "e", finales: "e" }

export function DfaToRegexTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const automaton = useAutomaton(values)
  const result = useMemo(() => (automaton.ok ? stateElimination(automaton.value) : null), [automaton])

  return (
    <ToolLayout
      inputs={
        <>
          <AutomatonFields values={values} setValue={setValue} error={automaton.ok ? null : automaton.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {automaton.ok && result ? (
        <>
          <ResultCard
            label="Expresión regular del lenguaje del autómata"
            value={<span className="font-mono text-2xl break-words">{regexText(result.regex)}</span>}
            detail={`Obtenida eliminando ${result.steps.length - 1} ${result.steps.length - 1 === 1 ? "estado" : "estados"} (la unión se escribe +).`}
          />
          <StatGrid>
            <Stat label="Estados" value={automaton.value.states.length} />
            <Stat label="Eliminados" value={result.steps.length - 1} />
            <Stat label="Tipo" value={automaton.value.hasEpsilon ? "AFND-ε" : automaton.value.deterministic ? "AFD" : "AFND"} />
          </StatGrid>
          <AutomatonDrawing
            automaton={automaton.value}
            label={`Grafo del autómata con ${automaton.value.states.length} estados`}
            caption="Autómata de partida (→ estado inicial, doble círculo de aceptación)."
          />
          <div className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="text-sm font-semibold">Eliminación de estados, paso a paso</h2>
            <ol className="space-y-3 text-sm">
              {result.steps.map((step, index) => (
                <li key={index}>
                  <p className="font-medium">
                    {step.removed == null ? `Estado de partida, con los nuevos ${NEW_START} y ${NEW_FINAL} unidos con ε` : `Se elimina ${step.removed}`}
                  </p>
                  <ul className="mt-1 space-y-0.5 font-mono text-[13px] text-muted-foreground">
                    {step.edges.length === 0 ? (
                      <li>sin aristas: el lenguaje es ∅</li>
                    ) : (
                      step.edges.map((edge) => (
                        <li key={`${edge.from}-${edge.to}`}>
                          {edge.from} → {edge.to} : {regexText(edge.label)}
                        </li>
                      ))
                    )}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
          <Steps title="Cómo funciona la eliminación de estados">
            <p>
              Se añaden un estado inicial {NEW_START} (con ε hacia el inicial) y uno final {NEW_FINAL} (con ε desde cada estado de aceptación). Después se quita
              cada estado s del autómata: por cada par de aristas p → s y s → q se crea (o se une, con +) la arista p → q con la expresión
              R(p,s)·R(s,s)*·R(s,q). Al quedar solo {NEW_START} y {NEW_FINAL}, la etiqueta de la arista que los une es la expresión.
            </p>
            <p>Los estados que no son alcanzables o que no llevan a un estado de aceptación se descartan antes de empezar.</p>
          </Steps>
        </>
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}
