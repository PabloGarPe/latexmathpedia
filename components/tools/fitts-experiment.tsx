"use client"

import { useMemo, useRef, useState } from "react"
import { DataTable } from "@/components/tools/data-table"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ScatterChart } from "@/components/tools/scatter-chart"
import { Button } from "@/components/ui/button"
import { useElementWidth } from "@/hooks/use-element-width"
import { formatNumber } from "@/lib/tools/format"
import { buildConditions, fittsIndex, summarize, type Condition, type Trial } from "@/lib/tools/hci/laws"
import { cn } from "@/lib/utils"

// Experimento de Fitts en la propia página: dos barras verticales, una resaltada; el alumno pulsa la
// resaltada y el objetivo pasa a la otra. En cada condición (distancia y anchura) hay un primer clic sin
// medir y ocho medidos. Nada sale del navegador.
const TIMED_PER_CONDITION = 8
const AREA_HEIGHT = 140

type Phase = "idle" | "running" | "done"

function shuffled<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function FittsExperiment({ onUse }: { onUse: (a: number, b: number) => void }) {
  const [areaRef, width] = useElementWidth<HTMLDivElement>()
  const [phase, setPhase] = useState<Phase>("idle")
  const [conditions, setConditions] = useState<Condition[]>([])
  const [index, setIndex] = useState(0)
  // Clics hechos en la condición actual: 0 es el que arranca el reloj.
  const [clicks, setClicks] = useState(0)
  const [trials, setTrials] = useState<Trial[]>([])
  const last = useRef(0)

  const condition = conditions[index]
  // El objetivo activo alterna: izquierda en los clics pares.
  const activeLeft = clicks % 2 === 0

  const start = () => {
    setConditions(shuffled(buildConditions(width - 24)))
    setIndex(0)
    setClicks(0)
    setTrials([])
    setPhase("running")
  }

  const press = (event: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== "running" || !condition) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left
    const centre = rect.width / 2 + (activeLeft ? -condition.d / 2 : condition.d / 2)
    const hit = Math.abs(x - centre) <= condition.w / 2
    const now = performance.now()
    if (clicks === 0) {
      // El primer clic solo arranca el reloj: hay que acertarlo.
      if (!hit) return
      last.current = now
      setClicks(1)
      return
    }
    const trial: Trial = { d: condition.d, w: condition.w, ms: now - last.current, hit }
    last.current = now
    setTrials((previous) => [...previous, trial])
    if (clicks >= TIMED_PER_CONDITION) {
      if (index + 1 >= conditions.length) setPhase("done")
      else {
        setIndex(index + 1)
        setClicks(0)
      }
    } else setClicks(clicks + 1)
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span aria-live="polite" className="text-muted-foreground">
            {phase === "idle" && "Seis pruebas de nueve clics. Pulsa la barra resaltada lo más rápido que puedas, sin fallar."}
            {phase === "running" && condition && (
              <>
                Prueba {index + 1} de {conditions.length} · clic {clicks === 0 ? "de salida (no cuenta)" : `${clicks} de ${TIMED_PER_CONDITION}`}
              </>
            )}
            {phase === "done" && "Terminado. Estos son tus resultados."}
          </span>
          {phase === "running" && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setPhase("idle")} className="cursor-pointer">
              Cancelar
            </Button>
          )}
        </div>
        <div ref={areaRef}>
          <div
            onPointerDown={press}
            style={{ height: AREA_HEIGHT, touchAction: "manipulation" }}
            className={cn("relative overflow-hidden rounded-lg border bg-muted/40 select-none", phase === "running" ? "cursor-crosshair" : "opacity-70")}
            role="application"
            aria-label="Zona del experimento: pulsa la barra resaltada"
          >
            {phase === "running" &&
              condition &&
              [true, false].map((left) => (
                <div
                  key={String(left)}
                  aria-hidden="true"
                  className={cn("absolute top-0 h-full", left === activeLeft ? "bg-primary" : "bg-foreground/15")}
                  style={{ width: condition.w, left: `calc(50% + ${(left ? -condition.d : condition.d) / 2}px - ${condition.w / 2}px)` }}
                />
              ))}
          </div>
        </div>
        {phase !== "running" && (
          <Button type="button" onClick={start} className="mt-3 cursor-pointer">
            {phase === "done" ? "Repetir el experimento" : "Empezar"}
          </Button>
        )}
      </div>
      {phase === "done" && <Results trials={trials} onUse={onUse} />}
    </div>
  )
}

function Results({ trials, onUse }: { trials: Trial[]; onUse: (a: number, b: number) => void }) {
  const summary = useMemo(() => summarize(trials), [trials])
  const { fit } = summary
  return (
    <>
      <ResultCard
        label="Tu capacidad de transmisión (throughput)"
        value={summary.throughput != null ? `${formatNumber(summary.throughput, 3)} bits/s` : "—"}
        detail={`${trials.length} clics medidos, ${formatNumber(summary.errorRate * 100, 3)} % de fallos. Una persona suele estar entre 3 y 6 bits/s con el ratón.`}
      />
      {fit ? (
        <>
          <StatGrid>
            <Stat label="Ordenada a (ms)" value={formatNumber(fit.intercept, 4)} />
            <Stat label="Pendiente b (ms/bit)" value={formatNumber(fit.slope, 4)} />
            <Stat label="R²" value={fit.r2 != null ? formatNumber(fit.r2, 3) : "—"} />
          </StatGrid>
          <ScatterChart
            points={summary.rows.filter((row) => row.meanMs != null).map((row) => ({ x: row.id, y: row.meanMs as number }))}
            slope={fit.slope}
            intercept={fit.intercept}
            prediction={null}
            label="Tiempo medio de movimiento (ms) frente al índice de dificultad (bits), con tu recta de Fitts"
          />
          <Button type="button" variant="outline" onClick={() => onUse(Number(fit.intercept.toPrecision(5)), Number(fit.slope.toPrecision(5)))} className="cursor-pointer">
            Llevar mi recta a la calculadora
          </Button>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">No hay aciertos suficientes en dos condiciones para ajustar la recta.</p>
      )}
      <DataTable
        caption="Por condición: el tiempo medio solo cuenta los aciertos"
        columns={["D (px)", "W (px)", "ID (bits)", "MT medio (ms)", "Fallos", "bits/s"]}
        rows={summary.rows.map((row) => ({
          key: `${row.d}-${row.w}`,
          cells: [row.d, row.w, formatNumber(fittsIndex(row.d, row.w), 3), row.meanMs != null ? formatNumber(row.meanMs, 4) : "—", `${row.errors} de ${row.trials}`, row.throughput != null ? formatNumber(row.throughput, 3) : "—"],
        }))}
      />
    </>
  )
}
