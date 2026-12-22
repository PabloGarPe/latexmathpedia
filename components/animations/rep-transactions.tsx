"use client"

import { useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { ANOMALIES, LEVELS, runAnomaly, type Level } from "@/lib/animations/repositories"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices } from "./plot"

const SHORT: Record<Level, string> = { "READ UNCOMMITTED": "Read uncommitted", "READ COMMITTED": "Read committed", "REPEATABLE READ": "Repeatable read", SERIALIZABLE: "Serializable" }
const TX = { 1: "border-blue-500 bg-blue-500/10", 2: "border-orange-500 bg-orange-500/10" }

// Dos transacciones, la misma secuencia de operaciones y un nivel de aislamiento que decide qué ve cada una.
export function TransactionAnomalies() {
  const [id, setId] = useState(ANOMALIES[0].id)
  const [level, setLevel] = useState<Level>("READ UNCOMMITTED")
  const [index, setIndex] = useState(5)
  const anomaly = ANOMALIES.find((option) => option.id === id)!
  const { timeline, broken } = runAnomaly(anomaly, level)
  const current = Math.min(index, timeline.length - 1)
  const finished = current === timeline.length - 1
  return (
    <AnimationFrame title="La misma secuencia, cuatro niveles de aislamiento">
      <Choices label="Anomalía" options={ANOMALIES} value={id} onChange={(value) => { setId(value); setIndex(0) }} />
      <div className="overflow-hidden rounded-lg border bg-background text-sm">
        <div className="grid grid-cols-[1fr_minmax(5.5rem,0.7fr)_1fr] border-b text-center font-medium">
          <span className="p-2 text-blue-700 dark:text-blue-400">T1</span>
          <span className="border-x p-2">{anomaly.datum}</span>
          <span className="p-2 text-orange-700 dark:text-orange-400">T2</span>
        </div>
        {/* Siempre el hueco de la secuencia más larga: al cambiar de anomalía no se mueve nada. */}
        <div className="grid h-72 auto-rows-[3rem]">
          {timeline.map((row, i) => (
            <div key={`${id}-${i}`} aria-hidden={i > current} className={cn("grid grid-cols-[1fr_minmax(5.5rem,0.7fr)_1fr] items-stretch transition-opacity duration-300 motion-reduce:transition-none", i > current ? "opacity-0" : i === current ? "" : "opacity-60")}>
              {([1, 0, 2] as const).map((column) =>
                column === 0 ? (
                  <span key={column} className="flex items-center justify-center gap-1.5 border-x font-semibold tabular-nums">
                    {row.committed}
                    {row.pending !== null && <span className="rounded border border-dashed px-1 text-xs font-normal text-muted-foreground">{row.pending}</span>}
                  </span>
                ) : (
                  <span key={column} className="flex min-w-0 items-center p-1.5">
                    {row.tx === column && (
                      <span className={cn("w-full rounded-md border px-1.5 py-1 text-center text-xs leading-tight sm:text-sm", row.aborted ? "border-red-500 bg-red-500/10" : TX[column])}>
                        {row.text}
                        {row.text === "Lee" && <strong className="tabular-nums"> {row.value}</strong>}
                      </span>
                    )}
                  </span>
                ),
              )}
            </div>
          ))}
        </div>
      </div>
      <Stepper count={timeline.length} index={current} onChange={setIndex} intervalMs={1300} firstNumber={1} />
      <Choices label="Nivel de aislamiento" options={LEVELS.map((value) => ({ value, text: SHORT[value] }))} value={level} onChange={(value) => { setLevel(value); setIndex(timeline.length - 1) }} />
      <StepNotes
        index={!finished ? 0 : broken ? 1 : 2}
        steps={[
          { title: "Sigue la secuencia hasta el final", note: "En el centro, el valor confirmado. En el recuadro de rayas, lo que una transacción ha escrito y aún no ha confirmado." },
          { title: `✗ ${anomaly.text}`, note: anomaly.bad },
          { title: "✓ En este nivel no pasa", note: anomaly.good },
        ]}
      />
    </AnimationFrame>
  )
}

type Side = { a: string; b: string; changed?: "a" | "b"; state: string; tone?: "ok" | "bad" }
type Frame = { title: string; note: string; global: { a: number; b: number }; one: Side; two: Side }
const frames = (same: boolean): Frame[] => [
  { title: "Cada una hace su foto", note: "T1 y T2 empiezan casi a la vez y copian el estado que hay. Desde aquí, cada una trabaja con su copia.", global: { a: 5, b: 8 }, one: { a: "5", b: "8", state: "simulando" }, two: { a: "5", b: "8", state: "simulando" } },
  { title: "T2 escribe en su copia", note: "El estado global no se entera. Tampoco T1. Nadie espera a nadie.", global: { a: 5, b: 8 }, one: { a: "5", b: "8", state: "simulando" }, two: { a: "25", b: "8", changed: "a", state: "ha escrito a" } },
  { title: "T2 confirma", note: "Se comprueba que nadie más haya confirmado un cambio en lo que ella ha escrito. Todo bien: su copia pasa a ser la buena.", global: { a: 25, b: 8 }, one: { a: "5", b: "8", state: "sigue viendo su foto" }, two: { a: "25", b: "8", changed: "a", state: "confirmada", tone: "ok" } },
  same
    ? { title: "T1 escribe a, sin saber nada", note: "En su foto, a todavía vale 5. Trabaja con un dato que ya es viejo.", global: { a: 25, b: 8 }, one: { a: "15", b: "8", changed: "a", state: "ha escrito a" }, two: { a: "25", b: "8", changed: "a", state: "confirmada", tone: "ok" } }
    : { title: "T1 escribe b", note: "Es otro dato. Su foto de a es vieja, pero no la ha tocado.", global: { a: 25, b: 8 }, one: { a: "5", b: "9", changed: "b", state: "ha escrito b" }, two: { a: "25", b: "8", changed: "a", state: "confirmada", tone: "ok" } },
  same
    ? { title: "T1 intenta confirmar: conflicto", note: "Las dos han escrito a, y T2 confirmó antes. Gana la primera que confirma: T1 se deshace y tiene que empezar otra vez con una foto nueva.", global: { a: 25, b: 8 }, one: { a: "15", b: "8", changed: "a", state: "ROLLBACK", tone: "bad" }, two: { a: "25", b: "8", changed: "a", state: "confirmada", tone: "ok" } }
    : { title: "T1 confirma sin problema", note: "Han escrito cosas distintas, así que caben las dos. Con suerte, este es el caso habitual, y nadie ha tenido que esperar.", global: { a: 25, b: 9 }, one: { a: "5", b: "9", changed: "b", state: "confirmada", tone: "ok" }, two: { a: "25", b: "8", changed: "a", state: "confirmada", tone: "ok" } },
]
const CASES = [{ id: "mismo", text: "Escriben el mismo dato" }, { id: "distinto", text: "Escriben datos distintos" }]

// MVCC con las tres fases de los apuntes: simulación, validación y escritura.
export function SnapshotIsolation() {
  const [id, setId] = useState("mismo")
  const [index, setIndex] = useState(1)
  const steps = frames(id === "mismo")
  const { global, one, two } = steps[index]
  const card = (name: string, side: Side, color: string) => (
    <div className={cn("space-y-1 rounded-lg border-2 p-2 text-center text-sm transition-colors duration-300", side.tone === "bad" ? "border-red-500 bg-red-500/10" : side.tone === "ok" ? "border-emerald-500 bg-emerald-500/10" : color)}>
      <div className="font-medium">Copia de {name}</div>
      {(["a", "b"] as const).map((key) => (
        <div key={key} className={cn("rounded font-mono tabular-nums transition-colors duration-300", side.changed === key && "bg-orange-500/25 font-bold")}>{key} = {side[key]}</div>
      ))}
      <div className="text-xs text-muted-foreground">{side.state}</div>
    </div>
  )
  return (
    <AnimationFrame title="Cada transacción trabaja con su foto">
      <Choices label="Caso" options={CASES} value={id} onChange={(value) => { setId(value); if (index > 2) setIndex(2) }} />
      <div className="grid grid-cols-3 items-stretch gap-2">
        {card("T1", one, "border-blue-500 bg-blue-500/10")}
        <div className="space-y-1 rounded-lg border-2 border-foreground/60 bg-background p-2 text-center text-sm">
          <div className="font-medium">Base de datos</div>
          <div className="font-mono font-bold tabular-nums">a = {global.a}</div>
          <div className="font-mono font-bold tabular-nums">b = {global.b}</div>
          <div className="text-xs text-muted-foreground">lo confirmado</div>
        </div>
        {card("T2", two, "border-orange-500 bg-orange-500/10")}
      </div>
      <StepNotes steps={steps} index={index} />
      <Stepper count={steps.length} index={index} onChange={setIndex} intervalMs={2600} firstNumber={1} />
    </AnimationFrame>
  )
}
