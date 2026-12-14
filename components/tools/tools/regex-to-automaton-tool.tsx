"use client"

import { useMemo } from "react"
import { AutomatonDrawing, TransitionTable } from "@/components/tools/automaton-views"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { SymbolButtons } from "@/components/tools/symbol-buttons"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { dfaAsAutomaton, minimizeDfa, toCompleteDfa } from "@/lib/tools/automata/dfa"
import { run, type Automaton } from "@/lib/tools/automata/fa"
import { parseRegex, regexText, thompson } from "@/lib/tools/automata/regex"

const DEFAULTS = { er: "(a+b)*abb", palabra: "aabb" }

const SYMBOLS = [
  { symbol: "ε", title: "Palabra vacía" },
  { symbol: "∅", title: "Lenguaje vacío" },
  { symbol: "+", title: "Unión" },
  { symbol: "*", title: "Cierre de Kleene" },
  { symbol: "(", title: "Abrir paréntesis" },
  { symbol: ")", title: "Cerrar paréntesis" },
] as const

const stateSet = (states: string[]) => (states.length === 0 ? "∅" : `{${states.join(", ")}}`)

export function RegexToAutomatonTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const regex = useMemo(() => parseRegex(values.er), [values.er])
  const nfa = useMemo(() => (regex.ok ? thompson(regex.value) : null), [regex])
  const word = values.palabra.trim()

  return (
    <ToolLayout
      inputs={
        <>
          <TextField
            label="Expresión regular"
            value={values.er}
            onChange={(v) => setValue("er", v)}
            error={regex.ok ? null : regex.error}
            hint="Símbolos de un carácter. Unión: + o |. Concatenación: yuxtaponer. Cierre: *. Opcional: ?. ε y ∅ para la palabra vacía y el lenguaje vacío."
          />
          <SymbolButtons label="Símbolos de la expresión" symbols={SYMBOLS} onInsert={(symbol) => setValue("er", `${values.er}${symbol}`)} />
          <TextField label="Palabra a comprobar" value={values.palabra} onChange={(v) => setValue("palabra", v)} hint="Déjala vacía para la palabra vacía." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {regex.ok && nfa ? <Results regexText={regexText(regex.value)} nfa={nfa} word={word} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ regexText: text, nfa, word }: { regexText: string; nfa: Automaton; word: string }) {
  const reading = run(nfa, word)
  const dfa = useMemo(() => {
    const complete = toCompleteDfa(nfa)
    return complete.ok ? minimizeDfa(complete.value).minimal : null
  }, [nfa])
  const epsilons = nfa.transitions.filter((transition) => transition.symbol == null).length

  return (
    <>
      <ResultCard
        label={`La palabra ${word ? `«${word}»` : "vacía"} pertenece al lenguaje de «${text}»`}
        value={reading.accepted ? "Sí" : "No"}
        detail={`El AFND-ε termina en ${stateSet(reading.steps[reading.steps.length - 1].states)}${reading.accepted ? ", que contiene el estado de aceptación." : ", sin el estado de aceptación."}`}
      />
      <StatGrid>
        <Stat label="Estados del AFND-ε" value={nfa.states.length} />
        <Stat label="Transiciones" value={nfa.transitions.length} />
        <Stat label="Transiciones ε" value={epsilons} />
        <Stat label="Estados del AFD mínimo" value={dfa ? dfa.states.length : "—"} />
      </StatGrid>
      <AutomatonDrawing
        automaton={nfa}
        highlighted={reading.steps[reading.steps.length - 1].states}
        label={`Autómata de Thompson de ${nfa.states.length} estados`}
        caption="AFND-ε obtenido con el método de Thompson (→ estado inicial, doble círculo el de aceptación). Resaltados, los estados donde termina la lectura de la palabra."
      />
      <DataTable
        caption="Lectura de la palabra (con la clausura-ε en cada paso)"
        columns={["Paso", "Símbolo leído", "Estados activos"]}
        rows={reading.steps.map((step, index) => ({
          key: index,
          highlighted: index === reading.steps.length - 1,
          cells: [String(index), step.symbol ?? "—", stateSet(step.states)],
        }))}
      />
      <DataTable
        caption="Transiciones del AFND-ε"
        columns={["Origen", "Símbolo", "Destino"]}
        rows={nfa.transitions.map((transition, index) => ({ key: index, cells: [transition.from, transition.symbol ?? "ε", transition.to] }))}
      />
      {dfa && (
        <>
          <AutomatonDrawing
            automaton={dfaAsAutomaton(dfa)}
            label={`AFD mínimo equivalente, de ${dfa.states.length} estados`}
            caption="AFD mínimo equivalente (subconjuntos y minimización). Los nombres entre llaves son los estados del AFND-ε que agrupa cada bloque."
          />
          <TransitionTable automaton={dfaAsAutomaton(dfa)} caption="Tabla del AFD mínimo (→ estado inicial, * estado de aceptación)" />
        </>
      )}
      <Steps title="Cómo se construye con el método de Thompson">
        <p>Cada trozo de la expresión es un autómata con un único estado inicial y uno de aceptación, y se combinan solo con transiciones ε:</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>Un símbolo a: dos estados unidos por una transición con a.</li>
          <li>Unión R + S: un estado inicial nuevo con ε hacia el inicio de R y el de S, y los finales de ambos con ε hacia un final nuevo.</li>
          <li>Concatenación RS: el final de R se une con ε al inicio de S.</li>
          <li>Cierre R*: se añaden ε del final de R a su inicio (repetir) y del nuevo inicio al nuevo final (cero veces).</li>
        </ul>
      </Steps>
    </>
  )
}
