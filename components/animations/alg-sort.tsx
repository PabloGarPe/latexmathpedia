"use client"

import { useMemo, useState } from "react"
import { NOTES_LIST, quickCuts, RACE_SIZE, raceList, sortFrames, type PivotId, type RaceList, type SortFrame, type SortId } from "@/lib/animations/algorithms"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, ease, Plot, Readout, TimeControl, useClock } from "./plot"

const NAMES: Record<SortId, string> = { insercion: "Inserción", burbuja: "Burbuja", mezcla: "Mezcla", rapida: "Rápida" }
const SORTS = Object.keys(NAMES) as SortId[]
const IDEAS: Record<SortId, { title: string; note: string }> = {
  insercion: { title: "Como colocar las cartas en la mano", note: "Lo de la izquierda ya está en orden. Se aparta el siguiente y se corren los mayores hasta que entra." },
  burbuja: { title: "Solo habla con el vecino", note: "De derecha a izquierda, los vecinos al revés se cambian. En cada vuelta, el menor llega a la izquierda." },
  mezcla: { title: "Juntar dos filas que ya están en orden", note: "Basta con mirar el primero de cada una y bajar el menor. Al principio, las filas son de uno." },
  rapida: { title: "Uno hace de frontera", note: "Se elige un pivote: los menores a su izquierda y el resto a su derecha. Él ya no se mueve más." },
}
// Los cuatro algoritmos sobre la lista de los apuntes, comparación a comparación.
export function SortBars() {
  const [kind, setKind] = useState<SortId>("insercion")
  const frames = useMemo(() => sortFrames(kind, NOTES_LIST), [kind])
  const last = frames.length - 1
  const clock = useClock(1, last * 0.65)
  const time = clock.t * last
  const k = Math.min(Math.floor(time + 1e-9), last)
  const [from, to] = [frames[k], frames[Math.min(k + 1, last)]]
  const part = ease(Math.min(Math.max((time - k - 0.35) / 0.65, 0), 1))
  return (
    <AnimationFrame title="La misma lista, cuatro ideas">
      <Choices<SortId> label="Algoritmo" options={SORTS.map((value) => ({ value, text: NAMES[value] }))} value={kind} onChange={(value) => { setKind(value); clock.set(0) }} />
      <Plot x={[0, NOTES_LIST.length]} y={[0, 1]} axes={false} ratio={0.5} min={250} max={300} label={`${from.text}. La lista va así: ${from.order.map((id) => NOTES_LIST[id]).join(", ")}`}>
        {({ px, height }) => {
          const floors = [height / 2 - 6, height - 8]
          const tall = (height / 2 - 20) / 9
          const wide = Math.min(px(1) - 8, 64)
          return (
            <>
              <line x1={0} x2={px(NOTES_LIST.length)} y1={floors[0] + 1} y2={floors[0] + 1} className="stroke-foreground/25" />
              {NOTES_LIST.map((value, id) => {
                const [a, b] = [from.spots[id], to.spots[id]]
                const x = px(a.slot + (b.slot - a.slot) * part + 0.5)
                const y = floors[a.row] + (floors[b.row] - floors[a.row]) * part
                const tone = k === last ? "fill-emerald-500/60" : from.key === id ? "fill-orange-500" : from.pair.includes(id) ? "fill-orange-500/60" : "fill-blue-500/40"
                return (
                  <g key={id}>
                    <rect x={x - wide / 2} y={y - value * tall} width={wide} height={value * tall} rx={3} className={tone} />
                    {from.pair.includes(id) && <rect x={x - wide / 2} y={y - value * tall} width={wide} height={value * tall} rx={3} strokeWidth={2} className="fill-transparent stroke-orange-600 dark:stroke-orange-400" />}
                    <text x={x} y={y - value * tall + (value > 1 ? 15 : -4)} textAnchor="middle" fontSize={14} className="fill-foreground font-semibold">{value}</text>
                  </g>
                )
              })}
            </>
          )
        }}
      </Plot>
      <TimeControl clock={clock} play="Ordenar" label={() => `Paso ${k} de ${last}`} />
      <Readout items={[{ label: "Ahora:", value: from.text, tone: "moving" }]} />
      <Readout items={[{ label: "Comparaciones:", value: from.comparisons, tone: "exact" }]} />
      <StepNotes index={SORTS.indexOf(kind)} steps={SORTS.map((id) => IDEAS[id])} />
    </AnimationFrame>
  )
}

const LISTS: Record<RaceList, { text: string; title: string; note: string }> = {
  azar: { text: "Desordenada", title: "La mezcla y la rápida ganan de largo", note: "Todos hacen una comparación por turno. Los que solo hablan con el vecino mueven cada número paso a paso." },
  ordenada: { text: "Ya ordenada", title: "La inserción acaba la primera", note: "Mira una vez a cada uno, ve que está bien y sigue. La burbuja de los apuntes no se entera y lo repasa todo." },
  reves: { text: "Al revés", title: "El peor caso de la inserción", note: "Cada número tiene que pasar por delante de todos los anteriores: compara lo mismo que la burbuja." },
}
// Los cuatro a la vez con 32 números, una comparación por turno.
export function SortRace() {
  const [kind, setKind] = useState<RaceList>("azar")
  const runs = useMemo(() => {
    const list = raceList(kind)
    return SORTS.map((id) => {
      const frames = sortFrames(id, list)
      const at: SortFrame[] = []
      for (const frame of frames) at[frame.comparisons] = frame
      return { id, at, total: frames[frames.length - 1].comparisons, list }
    })
  }, [kind])
  const most = Math.max(...runs.map((run) => run.total))
  const clock = useClock(1, 14)
  const turn = Math.round(clock.t * most)
  return (
    <AnimationFrame title="Carrera con 32 números">
      <Choices<RaceList> label="Lista de partida" options={(Object.keys(LISTS) as RaceList[]).map((value) => ({ value, text: LISTS[value].text }))} value={kind} onChange={(value) => { setKind(value); clock.set(0) }} />
      <Plot x={[0, 1]} y={[0, 1]} axes={false} ratio={0.55} min={270} max={360} label={runs.map((run) => `${NAMES[run.id]}, ${Math.min(turn, run.total)} comparaciones${turn >= run.total ? ", terminada" : ""}`).join("; ")}>
        {({ width, height }) => {
          const [w, h] = [width / 2 - 14, height / 2 - 34]
          return runs.map(({ id, at, total, list }, i) => {
            const [x, y] = [9 + (i % 2) * (width / 2), 24 + Math.floor(i / 2) * (height / 2)]
            const over = turn >= total
            const { order, pair } = at[Math.min(turn, total)]
            return (
              <g key={id}>
                <text x={x} y={y - 8} fontSize={13} className="fill-foreground font-semibold">{NAMES[id]}</text>
                <text x={x + w} y={y - 8} textAnchor="end" fontSize={13} className={over ? "fill-emerald-700 font-semibold tabular-nums dark:fill-emerald-400" : "fill-muted-foreground tabular-nums"}>{over ? "✓ " : ""}{Math.min(turn, total)}</text>
                {order.map((item, slot) => {
                  const tall = (list[item] / RACE_SIZE) * h
                  return <rect key={slot} x={x + (slot * w) / RACE_SIZE} y={y + h - tall} width={w / RACE_SIZE - 0.8} height={tall} className={over ? "fill-emerald-500/70" : pair.includes(item) ? "fill-orange-500" : "fill-blue-500/50"} />
                })}
              </g>
            )
          })
        }}
      </Plot>
      <TimeControl clock={clock} play="Correr" label={() => `Turno ${turn} de ${most}`} />
      <StepNotes index={(Object.keys(LISTS) as RaceList[]).indexOf(kind)} steps={Object.values(LISTS)} />
    </AnimationFrame>
  )
}

const PIVOTS: { value: PivotId; text: string }[] = [{ value: "primero", text: "El primero" }, { value: "central", text: "El central" }, { value: "azar", text: "Al azar" }]
// La rápida por niveles: un pivote malo quita un solo elemento cada vez.
export function PivotLevels() {
  const [kind, setKind] = useState<RaceList>("ordenada")
  const [pick, setPick] = useState<PivotId>("primero")
  const { cuts, levels, comparisons } = useMemo(() => quickCuts(raceList(kind), pick), [kind, pick])
  const clock = useClock(1, 5, 1)
  const shown = Math.max(Math.ceil(clock.t * levels - 1e-9), 1)
  const bad = levels === RACE_SIZE
  return (
    <AnimationFrame title="¿Quién hace de pivote?">
      <Choices<RaceList> label="Lista de partida" options={(["ordenada", "azar"] as const).map((value) => ({ value, text: LISTS[value].text }))} value={kind} onChange={setKind} />
      <Choices<PivotId> label="Pivote" options={PIVOTS} value={pick} onChange={setPick} />
      <Plot x={[0, RACE_SIZE]} y={[0, 1]} axes={false} ratio={0.5} min={250} max={310} label={`${levels} niveles y ${comparisons} comparaciones`}>
        {({ px, height }) => {
          const step = Math.min((height - 8) / levels, 27)
          const tall = step * (step > 14 ? 0.72 : 0.84)
          return cuts.filter(({ depth }) => depth < shown).map(({ depth, from, to, pivot }) => (
            <g key={`${from}-${to}`}>
              <rect x={px(from) + 0.75} y={5 + depth * step} width={px(to + 1) - px(from) - 1.5} height={tall} rx={2} className="fill-blue-500/30" />
              <rect x={px(pivot) + 0.75} y={5 + depth * step} width={px(1) - 1.5} height={tall} rx={2} className="fill-orange-500" />
            </g>
          ))
        }}
      </Plot>
      <TimeControl clock={clock} play="Repartir" label={() => `${shown} ${shown === 1 ? "nivel" : "niveles"} de ${levels}`} />
      <Readout items={[{ label: "Comparaciones en total:", value: comparisons, tone: bad ? "bad" : "exact" }]} />
      <StepNotes
        index={bad ? 0 : 1}
        steps={[
          { title: "Una escalera: el pivote es siempre el menor", note: "No hay nada a su izquierda, así que cada nivel quita un solo número. Es tan lenta como la burbuja." },
          { title: "Pocos niveles: los trozos se parten de verdad", note: "En naranja, el pivote donde queda. Si cae hacia el centro, los dos lados se acaban enseguida." },
        ]}
      />
    </AnimationFrame>
  )
}
