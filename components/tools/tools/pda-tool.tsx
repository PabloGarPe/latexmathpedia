"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { GraphDrawing } from "@/components/tools/graph-drawing"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { SymbolButtons } from "@/components/tools/symbol-buttons"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parsePda, simulatePda, transitionText, type AcceptMode, type Pda } from "@/lib/tools/automata/pda"

const MODES = [
  { value: "final", label: "Por estado de aceptación" },
  { value: "empty", label: "Por pila vacía" },
] as const

// aⁿbⁿ con n ≥ 0.
const DEFAULTS = {
  trans: "q0, a, Z -> q0, AZ\nq0, a, A -> q0, AA\nq0, b, A -> q1, ε\nq1, b, A -> q1, ε\nq0, ε, Z -> q2, Z\nq1, ε, Z -> q2, Z",
  inicial: "q0",
  finales: "q2",
  pila: "Z",
  modo: "final",
  palabra: "aabb",
}

const SYMBOLS = [{ symbol: "ε", title: "Vacío (no lee, no consulta la pila o no apila)" }] as const

export function PdaTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: AcceptMode = values.modo === "empty" ? "empty" : "final"
  const pda = useMemo(() => parsePda(values.trans, values.inicial, values.finales, values.pila), [values.trans, values.inicial, values.finales, values.pila])
  const word = values.palabra.trim()

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Transiciones"
            value={values.trans}
            onChange={(v) => setValue("trans", v)}
            rows={8}
            error={pda.ok ? null : pda.error}
            hint="Una por línea: estado, entrada, cima -> nuevo estado, apilar. La cima primero al apilar (AZ deja A arriba). ε para no leer, no consultar la pila o no apilar. Varias opciones con ;"
          />
          <SymbolButtons label="Símbolos" symbols={SYMBOLS} onInsert={(symbol) => setValue("trans", `${values.trans}${symbol}`)} />
          <TextField label="Estado inicial" value={values.inicial} onChange={(v) => setValue("inicial", v)} />
          <TextField label="Símbolo inicial de la pila" value={values.pila} onChange={(v) => setValue("pila", v)} />
          <SelectField label="Aceptación" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "final" && (
            <TextField label="Estados de aceptación" value={values.finales} onChange={(v) => setValue("finales", v)} hint="Separados por comas." />
          )}
          <TextField label="Palabra a leer" value={values.palabra} onChange={(v) => setValue("palabra", v)} hint="Déjala vacía para la palabra vacía." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {pda.ok ? <Results pda={pda.value} word={word} mode={mode} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

const stackText = (stack: string) => (stack === "" ? "vacía" : stack)

function Results({ pda, word, mode }: { pda: Pda; word: string; mode: AcceptMode }) {
  const run = useMemo(() => simulatePda(pda, word, mode), [pda, word, mode])
  const diagram = useMemo(
    () => ({
      nodes: pda.states.map((state) => ({ id: state, start: state === pda.start, final: mode === "final" && pda.accepting.includes(state) })),
      edges: pda.transitions.map((t) => ({ from: t.from, to: t.to, label: `${t.input ?? "ε"}, ${t.pop ?? "ε"}/${t.push || "ε"}` })),
    }),
    [pda, mode],
  )
  const unknown = [...new Set(Array.from(word).filter((symbol) => !pda.transitions.some((t) => t.input === symbol)))]
  const last = run.path[run.path.length - 1]

  return (
    <>
      <ResultCard
        label={`La palabra ${word ? `«${word}»` : "vacía"} se…`}
        value={run.status === "accepted" ? "Acepta" : run.status === "rejected" ? "Rechaza" : "Sin decidir"}
        detail={
          run.status === "accepted"
            ? `Hay un cómputo que la lee entera y ${mode === "final" ? `termina en el estado de aceptación ${last.config.state}` : "deja la pila vacía"}.`
            : run.status === "rejected"
              ? `Ningún cómputo la lee entera y ${mode === "final" ? "termina en un estado de aceptación" : "deja la pila vacía"} (se han explorado las ${run.explored} configuraciones posibles).`
              : "Se ha cortado la exploración por tamaño (pasa de 20 000 configuraciones) sin llegar a una respuesta."
        }
      />
      {unknown.length > 0 && (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {unknown.length === 1 ? "El símbolo" : "Los símbolos"} {unknown.map((symbol) => `«${symbol}»`).join(", ")} no aparece{unknown.length === 1 ? "" : "n"}{" "}
          en ninguna transición: el autómata no puede leer{unknown.length === 1 ? "lo" : "los"}.
        </p>
      )}
      <StatGrid>
        <Stat label="Tipo" value={pda.deterministic ? "Determinista" : "No determinista"} />
        <Stat label="Estados" value={pda.states.length} />
        <Stat label="Configuraciones exploradas" value={run.explored} />
        <Stat label="Pasos del cómputo" value={run.path.length - 1} />
      </StatGrid>
      <DataTable
        caption={
          run.status === "accepted"
            ? "Cómputo que acepta (el más corto): configuración (estado, entrada que queda, pila con la cima a la izquierda) tras cada transición"
            : "Cómputo que más avanzó en la palabra: configuración (estado, entrada que queda, pila con la cima a la izquierda) tras cada transición"
        }
        columns={["Paso", "Estado", "Entrada que queda", "Pila (cima a la izquierda)", "Transición"]}
        rows={run.path.map((step, index) => ({
          key: index,
          highlighted: index === run.path.length - 1,
          cells: [
            String(index),
            step.config.state,
            step.config.rest === "" ? "ε" : step.config.rest,
            stackText(step.config.stack),
            step.via ? transitionText(step.via) : "—",
          ],
        }))}
      />
      <GraphDrawing
        nodes={diagram.nodes}
        edges={diagram.edges}
        directed
        layout="layers"
        labelSeparator="  |  "
        label={`Diagrama del autómata con pila, de ${pda.states.length} estados`}
        caption="Diagrama de transiciones: cada flecha lleva «entrada, cima/apilar» (→ estado inicial; doble círculo, de aceptación cuando se acepta por estado)."
      />
      <Steps title="Cómo se lee el autómata">
        <p>
          Una configuración es (estado, entrada que queda, pila). Una transición «p, a, X → q, γ» se puede aplicar si el estado es p, el siguiente símbolo es a
          y la cima es X: pasa a q, consume a, saca X y apila γ (la primera letra de γ queda en la cima). Con ε en lugar de a no se lee nada; con ε en lugar de
          X no se consulta la pila.
        </p>
        <p>
          Si el autómata es no determinista se exploran todas las opciones por anchura, así que el cómputo que se muestra es el más corto que acepta. La palabra
          se acepta si algún cómputo la lee entera y termina en un estado de aceptación (o con la pila vacía, según el modo elegido).
        </p>
      </Steps>
    </>
  )
}
