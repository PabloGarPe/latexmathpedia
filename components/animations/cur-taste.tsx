"use client"

import { useState } from "react"
import { filled, FILMS, isGap, learn, misses, PEOPLE, placeFor, REAL, score } from "@/lib/animations/taste"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { format, Plot, Slider } from "./plot"
import { Stats } from "./tec-diode"

const ROUNDS = 8
const tint = (mark: number) => `color-mix(in oklab, #2563eb ${Math.round(((mark - 1) / 4) * 60)}%, transparent)`
// La tabla de notas y los huecos que se van rellenando.
export function FillGaps() {
  const [rounds, setRounds] = useState(0)
  const table = filled(learn(rounds))
  const { gaps } = misses(table)
  return (
    <AnimationFrame title="Una tabla con huecos">
      <div className="space-y-1">
        <div className="grid gap-1" style={{ gridTemplateColumns: `3.2rem repeat(${FILMS.length}, minmax(0, 1fr))` }}>
          <span />
          {FILMS.map(({ name }, i) => <span key={name} title={name} className="text-center text-xs text-muted-foreground">{i + 1}</span>)}
          {PEOPLE.flatMap(({ name }, p) => [
            <span key={name} className="self-center text-sm">{name}</span>,
            ...FILMS.map((film, f) => {
              const gap = isGap(p, f)
              return (
                <span key={`${name}${film.name}`} className={cn("grid h-9 place-items-center rounded-md text-sm tabular-nums", gap ? "border-2 border-dashed border-orange-500 font-bold" : "border border-transparent")} style={{ background: gap && !rounds ? undefined : tint(gap ? table[p][f] : REAL[p][f]) }}>
                  {gap ? (rounds ? format(table[p][f], 1) : "?") : REAL[p][f]}
                </span>
              )
            }),
          ])}
        </div>
        <div className="text-xs text-muted-foreground">{FILMS.map(({ name }, i) => `${i + 1}. ${name}`).join(" · ")}</div>
      </div>
      <Slider label={<>Vueltas: <strong>{rounds}</strong></>} value={rounds} range={[0, ROUNDS]} step={1} onChange={setRounds} />
      <Stats items={[{ label: "Fallo medio en los huecos", value: rounds ? `${format(gaps)} puntos` : "—", className: gaps < 0.4 ? "text-emerald-700 dark:text-emerald-400" : "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={rounds === 0 ? 0 : rounds < 4 ? 1 : 2}
        steps={[
          { title: "Ocho personas y siete películas, del 1 al 5", note: "Nadie las ha visto todas. ¿Qué nota pondría Ana a la primera, si no la ha visto?" },
          { title: "Dos números por persona y dos por película", note: "Se empieza con unos al azar. En cada vuelta se ajustan primero los de las personas y luego los de las películas, para que las notas que sí se saben salgan bien." },
          { title: "✓ Y los huecos salen solos", note: "Se guardaron las notas de verdad para comprobarlo, sin enseñárselas. Se queda a un cuarto de punto. Claro que aquí los gustos se han inventado para que tengan dos ejes; los de verdad son bastante más revueltos." },
        ]}
      />
    </AnimationFrame>
  )
}

const FIRST_MARKS: Record<number, number> = { 1: 5, 3: 2 }
const SHORT = 0.12
// Quien lee puntúa y se mueve por el plano de los gustos.
export function YourTaste() {
  const [marks, setMarks] = useState(FIRST_MARKS)
  const given = Object.entries(marks).map(([f, mark]) => ({ at: FILMS[+f], mark }))
  const raw = placeFor(given)
  const size = Math.hypot(raw.x, raw.y)
  const me = size > 1.15 ? { x: (raw.x * 1.15) / size, y: (raw.y * 1.15) / size } : raw
  const lost = size < SHORT
  const others = FILMS.map((film, f) => ({ f, name: film.name, mark: score(me, film) })).filter(({ f }) => !(f in marks)).sort((a, b) => b.mark - a.mark)
  const best = lost ? undefined : others[0]
  const press = (film: number, mark: number) => {
    const next = { ...marks }
    if (next[film] === mark) delete next[film]
    else next[film] = mark
    setMarks(next)
  }
  return (
    <AnimationFrame title="¿Y a ti, qué te va a gustar?">
      <div className="@container"><div className="grid gap-4 @2xl:grid-cols-2">
        <div className="grid content-start gap-1.5">
          {FILMS.map(({ name }, f) => (
            <div key={name} className="grid grid-cols-[1fr_auto] items-center gap-2 text-sm">
              <span className={cn("truncate", best?.f === f && "font-semibold text-emerald-700 dark:text-emerald-400")}>{f + 1}. {name}</span>
              <span className="flex gap-0.5">{[1, 2, 3, 4, 5].map((mark) => <button key={mark} type="button" aria-label={`${name}: un ${mark}`} aria-pressed={marks[f] === mark} onClick={() => press(f, mark)} className={cn("h-7 w-6 cursor-pointer rounded border text-xs outline-none hover:border-foreground/50 focus-visible:ring-2 focus-visible:ring-ring", marks[f] === mark && "border-orange-500 bg-orange-500 font-bold text-white dark:text-black")}>{mark}</button>)}</span>
            </div>
          ))}
        </div>
        <Plot x={[-1.35, 1.35]} y={[-1.35, 1.35]} ratio={1} min={240} max={300} axes={false} label={best ? `Estás más cerca de ${best.name}` : "Estás en el centro"}>
          {(scale) => (
            <>
              <line x1={scale.px(-1.35)} x2={scale.px(1.35)} y1={scale.py(0)} y2={scale.py(0)} className="stroke-foreground/20" />
              <line x1={scale.px(0)} x2={scale.px(0)} y1={scale.py(-1.35)} y2={scale.py(1.35)} className="stroke-foreground/20" />
              {!lost && <line x1={scale.px(0)} y1={scale.py(0)} x2={scale.px(me.x)} y2={scale.py(me.y)} strokeWidth={2.5} className="stroke-orange-500" />}
              {FILMS.map((film, f) => (
                <g key={film.name}>
                  <circle cx={scale.px(film.x)} cy={scale.py(film.y)} r={12} strokeWidth={2} className={best?.f === f ? "fill-emerald-500/40 stroke-emerald-600 dark:stroke-emerald-400" : "fill-blue-500/20 stroke-blue-600 dark:stroke-blue-400"} />
                  <text x={scale.px(film.x)} y={scale.py(film.y) + 5} textAnchor="middle" fontSize={13} className="fill-foreground font-semibold">{f + 1}</text>
                </g>
              ))}
              <circle cx={scale.px(me.x)} cy={scale.py(me.y)} r={7} className="fill-orange-500" />
            </>
          )}
        </Plot>
      </div></div>
      <Stats items={[{ label: "Te recomendaría", value: best ? best.name : "ni idea", className: "text-emerald-700 dark:text-emerald-400" }, { label: "Cree que le pondrás", value: best ? format(best.mark, 1) : "—" }]} />
      <StepNotes
        index={lost ? 1 : 0}
        steps={[
          { title: "Cada nota tuya te mueve por el plano", note: "Eres el punto naranja. Las películas que están en tu misma dirección son las que te recomendaría. Pulsa otra vez una nota para quitarla." },
          { title: "Sin notas, está a ciegas", note: "En el centro del plano todo da igual. Por eso, al abrir una cuenta nueva, te piden que elijas unas cuantas que te gusten." },
        ]}
      />
    </AnimationFrame>
  )
}
