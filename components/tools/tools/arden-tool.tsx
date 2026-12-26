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
import { ardenSolve, equationText } from "@/lib/tools/automata/arden"
import { regexText } from "@/lib/tools/automata/regex"

const DEFAULTS = { trans: "e, a -> o\ne, b -> e\no, a -> e\no, b -> o", inicial: "e", finales: "e" }

export function ArdenTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const automaton = useAutomaton(values)
  const result = useMemo(() => (automaton.ok ? ardenSolve(automaton.value) : null), [automaton])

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
            label={`Lenguaje de X_${automaton.value.start}`}
            value={<span className="font-mono text-2xl break-words">{regexText(result.regex)}</span>}
            detail="Obtenido despejando cada incógnita con la regla de Arden (la unión se escribe +)."
          />
          <StatGrid>
            <Stat label="Incógnitas" value={result.order.length} />
            <Stat label="Despejes" value={result.steps.length - 1} />
            <Stat label="Tipo" value={automaton.value.hasEpsilon ? "AFND-ε" : automaton.value.deterministic ? "AFD" : "AFND"} />
          </StatGrid>
          <AutomatonDrawing
            automaton={automaton.value}
            label={`Grafo del autómata con ${automaton.value.states.length} estados`}
            caption="Autómata de partida (→ estado inicial, doble círculo de aceptación)."
          />
          <div className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="text-sm font-semibold">Sistema de ecuaciones y despejes, paso a paso</h2>
            <ol className="space-y-3 text-sm">
              {result.steps.map((step, index) => (
                <li key={index}>
                  <p className="font-medium">
                    {step.solved == null
                      ? "Sistema de partida: una ecuación por estado"
                      : step.loop && step.loop.t !== "empty"
                        ? `Se despeja X_${step.solved} (Arden con R = ${regexText(step.loop)}: X = R*·S)`
                        : `Se despeja X_${step.solved} (sin bucle: se sustituye tal cual)`}
                  </p>
                  <ul className="mt-1 space-y-0.5 font-mono text-[13px] text-muted-foreground">
                    {step.equations.map((equation) => (
                      <li key={equation.state} className="break-words">
                        {equationText(equation)}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
          <Steps title="Cómo funciona la regla de Arden">
            <p>
              Cada estado q tiene una incógnita X_q: el lenguaje de las palabras que llevan de q a un estado de aceptación. Si q tiene una transición con a hacia p,
              aparece el sumando a·X_p, y si q es de aceptación se suma ε.
            </p>
            <p>
              Para despejar X = R·X + S se usa X = R*·S. Se sustituye la solución en las demás ecuaciones y se repite hasta que solo queda la del estado inicial.
            </p>
          </Steps>
        </>
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}
