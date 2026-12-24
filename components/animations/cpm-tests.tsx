"use client"

import { useEffect, useRef, useState, type FormEvent, type PointerEvent, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { useElementWidth } from "@/hooks/use-element-width"
import { choicePoints, fitLine, FITTS_MS, HICK_MS, RING_SIZES, ringPositions, sameAnswer, SPAN, spanItems, spanNext, spanStart, type Choice, type Line, type Point, type SpanMode, type SpanState } from "@/lib/animations/people"
import { buildConditions, summarize, type Condition, type Trial } from "@/lib/tools/hci/laws"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, Plot } from "./plot"
import { Stats } from "./tec-diode"

type Phase = "idle" | "running" | "done"
const ms = (value: number) => `${Math.round(value)} ms`
const shuffled = <T,>(items: T[]) => {
  const rest = [...items]
  return items.map(() => rest.splice(Math.floor(Math.random() * rest.length), 1)[0])
}

// Tus tiempos en naranja y, en azul, lo que predicen los apuntes.
function TimeChart({ points, line, perBit, bits, label, xName }: { points: Point[]; line: Line | null; perBit: number; bits: number; label: string; xName: string }) {
  const top = Math.max(1200, ...points.map((point) => point.y * 1.15))
  return (
    <Plot x={[-0.35, bits]} y={[-top * 0.12, top]} label={label} ratio={0.42} min={190} max={240} xName={xName} yName="ms">
      {({ px, py }) => (
        <>
          <line x1={px(0)} y1={py(0)} x2={px(bits)} y2={py(perBit * bits)} strokeWidth={2} className="stroke-blue-600 dark:stroke-blue-400" />
          <text x={px(bits) - 6} y={py(perBit * bits) - 8} textAnchor="end" fontSize={12} className="fill-blue-700 dark:fill-blue-400">apuntes</text>
          {line && <line x1={px(0)} y1={py(line.intercept)} x2={px(bits)} y2={py(line.intercept + line.slope * bits)} strokeWidth={2} strokeDasharray="6 4" className="stroke-orange-500" />}
          {points.map((point) => <circle key={point.x} cx={px(point.x)} cy={py(point.y)} r={5} className="fill-orange-500" />)}
        </>
      )}
    </Plot>
  )
}

// Botón de empezar y, al lado, por dónde vas. Mide siempre lo mismo.
function Control({ phase, onStart, onCancel, children }: { phase: Phase; onStart: () => void; onCancel: () => void; children: ReactNode }) {
  return (
    <div className="flex h-9 items-center gap-3 text-sm tabular-nums">
      <Button type="button" size="sm" variant={phase === "running" ? "outline" : "default"} className="cursor-pointer" onClick={phase === "running" ? onCancel : onStart}>
        {phase === "running" ? "Cancelar" : phase === "done" ? "Repetir" : "Empezar"}
      </Button>
      <span className="truncate text-muted-foreground">{children}</span>
    </div>
  )
}

const CLICKS = 4
const MARGIN = 24
// Ley de Fitts: se pulsa la barra naranja, que salta de un lado al otro, con seis tamaños y distancias.
export function PointingTest() {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const [phase, setPhase] = useState<Phase>("idle")
  const [conditions, setConditions] = useState<Condition[]>([])
  const [at, setAt] = useState({ index: 0, clicks: 0 })
  const [trials, setTrials] = useState<Trial[]>([])
  const last = useRef(0)
  const { rows, errorRate } = summarize(trials)
  const points = rows.flatMap((row) => (row.meanMs === null ? [] : [{ x: row.id, y: row.meanMs }]))
  const line = phase === "done" ? fitLine(points) : null
  const shown = phase === "running" ? conditions[at.index] : { d: Math.round((width - MARGIN) * 0.6), w: 48 }
  const left = at.clicks % 2 === 0

  const start = () => {
    setConditions(shuffled(buildConditions(width - MARGIN)))
    setAt({ index: 0, clicks: 0 })
    setTrials([])
    setPhase("running")
  }
  const press = (event: PointerEvent<HTMLDivElement>) => {
    if (phase !== "running") return
    const box = event.currentTarget.getBoundingClientRect()
    const hit = Math.abs(event.clientX - box.left - box.width / 2 - ((left ? -1 : 1) * shown.d) / 2) <= shown.w / 2
    const now = performance.now()
    // El primer toque de cada pareja solo pone el reloj en marcha, y hay que acertarlo.
    if (at.clicks === 0 && !hit) return
    if (at.clicks > 0) setTrials([...trials, { ...shown, ms: now - last.current, hit }])
    last.current = now
    if (at.clicks < CLICKS) setAt({ ...at, clicks: at.clicks + 1 })
    else if (at.index + 1 < conditions.length) setAt({ index: at.index + 1, clicks: 0 })
    else setPhase("done")
  }
  return (
    <AnimationFrame title="Prueba 1: apuntar">
      <div ref={ref} role="application" aria-label="Zona de la prueba: pulsa la barra naranja" onPointerDown={press} className={cn("relative h-32 touch-manipulation overflow-hidden rounded-lg border bg-muted/40 select-none", phase === "running" && "cursor-crosshair")}>
        {[true, false].map((side) => (
          <div key={String(side)} style={{ width: shown.w, left: `calc(50% + ${((side ? -1 : 1) * shown.d) / 2 - shown.w / 2}px)` }} className={cn("absolute inset-y-0", phase !== "running" ? "bg-foreground/10" : side === left ? "bg-orange-500" : "bg-foreground/15")} />
        ))}
      </div>
      <Control phase={phase} onStart={start} onCancel={() => { setPhase("idle"); setTrials([]) }}>
        {phase === "running" ? `Pareja ${at.index + 1} de 6 · ${at.clicks === 0 ? "pulsa para salir" : `${at.clicks} de ${CLICKS}`}` : phase === "done" ? `Fallos: ${Math.round(errorRate * 100)} %` : "Unos 20 segundos"}
      </Control>
      <TimeChart points={points} line={line} perBit={FITTS_MS} bits={6} xName="dificultad (bits)" label="Tiempo que tardas en llegar según la dificultad" />
      <Stats items={[{ label: "Cada bit te cuesta", value: line ? ms(line.slope) : "—", className: "text-orange-700 dark:text-orange-400" }, { label: "En los apuntes", value: "100 (70 a 120)" }]} />
      <StepNotes
        index={phase === "idle" ? 0 : phase === "running" ? 1 : !line ? 2 : line.slope > 0 ? 3 : 4}
        steps={[
          { title: "Pulsa la barra naranja, tan rápido como puedas sin fallar", note: "Irá saltando de un lado al otro. Cada cuatro toques cambian el tamaño y la distancia." },
          { title: "De un lado al otro", note: "Cada punto que aparece es tu media con una pareja de barras." },
          { title: "No hay aciertos bastantes", note: "Hacen falta por lo menos dos parejas con algún acierto. Repite con más calma." },
          { title: "Esta es tu recta", note: "No sale de cero como la azul, porque incluye ver la barra y reaccionar. Compara la inclinación: eso es lo que te cuesta cada bit." },
          { title: "Te ha salido al revés", note: "Con tan pocos toques, uno despistado lo cambia todo. Repite y verás la cuesta." },
        ]}
      />
    </AnimationFrame>
  )
}

const LETTERS = [..."ABCDEFGH"]
const [RADIUS, PER_SIZE] = [105, 5]
const PLAN = RING_SIZES.length * PER_SIZE
// Ley de Hick: sale una letra en el centro y se pulsa su botón. Todos están igual de lejos, así que solo cambia cuántos hay.
export function ChoiceTest() {
  const [phase, setPhase] = useState<Phase>("idle")
  const [order, setOrder] = useState(RING_SIZES)
  const [choices, setChoices] = useState<Choice[]>([])
  const [misses, setMisses] = useState(0)
  const [target, setTarget] = useState<number | null>(null)
  const [waiting, setWaiting] = useState(false)
  const timer = useRef(0)
  const shownAt = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const n = phase === "running" ? order[Math.floor(choices.length / PER_SIZE)] : 8
  const points = choicePoints(choices)
  const line = phase === "done" ? fitLine(points) : null

  const reset = (next: Phase) => {
    clearTimeout(timer.current)
    setWaiting(false)
    setTarget(null)
    setChoices([])
    setMisses(0)
    setPhase(next)
  }
  const go = () => {
    setWaiting(true)
    timer.current = window.setTimeout(() => {
      setWaiting(false)
      setTarget(Math.floor(Math.random() * n))
      shownAt.current = performance.now()
    }, 400 + Math.random() * 500)
  }
  const choose = (i: number) => {
    if (target === null) return
    setTarget(null)
    // Un fallo no cuenta como tiempo: esa vez se repite.
    if (i !== target) return setMisses(misses + 1)
    const next = [...choices, { n, ms: performance.now() - shownAt.current }]
    setChoices(next)
    if (next.length === PLAN) setPhase("done")
  }
  const button = "absolute grid -translate-x-1/2 -translate-y-1/2 touch-manipulation place-items-center rounded-full border-2 font-semibold select-none"
  return (
    <AnimationFrame title="Prueba 2: elegir">
      <div className="relative h-[17.5rem] rounded-lg border bg-muted/40">
        {ringPositions(n, RADIUS).map(({ x, y }, i) => (
          <button key={i} type="button" disabled={phase !== "running"} onPointerDown={() => choose(i)} onKeyDown={(event) => event.key === "Enter" && choose(i)} style={{ left: `calc(50% + ${x}px)`, top: `calc(50% + ${y}px)` }} className={cn(button, "size-12 bg-background text-lg", phase === "running" ? "cursor-pointer" : "opacity-50")}>
            {LETTERS[i]}
          </button>
        ))}
        <button type="button" aria-live="assertive" disabled={phase !== "running" || waiting || target !== null} onClick={go} className={cn(button, "top-1/2 left-1/2 size-20 text-sm", target !== null ? "border-orange-500 bg-orange-500 text-4xl text-white" : phase === "running" && !waiting ? "cursor-pointer border-orange-500 bg-background" : "border-dashed bg-background text-muted-foreground")}>
          {target !== null ? LETTERS[target] : waiting ? "…" : phase === "running" ? "Pulsa" : ""}
        </button>
      </div>
      <Control phase={phase} onStart={() => { reset("running"); setOrder(shuffled(RING_SIZES)) }} onCancel={() => reset("idle")}>
        {phase === "running" ? `${n} opciones · ${choices.length + 1} de ${PLAN}` : phase === "done" ? `Fallos: ${misses}` : "Unos 30 segundos"}
      </Control>
      <TimeChart points={points} line={line} perBit={HICK_MS} bits={4} xName="información (bits)" label="Tiempo que tardas en elegir según las opciones" />
      <Stats items={[{ label: "Cada bit te cuesta", value: line ? ms(line.slope) : "—", className: "text-orange-700 dark:text-orange-400" }, { label: "En los apuntes", value: "150 (0 a 157)" }]} />
      <StepNotes
        index={phase === "idle" ? 0 : phase === "running" ? 1 : line && line.slope > 0 ? 2 : 3}
        steps={[
          { title: "Pulsa el centro y espera la letra", note: "Cuando salga, pulsa su botón. Unas veces habrá dos, otras cuatro y otras ocho." },
          { title: "Todos están igual de lejos", note: "Y miden lo mismo. Si tardas más con unos que con otros, no es por la mano: es por decidir." },
          { title: "Más opciones, más tiempo", note: "Pero de dos a ocho hay cuatro veces más, y no has tardado cuatro veces más." },
          { title: "Casi no has notado la diferencia", note: "También pasa: cuanto más clara es la elección, menos cuesta. Por eso en los apuntes la constante empieza en 0." },
        ]}
      />
    </AnimationFrame>
  )
}

const SHOW = 900
const MODES: { id: SpanMode; text: string }[] = [{ id: "letras", text: "Letras sueltas" }, { id: "siglas", text: "Siglas" }]
type Stage = "idle" | "showing" | "typing" | "right" | "wrong"
// Memoria a corto plazo: se ven de uno en uno, se escriben, y cada vez hay uno más.
export function MemoryTest() {
  const [mode, setMode] = useState<SpanMode>("letras")
  const [stage, setStage] = useState<Stage>("idle")
  const [span, setSpan] = useState<SpanState>(spanStart("letras"))
  const [items, setItems] = useState<string[]>([])
  const [seen, setSeen] = useState(0)
  const [typed, setTyped] = useState("")
  const [best, setBest] = useState<Record<SpanMode, number | null>>({ letras: null, siglas: null })
  useEffect(() => {
    if (stage !== "showing") return
    const id = setTimeout(() => (seen + 1 < items.length ? setSeen(seen + 1) : setStage("typing")), SHOW)
    return () => clearTimeout(id)
  }, [stage, seen, items])

  const show = (state: SpanState) => {
    setSpan(state)
    setItems(spanItems(mode, state.length, Math.random))
    setSeen(0)
    setTyped("")
    setStage("showing")
  }
  const answer = (event: FormEvent) => {
    event.preventDefault()
    const ok = sameAnswer(typed, items)
    const next = spanNext(mode, span, ok)
    setSpan(next)
    setStage(ok ? "right" : "wrong")
    if (next.over) setBest({ ...best, [mode]: next.best })
  }
  const answered = stage === "right" || stage === "wrong"
  const over = answered && span.over
  const waiting = stage === "idle" || answered
  const both = best.letras !== null && best.siglas !== null
  return (
    <AnimationFrame title="Prueba 3: recordar">
      <Choices label="Qué recordar" options={MODES} value={mode} onChange={(value) => { setMode(value); setSpan(spanStart(value)); setStage("idle") }} />
      <div className="grid h-36 grid-cols-[minmax(0,1fr)] place-items-center rounded-lg border bg-muted/40 px-3 text-center">
        {stage === "showing" ? (
          <span key={seen} aria-live="assertive" className="font-mono text-5xl font-semibold">{items[seen]}</span>
        ) : stage === "typing" ? (
          <form onSubmit={answer} className="flex w-full max-w-sm gap-2">
            <input autoFocus value={typed} onChange={(event) => setTyped(event.target.value)} aria-label="Lo que has visto, en orden" placeholder="Escríbelo en orden" autoComplete="off" autoCorrect="off" autoCapitalize="characters" spellCheck={false} className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 font-mono text-base uppercase placeholder:font-sans placeholder:text-sm placeholder:normal-case" />
            <Button type="submit" className="h-10 cursor-pointer">Listo</Button>
          </form>
        ) : answered ? (
          <div className="space-y-1.5 text-sm">
            <p className={cn("font-semibold", stage === "right" ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400")}>{stage === "right" ? "✓ Eso es" : "✗ No era eso"}</p>
            <p className="font-mono text-xs font-semibold sm:text-base">{items.join(mode === "letras" ? "" : " ")}</p>
            {stage === "wrong" && <p className="font-mono text-xs break-all text-muted-foreground">{typed.toUpperCase().slice(0, 40) || "(nada)"}</p>}
          </div>
        ) : (
          <span className="text-sm text-muted-foreground">Saldrán de una en una, a casi una por segundo.</span>
        )}
      </div>
      <div className="flex h-9 items-center gap-3 text-sm">
        <Button type="button" size="sm" disabled={!waiting} className="cursor-pointer" onClick={() => show(over || stage === "idle" ? spanStart(mode) : span)}>
          {stage === "idle" || !waiting ? "Empezar" : over ? "Repetir" : stage === "right" ? "Una más" : "Otra vez"}
        </Button>
        <span className="truncate text-muted-foreground">{over ? "Terminado" : `Ahora, ${span.length}${span.misses ? " · último intento" : ""}`}</span>
      </div>
      <div className="space-y-2 text-xs">
        {MODES.map(({ id, text }) => {
          const value = best[id]
          return (
            <div key={id} className="grid grid-cols-[5.5rem_1fr] items-center gap-2">
              <span>{text}</span>
              <div className="relative h-7 overflow-hidden rounded border bg-background">
                <div style={{ left: `${(5 / 12) * 100}%`, width: `${(4 / 12) * 100}%` }} className="absolute inset-y-0 bg-blue-500/20" />
                <div style={{ width: `${((value ?? 0) / 12) * 100}%` }} className="absolute inset-y-1 left-0 rounded-r bg-orange-500 transition-[width] duration-500 motion-reduce:transition-none" />
                {value !== null && <span className="absolute inset-y-0 right-1.5 leading-7 font-semibold">{value} · {value * SPAN[id].letters} letras</span>}
              </div>
            </div>
          )
        })}
        <p className="text-muted-foreground">En azul, de 5 a 9: los 7 ± 2 de los apuntes.</p>
      </div>
      <StepNotes
        index={both ? (best.siglas! * 3 > best.letras! ? 3 : 4) : best.letras !== null ? 1 : best.siglas !== null ? 2 : 0}
        steps={[
          { title: "¿Hasta cuántas llegas?", note: "Cada vez que aciertas sale una más. Con dos fallos en la misma, se acaba." },
          { title: "Ese es tu tope con letras", note: "Ahora prueba con las siglas, y fíjate en cuántas letras recuerdas al final." },
          { title: "Ese es tu tope con siglas", note: "Ahora prueba con letras sueltas y compara cuántas letras recuerdas." },
          { title: "Más letras con la misma cabeza", note: "Una sigla conocida ocupa lo mismo que una letra. Lo que se cuenta son trozos, no letras." },
          { title: "Aquí no te han ayudado las siglas", note: "Si no las conoces, son letras sueltas. Un trozo solo es un trozo para quien ya lo sabe." },
        ]}
      />
    </AnimationFrame>
  )
}
