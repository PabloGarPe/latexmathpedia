"use client"

import { useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { chamber, CHAMBER, dhondt, duel, firsts, LOOP, NATION, PARTIES, PLACES, points, runoff, SPLITS, tally, top, TRIP } from "@/lib/animations/society"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Slider } from "./plot"
import { Stats } from "./tec-diode"

const TINTS = ["bg-blue-500/60", "bg-orange-500/60", "bg-emerald-500/60", "bg-fuchsia-500/50"]
const WAYS = [{ id: "una", text: "Una vuelta" }, { id: "dos", text: "Dos vueltas" }, { id: "puntos", text: "Por puntos" }]
// Las mismas papeletas contadas de tres maneras.
export function ThreeCounts() {
  const [people, setPeople] = useState(TRIP.map((one) => one.people))
  const [way, setWay] = useState("una")
  const ballots = TRIP.map(({ order }, i) => ({ order, people: people[i] }))
  const second = runoff(ballots)
  const score = way === "una" ? firsts(ballots) : way === "puntos" ? points(ballots) : (second?.votes ?? firsts(ballots))
  const wins = { una: top(firsts(ballots)), dos: second?.winner ?? null, puntos: top(points(ballots)) } as Record<string, number | null>
  const most = Math.max(...score, 1)
  const name = (i: number | null) => (i === null ? "empate" : PLACES[i])
  const different = new Set(Object.values(wins)).size
  return (
    <AnimationFrame title="¿Adónde vamos de viaje?">
      <div className="grid grid-cols-3 gap-2 text-center text-sm">
        {ballots.map(({ order }, i) => (
          <div key={i} className="space-y-1 rounded-lg border p-2">
            <div className="font-semibold tabular-nums">{people[i]} {people[i] === 1 ? "voto" : "votos"}</div>
            {order.map((place, k) => <div key={place} className={cn("rounded px-1 py-0.5", TINTS[place], k && "opacity-60")}>{PLACES[place]}</div>)}
          </div>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {people.map((count, i) => <Slider key={i} label={<>{["Primer", "Segundo", "Tercer"][i]} grupo: <strong>{count}</strong></>} value={count} range={[0, 12]} step={1} onChange={(next) => setPeople(people.map((one, k) => (k === i ? next : one)))} />)}
      </div>
      <Choices label="Cómo se cuenta" options={WAYS} value={way} onChange={setWay} />
      <div className="grid gap-1.5 text-sm tabular-nums">
        {PLACES.map((place, i) => {
          const gone = way === "dos" && second && !second.finalists.includes(i)
          return (
            <div key={place} className={cn("grid grid-cols-[5rem_1fr_5.5rem] items-center gap-2", gone && "opacity-50")}>
              <span className={cn(wins[way] === i && "font-bold")}>{place}</span>
              <span className="h-5 rounded bg-muted"><span className={cn("block h-full rounded transition-[width] motion-reduce:transition-none", TINTS[i])} style={{ width: `${(100 * score[i]) / most}%` }} /></span>
              <span className="text-right">{gone ? "eliminada" : `${score[i]} ${way === "puntos" ? "puntos" : "votos"}`}</span>
            </div>
          )
        })}
      </div>
      <Stats items={WAYS.map(({ id, text }) => ({ label: text, value: name(wins[id]), className: id === way ? "text-orange-700 dark:text-orange-400" : undefined }))} />
      <StepNotes
        index={different === 3 ? ["una", "dos", "puntos"].indexOf(way) : 3}
        steps={[
          { title: "Una vuelta: solo cuenta la primera opción", note: "En cada papeleta, la preferida va arriba. Gana la que más gente pone primera, aunque el resto la ponga la última." },
          { title: "Dos vueltas: cae la última y se vuelve a votar", note: "Quien había puesto primera la eliminada pasa a su segunda opción." },
          { title: "Por puntos: dos a la primera, uno a la segunda", note: "Gana la que cae bien a todos, aunque sea la favorita de pocos." },
          { title: "Con estas papeletas no hay tres ganadores", note: "Mueve los grupos. Muchas veces las tres maneras coinciden, y otras no. Con 8, 7 y 5 salen tres distintos." },
        ]}
      />
    </AnimationFrame>
  )
}

const DUELS = [[0, 1], [1, 2], [2, 0]]
// Tres opciones que se ganan en círculo: decide el orden de las votaciones.
export function VoteCycle() {
  const [first, setFirst] = useState(0)
  const [step, setStep] = useState(0)
  const [a, b] = DUELS[first]
  const last = 3 - a - b
  const winner = top(duel(LOOP, a, b), [a, b])!
  const final = top(duel(LOOP, winner, last), [winner, last])!
  const rounds = [{ pair: [a, b], win: winner }, { pair: [winner, last], win: final }]
  const votes = (pair: number[]) => { const list = duel(LOOP, pair[0], pair[1]); return `${list[pair[0]]} a ${list[pair[1]]}` }
  return (
    <AnimationFrame title="El que pone el orden, decide">
      <div className="grid grid-cols-3 gap-2 text-center text-sm">
        {LOOP.map(({ order, people }, i) => (
          <div key={i} className="space-y-1 rounded-lg border p-2">
            <div className="font-semibold">{people} votos</div>
            {order.map((place, k) => <div key={place} className={cn("rounded px-1 py-0.5", TINTS[place], k && "opacity-60")}>{PLACES[place]}</div>)}
          </div>
        ))}
      </div>
      <Choices label="Qué dos se votan primero" options={DUELS.map(([x, y], i) => ({ value: i, text: `Primero ${PLACES[x]} o ${PLACES[y]}` }))} value={first} onChange={(next) => { setFirst(next); setStep(0) }} />
      <div className="grid gap-2 sm:grid-cols-2">
        {rounds.map(({ pair, win }, k) => (
          <div key={k} className={cn("rounded-lg border p-3 text-sm", step > k ? "border-foreground/40" : "border-dashed")}>
            <div className="text-xs text-muted-foreground">Votación {k + 1}</div>
            <div className="flex h-9 items-center gap-2">{(k === 0 || step > 0 ? pair : []).map((one) => <span key={one} className={cn("rounded px-2 py-1", TINTS[one], step > k && one !== win && "line-through opacity-40")}>{PLACES[one]}</span>)}{k === 1 && step === 0 && <span className="text-muted-foreground">quien gane, contra {PLACES[last]}</span>}</div>
            <div className="h-5 tabular-nums">{step > k && <><strong>{PLACES[win]}</strong>, {votes([win, pair.find((one) => one !== win)!])}</>}</div>
          </div>
        ))}
      </div>
      <Stepper count={3} index={step} onChange={setStep} label="Votación" />
      <StepNotes
        index={step === 2 ? 1 : 0}
        steps={[
          { title: "De dos en dos, y quien gana sigue", note: "Parece lo más justo del mundo. Avanza y luego cambia qué dos empiezan." },
          { title: `Sale ${PLACES[final]}, la que esperaba fuera`, note: "Pasa siempre, empiecen las que empiecen. Playa gana a Montaña, Montaña a Ciudad y Ciudad a Playa: como piedra, papel y tijera." },
        ]}
      />
    </AnimationFrame>
  )
}

const SEATS = 8
const ROW = 5
// D'Hondt escaño a escaño sobre la tabla de cocientes.
export function SeatBySeat() {
  const [votes, setVotes] = useState([168, 104, 72, 32])
  const [step, setStep] = useState(0)
  const given = dhondt(votes, SEATS)
  const now = tally(given.slice(0, step))
  const turn = (party: number, column: number) => { let seen = -1; return given.findIndex((one) => one === party && ++seen === column) }
  const next = given[step]
  return (
    <AnimationFrame title="Escaño a escaño">
      <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
        {PARTIES.map((party, i) => <Slider key={party} label={<>{party}: <strong>{votes[i]} 000</strong> votos</>} value={votes[i]} range={[4, 200]} step={4} onChange={(value) => { setVotes(votes.map((one, k) => (k === i ? value : one))); setStep(0) }} />)}
      </div>
      <div className="grid gap-1 text-center text-sm tabular-nums" style={{ gridTemplateColumns: `4rem repeat(${ROW}, minmax(0, 1fr))` }}>
        {["", ...Array.from({ length: ROW }, (_, i) => `÷${i + 1}`)].map((head, i) => <span key={i} className="text-xs text-muted-foreground">{head}</span>)}
        {PARTIES.map((party, i) => [
          <span key={party} className="self-center text-left font-medium">{party}</span>,
          ...Array.from({ length: ROW }, (_, k) => {
            const order = turn(i, k)
            const taken = order >= 0 && order < step
            return <span key={`${party}${k}`} className={cn("relative rounded border py-1.5", taken ? cn(TINTS[i], "border-transparent font-semibold") : k === now[i] ? "border-foreground/50" : "border-border text-muted-foreground")}>{(votes[i] / (k + 1)).toFixed(0)}{taken && <span className="absolute top-0 right-0.5 text-[10px] leading-3.5 font-normal">{order + 1}</span>}</span>
          }),
        ])}
      </div>
      <Stepper count={SEATS + 1} index={step} onChange={setStep} label="Escaño" />
      <Stats items={PARTIES.map((party, i) => ({ label: party, value: now[i] }))} />
      <StepNotes
        index={step === SEATS ? 1 : 0}
        steps={[
          { title: step < SEATS ? `El siguiente es para ${PARTIES[next]}` : "Repartidos", note: "Cada partido enseña sus votos (en miles) divididos entre los escaños que tendría con uno más, en el recuadro oscuro. Se lo lleva el número más alto." },
          { title: "✓ Los ocho, repartidos", note: "Cada escaño fue para quien más votos ponía por él. Mueve los votos y mira lo poco que hace falta a veces para que cambie el último." },
        ]}
      />
    </AnimationFrame>
  )
}

// Los mismos votos con zonas grandes o pequeñas.
export function BigOrSmall() {
  const [parts, setParts] = useState(1)
  const [gathered, setGathered] = useState(0)
  const seats = chamber(parts, gathered === 1)
  return (
    <AnimationFrame title="Los mismos votos, otro mapa">
      <Choices label="Cuántas zonas" options={SPLITS.map((n) => ({ value: n, text: n === 1 ? `Una zona de ${CHAMBER}` : `${n} zonas de ${CHAMBER / n}` }))} value={parts} onChange={setParts} />
      <Choices label="Dónde viven" options={[{ value: 0, text: "Peces por todas partes" }, { value: 1, text: "Peces, todos juntos" }]} value={gathered} onChange={setGathered} />
      <div className="grid gap-2 text-sm tabular-nums">
        {PARTIES.map((party, i) => (
          <div key={party} className="grid grid-cols-[4rem_1fr_5.5rem] items-center gap-2">
            <span className="font-medium">{party}</span>
            <span className="grid gap-1">
              <span className="h-2.5 rounded-sm bg-foreground/30" style={{ width: `${NATION[i] * 1.8}%` }} />
              <span className={cn("h-3.5 rounded-sm transition-[width] motion-reduce:transition-none", TINTS[i])} style={{ width: `${((100 * seats[i]) / CHAMBER) * 1.8}%` }} />
            </span>
            <span className="text-right"><strong>{seats[i]}</strong> escaños</span>
          </div>
        ))}
      </div>
      <Stats items={[{ label: "Peces, en votos", value: `${NATION[3]} %` }, { label: "Peces, en escaños", value: `${Math.round((100 * seats[3]) / CHAMBER)} %`, className: "text-orange-700 dark:text-orange-400" }, { label: "Gatos, en escaños", value: `${Math.round((100 * seats[0]) / CHAMBER)} %` }]} />
      <StepNotes
        index={parts === 1 ? 0 : parts < 10 ? 1 : gathered ? 3 : 2}
        steps={[
          { title: "Con una sola zona, sale casi clavado", note: "La barra gris son los votos y la de color, los escaños. Se reparten cuarenta y nadie sale muy perjudicado." },
          { title: "Con menos escaños por zona, más redondeo", note: "Son los mismos votos. Pero en cada zona se redondea por separado, y los redondeos se van sumando." },
          { title: "Con cuatro por zona, el pequeño se queda sin nada", note: "Un 14 % en cada zona no llega nunca a tiempo para uno de los cuatro. Sus votos no eligen a nadie." },
          { title: "Pero si viven todos juntos, sale ganando", note: "En sus dos zonas arrasa. Lo que cuenta es cuántos votos tiene y, sobre todo, dónde los tiene." },
        ]}
      />
    </AnimationFrame>
  )
}
