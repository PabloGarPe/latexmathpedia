"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField, TextField } from "@/components/tools/fields"
import { GraphDrawing } from "@/components/tools/graph-drawing"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { TapeView } from "@/components/tools/tape-view"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { MAX_STEPS, parseTm, simulateTm, tapeContent, tmTransitionText, type Tm } from "@/lib/tools/automata/turing"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

// 0ⁿ1ⁿ: marca un 0 con X, el 1 correspondiente con Y y vuelve.
const DEFAULTS = {
  trans:
    "q0, 0 -> q1, X, R\nq0, Y -> q3, Y, R\nq0, _ -> q4, _, R\nq1, 0 -> q1, 0, R\nq1, Y -> q1, Y, R\nq1, 1 -> q2, Y, L\nq2, 0 -> q2, 0, L\nq2, Y -> q2, Y, L\nq2, X -> q0, X, R\nq3, Y -> q3, Y, R\nq3, _ -> q4, _, R",
  inicial: "q0",
  finales: "q4",
  entrada: "0011",
  max: "1000",
}

// En la tabla, con muchos pasos se enseñan los primeros y los últimos.
const TABLE_HEAD = 150
const TABLE_TAIL = 150

export function TuringTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const tm = useMemo(() => parseTm(values.trans, values.inicial, values.finales), [values.trans, values.inicial, values.finales])
  const limit = parseIntegerIn(values.max, "El máximo de pasos", 1, MAX_STEPS)

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Transiciones"
            value={values.trans}
            onChange={(v) => setValue("trans", v)}
            rows={10}
            error={tm.ok ? null : tm.error}
            hint="Una por línea: estado, leído -> nuevo, escrito, movimiento. Movimiento: L (o I) izquierda, R (o D) derecha, S quieta. El blanco es _ y la máquina es determinista."
          />
          <TextField label="Estado inicial" value={values.inicial} onChange={(v) => setValue("inicial", v)} />
          <TextField
            label="Estados de aceptación"
            value={values.finales}
            onChange={(v) => setValue("finales", v)}
            hint="Separados por comas. Si la máquina se queda sin transición en otro estado, rechaza."
          />
          <TextField
            label="Entrada en la cinta"
            value={values.entrada}
            onChange={(v) => setValue("entrada", v)}
            hint="La cabeza empieza sobre el primer símbolo. Vacía = cinta en blanco."
          />
          <TextField label="Máximo de pasos" value={values.max} onChange={(v) => setValue("max", v)} error={limit.ok ? null : limit.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {tm.ok && limit.ok ? <Results tm={tm.value} input={values.entrada.trim()} maxSteps={limit.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ tm, input, maxSteps }: { tm: Tm; input: string; maxSteps: number }) {
  const run = useMemo(() => simulateTm(tm, input, maxSteps), [tm, input, maxSteps])
  const diagram = useMemo(
    () => ({
      nodes: tm.states.map((state) => ({ id: state, start: state === tm.start, final: tm.accepting.includes(state) })),
      edges: tm.transitions.map((t) => ({ from: t.from, to: t.to, label: `${t.read}/${t.write},${t.move}` })),
    }),
    [tm],
  )
  const last = run.steps[run.steps.length - 1]
  const omitted = run.steps.length > TABLE_HEAD + TABLE_TAIL ? run.steps.length - TABLE_HEAD - TABLE_TAIL : 0
  const shown = run.steps
    .map((step, index) => ({ step, index }))
    .filter(({ index }) => !omitted || index < TABLE_HEAD || index >= run.steps.length - TABLE_TAIL)
  const content = tapeContent(last.config, tm.blank)

  return (
    <>
      <ResultCard
        label={`La entrada ${input ? `«${input}»` : "vacía"}…`}
        value={run.status === "accepted" ? "Se acepta" : run.status === "rejected" ? "Se rechaza" : "No ha parado"}
        detail={
          run.status === "accepted"
            ? `La máquina para en el estado de aceptación ${last.config.state} tras ${run.steps.length - 1} pasos.`
            : run.status === "rejected"
              ? `Se queda sin transición para (${last.config.state}, ${last.config.tape[last.config.head]}) tras ${run.steps.length - 1} pasos, en un estado que no es de aceptación.`
              : `Sigue en marcha tras ${maxSteps} pasos: puede que no pare nunca (el problema de la parada es indecidible). Sube el máximo si crees que sí.`
        }
      />
      <StatGrid>
        <Stat label="Pasos" value={run.steps.length - 1} />
        <Stat label="Estado final" value={last.config.state} />
        <Stat label="Contenido de la cinta" value={content === "" ? "vacía" : content} />
        <Stat label="Estados" value={tm.states.length} />
      </StatGrid>
      <div className="rounded-xl border bg-card p-4">
        <h2 className="mb-1 text-sm font-semibold">Cinta al final</h2>
        <TapeView tape={last.config.tape} head={last.config.head} blank={tm.blank} />
      </div>
      <DataTable
        caption={`Configuración tras cada paso (la casilla bajo la cabeza, entre corchetes)${omitted ? ` — se omiten los ${omitted} pasos intermedios` : ""}`}
        columns={["Paso", "Estado", "Cinta", "Transición"]}
        rows={shown.map(({ step, index }) => ({
          key: index,
          highlighted: index === run.steps.length - 1,
          cells: [
            String(index),
            step.config.state,
            step.config.tape.map((cell, i) => (i === step.config.head ? `[${cell}]` : cell)).join(" "),
            step.via ? tmTransitionText(step.via) : "—",
          ],
        }))}
      />
      <GraphDrawing
        nodes={diagram.nodes}
        edges={diagram.edges}
        directed
        layout="layers"
        labelSeparator="  |  "
        label={`Diagrama de la máquina de Turing, de ${tm.states.length} estados`}
        caption="Diagrama de estados: cada flecha lleva «leído/escrito,movimiento» (→ estado inicial; doble círculo, de aceptación)."
      />
      <Steps title="Cómo funciona la máquina">
        <p>
          La máquina tiene una cinta infinita por los dos lados, con el blanco ({tm.blank}) donde no se ha escrito nada, y una cabeza que lee la casilla actual.
          En cada paso, con el estado q y el símbolo a bajo la cabeza, busca la transición «q, a → p, b, M»: escribe b, se mueve (L izquierda, R derecha, S se
          queda) y pasa al estado p.
        </p>
        <p>
          Para cuando llega a un estado de aceptación (acepta) o cuando no hay transición para su estado y su símbolo en un estado que no es de aceptación
          (rechaza). Si no para, se corta al llegar al máximo de pasos.
        </p>
      </Steps>
    </>
  )
}
