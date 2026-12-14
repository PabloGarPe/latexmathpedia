"use client"

import { useMemo } from "react"
import { AutomatonDrawing, AutomatonFields, useAutomaton } from "@/components/tools/automaton-views"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { compareDfas, toCompleteDfa } from "@/lib/tools/automata/dfa"

const DEFAULTS = {
  trans: "q0, a -> q1\nq0, b -> q0\nq1, a -> q1\nq1, b -> q2\nq2, a -> q1\nq2, b -> q0",
  inicial: "q0",
  finales: "q2",
  btrans: "p0, a -> p0\np0, b -> p1\np1, a -> p0\np1, b -> p1",
  binicial: "p0",
  bfinales: "p1",
}

const quote = (word: string) => (word === "" ? "ε (la palabra vacía)" : `«${word}»`)

export function DfaEquivalenceTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const first = useAutomaton(values)
  const second = useAutomaton(values, "b")
  const outcome = useMemo(() => {
    if (!first.ok || !second.ok) return null
    const alphabet = [...new Set([...first.value.alphabet, ...second.value.alphabet])].sort()
    const a = toCompleteDfa(first.value, alphabet)
    const b = toCompleteDfa(second.value, alphabet)
    if (!a.ok) return { ok: false as const, error: `Autómata A: ${a.error}` }
    if (!b.ok) return { ok: false as const, error: `Autómata B: ${b.error}` }
    return { ok: true as const, comparison: compareDfas(a.value, b.value), alphabet }
  }, [first, second])

  return (
    <ToolLayout
      inputs={
        <>
          <AutomatonFields values={values} setValue={setValue} title="de A" error={first.ok ? null : first.error} rows={6} />
          <div className="space-y-4 border-t pt-4">
            <AutomatonFields values={values} setValue={setValue} prefix="b" title="de B" error={second.ok ? null : second.error} rows={6} />
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {first.ok && second.ok && outcome?.ok ? (
        <>
          <ResultCard
            label="Los lenguajes de A y de B"
            value={outcome.comparison.equivalent ? "Son iguales" : "Son distintos"}
            detail={
              outcome.comparison.equivalent
                ? "Desde (inicial A, inicial B) todos los pares alcanzables aceptan los dos o ninguno de los dos."
                : `Contraejemplo (el más corto): ${quote(outcome.comparison.counterexample ?? "")}, que lo acepta ${outcome.comparison.acceptedBy === "first" ? "A y rechaza B" : "B y rechaza A"}.`
            }
          />
          <StatGrid>
            <Stat label="Estados de A" value={first.value.states.length} />
            <Stat label="Estados de B" value={second.value.states.length} />
            <Stat label="Pares recorridos" value={outcome.comparison.visited.length} />
            <Stat label="Alfabeto común" value={`{${outcome.alphabet.join(", ")}}`} />
          </StatGrid>
          <DataTable
            caption="Recorrido por anchura del autómata producto (el último par es el que distingue, si lo hay)"
            columns={["Palabra", "Estado de A", "Estado de B", "Aceptan"]}
            rows={outcome.comparison.visited.map((pair, index) => ({
              key: index,
              highlighted: pair.differs,
              cells: [pair.word === "" ? "ε" : pair.word, pair.a, pair.b, pair.differs ? "solo uno" : "los dos o ninguno"],
            }))}
          />
          <AutomatonDrawing automaton={first.value} label="Grafo del autómata A" caption="Autómata A." />
          <AutomatonDrawing automaton={second.value} label="Grafo del autómata B" caption="Autómata B." />
          <Steps title="Cómo se comprueba">
            <p>
              Se completan los dos autómatas sobre el mismo alfabeto (un sumidero recoge las transiciones que faltan) y se recorre, a partir del par (inicial de
              A, inicial de B), el autómata producto: cada símbolo lleva el par (p, q) a (δ<sub>A</sub>(p, a), δ<sub>B</sub>(q, a)).
            </p>
            <p>
              Si en algún par uno de los estados es de aceptación y el otro no, la palabra que llevó hasta ahí está en un lenguaje y no en el otro. Al recorrer
              por anchura, esa palabra es la más corta. Si no aparece ningún par así, los lenguajes son iguales.
            </p>
          </Steps>
        </>
      ) : outcome && !outcome.ok ? (
        <InvalidNotice>{outcome.error}</InvalidNotice>
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}
