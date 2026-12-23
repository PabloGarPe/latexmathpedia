"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { BIG, crowd, GROWING, HASHES, inBig, inSmall, longestRun, meanTries, placeAll, RING, SMALL, TABLE, type Stay } from "@/lib/animations/structures"
import type { HashStrategy } from "@/lib/tools/structures/hash"
import { stringHash } from "@/lib/tools/structures/hash-functions"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, ease, format, Plot, Readout, Slider, TimeControl, useClock, type Scale } from "./plot"

type Method = "ascii" | "weights32"
const FRIENDS = ["cosa", "saco", "caso"]
// De una palabra a una casilla, sin buscar.
export function LettersToSlot() {
  const [text, setText] = useState("cosa")
  const [method, setMethod] = useState<Method>("ascii")
  const word = text.toLowerCase()
  const slotOf = (item: string) => stringHash(item, TABLE, method, 0).value
  const slot = word ? slotOf(word) : null
  const letters = [...word]
  const total = letters.reduce((sum, letter) => (method === "ascii" ? sum : sum * 32) + letter.charCodeAt(0), 0)
  const all = [...new Set([...FRIENDS, ...(word ? [word] : [])])]
  const crashes = all.length - new Set(all.map(slotOf)).size
  return (
    <AnimationFrame title="Una cuenta que dice dónde">
      <div className="flex flex-wrap items-center gap-2">
        <Input value={text} maxLength={7} aria-label="Palabra" placeholder="Escribe" className="h-8 w-28" onChange={(event) => setText(event.target.value.replace(/[^a-zA-Z]/g, ""))} />
        {FRIENDS.map((item) => <Button key={item} type="button" size="sm" variant={word === item ? "default" : "outline"} className="cursor-pointer" onClick={() => setText(item)}>{item}</Button>)}
      </div>
      <Choices<Method> label="Cuenta" options={[{ value: "ascii", text: "Sumar letras" }, { value: "weights32", text: "Contar también el lugar" }]} value={method} onChange={setMethod} />
      <div className="flex min-h-12 gap-1.5">
        {letters.map((letter, i) => (
          <span key={i} className="grid w-9 justify-items-center rounded border py-0.5 leading-tight">
            <span className="font-medium">{letter}</span>
            <span className="text-xs text-muted-foreground tabular-nums">{letter.charCodeAt(0)}</span>
          </span>
        ))}
      </div>
      <Readout items={[{ label: "Cuenta:", value: total.toLocaleString("es-ES", { useGrouping: "always" }), tone: "exact" }]} />
      <Readout items={[{ label: `Resto al dividir entre ${TABLE}:`, value: slot ?? "—", tone: "moving" }]} />
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: TABLE }, (_, i) => {
          const here = all.filter((item) => slotOf(item) === i)
          return (
            <div key={i} className={cn("flex h-19 flex-col rounded border text-center text-xs", i === slot && "border-orange-500 bg-orange-500/10")}>
              <span className="border-b text-muted-foreground">{i}</span>
              <span className="flex flex-1 flex-col items-center justify-center overflow-hidden leading-tight">
                {here.map((item) => <span key={item} className={cn("max-w-full truncate", item === word ? "font-bold text-orange-700 dark:text-orange-400" : here.length > 1 && "text-red-700 dark:text-red-400")}>{item}</span>)}
              </span>
            </div>
          )
        })}
      </div>
      <StepNotes
        index={method === "ascii" ? 0 : crashes ? 2 : 1}
        steps={[
          { title: "cosa, saco y caso caen en el mismo sitio", note: "Tienen las mismas letras, y al sumar da igual el orden. Es una colisión." },
          { title: "Cada letra pesa según su lugar", note: "Antes de sumar la siguiente se multiplica por 32. Las tres palabras ya van a casillas distintas." },
          { title: "Mejor, pero tampoco es perfecto", note: "Tu palabra ha caído encima de otra. Con más palabras que casillas, es inevitable." },
        ]}
      />
    </AnimationFrame>
  )
}

const SUBS = "₁₂₃₄₅₆₇₈₉"
const SHORT: Record<HashStrategy, string> = { chaining: "Listas", linear: "Lineal", quadratic: "Cuadrática", double: "Doble" }
const RULES: Record<HashStrategy, { title: string; note: string }> = {
  chaining: { title: "Listas: caben varios en la misma casilla", note: "Se va directo y se deja encima. Lo malo viene después: para encontrar uno hay que mirar su lista." },
  linear: { title: "Lineal: la casilla siguiente, y la siguiente…", note: "x₈ prueba seis casillas. Los que chocan se van pegando al montón, y el montón hace chocar a los demás." },
  quadratic: { title: "Cuadrática: a 1, a 4, a 9…", note: "Los saltos crecen y se sale antes del atasco: x₈ lo consigue a la cuarta." },
  double: { title: "Doble: cada uno con su propio salto", note: "Otra cuenta dice de cuánto en cuánto saltar. x₅ salta de 6 en 6 y x₆ de 11 en 11." },
}
// Los nueve elementos de los apuntes con cuatro maneras de resolver las colisiones.
export function ProbeRace() {
  const [strategy, setStrategy] = useState<HashStrategy>("linear")
  const places = placeAll(strategy, HASHES, TABLE)
  const tries = places.flatMap(({ path }, item) => path.map((slot, i) => ({ item, slot, last: i === path.length - 1 })))
  const clock = useClock(1, 9)
  const time = clock.t * tries.length
  const now = Math.min(Math.floor(time + 1e-9), tries.length)
  const active = tries[now]
  const settled = places.slice(0, active ? active.item : HASHES.length)
  const first = active ? tries.findIndex((item) => item.item === active.item) : 0
  const rowOf = (item: number) => (strategy === "chaining" ? places.slice(0, item).filter(({ slot }) => slot === places[item].slot).length : 0)
  return (
    <AnimationFrame title="Cuando la casilla está ocupada">
      <Choices<HashStrategy> label="Qué hacer" options={(Object.keys(SHORT) as HashStrategy[]).map((value) => ({ value, text: SHORT[value] }))} value={strategy} onChange={(value) => { setStrategy(value); clock.set(0) }} />
      <Plot x={[-0.6, TABLE - 0.4]} y={[-0.75, 4.3]} axes={false} ratio={0.42} min={185} max={270} label={`${settled.length} de 9 elementos colocados con ${now} intentos`}>
        {(scale) => {
          const side = Math.min(scale.px(1) - scale.px(0), 40) - 3
          const floor = scale.height - 25 - side / 2
          const cell = (slot: number, row: number) => [scale.px(slot), floor - row * (side + 2)]
          const tile = (item: number, x: number, y: number, className: string) => (
            <g key={`t${item}`}>
              <rect x={x - side / 2 + 1} y={y - side / 2 + 1} width={side - 2} height={side - 2} rx={4} className={className} />
              <text x={x} y={y + 4} textAnchor="middle" fontSize={Math.min(14, side * 0.6)} className="fill-foreground font-medium">x{SUBS[item]}</text>
            </g>
          )
          const part = active ? time - now : 0
          const [ax, ay] = active ? cell(active.slot, rowOf(active.item)) : [0, 0]
          const fromX = active && now > first ? scale.px(tries[now - 1].slot) : ax
          const lift = active && now > first ? Math.min(20 + Math.abs(ax - fromX) * 0.35, floor - 30) : 0
          const fall = ease(Math.min(part * 1.6, 1))
          return (
            <>
              {Array.from({ length: TABLE }, (_, i) => (
                <g key={i}>
                  <rect x={scale.px(i) - side / 2} y={floor - side / 2} width={side} height={side} rx={5} strokeWidth={1.25} className="fill-transparent stroke-foreground/35" />
                  <text x={scale.px(i)} y={scale.height - 6} textAnchor="middle" fontSize={12} className="fill-muted-foreground">{i}</text>
                </g>
              ))}
              {settled.map(({ slot }, item) => tile(item, ...(cell(slot, rowOf(item)) as [number, number]), "fill-blue-500/30"))}
              {active && tries.slice(first, now).map((_, i) => {
                const [a, b] = [scale.px(tries[first + i].slot), scale.px(tries[first + i + 1]?.slot ?? 0)]
                const high = Math.min(20 + Math.abs(b - a) * 0.35, floor - 30)
                return first + i + 1 < now ? <path key={i} d={`M${a} ${floor - side / 2}Q${(a + b) / 2} ${floor - side / 2 - 2 * high} ${b} ${floor - side / 2}`} fill="none" strokeWidth={1.5} strokeDasharray="3 3" className="stroke-orange-500/60" /> : null
              })}
              {active && tries.slice(first, now + (fall === 1 && !active.last ? 1 : 0)).map(({ slot }, i) => <rect key={i} x={scale.px(slot) - side / 2} y={floor - side / 2} width={side} height={side} rx={5} strokeWidth={2.5} className="fill-transparent stroke-red-500" />)}
              {active && (now > first ? tile(active.item, fromX + (ax - fromX) * fall, ay - lift * 4 * fall * (1 - fall) - (active.last ? 0 : side), "fill-orange-500/70") : tile(active.item, ax, 16 + (ay - (active.last ? 0 : side) - 16) * fall, "fill-orange-500/70"))}
            </>
          )
        }}
      </Plot>
      <TimeControl clock={clock} play="Colocar" label={() => (active ? `x${SUBS[active.item]}: su casilla es la ${HASHES[active.item] % TABLE}` : "Los nueve colocados")} />
      <Readout items={[{ label: "Intentos:", value: `${now}`, tone: "moving" }, { label: "Colocados:", value: `${settled.length} de 9`, tone: "exact" }]} />
      <StepNotes index={(Object.keys(RULES) as HashStrategy[]).indexOf(strategy)} steps={Object.values(RULES)} />
    </AnimationFrame>
  )
}

const FULLEST = 87
// La tabla en círculo: cuanto más llena, más largos son los atascos.
export function CrowdedTable() {
  const [count, setCount] = useState(48)
  const [strategy, setStrategy] = useState<"linear" | "double">("linear")
  const taken = crowd(strategy, count)
  const tries = { linear: meanTries("linear", crowd("linear", count)), double: meanTries("double", crowd("double", count)) }
  const load = count / RING
  const ring = ({ width, height }: Scale) => {
    const outer = Math.min(width, height) / 2 - 8
    return taken.map((full, i) => {
      const angle = (2 * Math.PI * i) / RING
      const [sin, cos] = [Math.sin(angle), -Math.cos(angle)]
      return <line key={i} x1={(width / 2 + sin * (outer - (full ? 26 : 10))).toFixed(2)} y1={(height / 2 + cos * (outer - (full ? 26 : 10))).toFixed(2)} x2={(width / 2 + sin * outer).toFixed(2)} y2={(height / 2 + cos * outer).toFixed(2)} strokeWidth={((2 * Math.PI * outer) / RING) * (full ? 0.8 : 0.4)} className={full ? "stroke-orange-500" : "stroke-foreground/20"} />
    })
  }
  return (
    <AnimationFrame title="Una tabla que se va llenando">
      <Choices<"linear" | "double"> label="Exploración" options={[{ value: "linear", text: "Lineal" }, { value: "double", text: "Doble" }]} value={strategy} onChange={setStrategy} />
      <Plot x={[-1, 1]} y={[-1, 1]} axes={false} ratio={0.62} min={230} max={310} label={`${count} de ${RING} casillas ocupadas; la fila más larga es de ${longestRun(taken)}`}>
        {(scale) => (
          <>
            {ring(scale)}
            <text x={scale.width / 2} y={scale.height / 2 - 2} textAnchor="middle" fontSize={24} className="fill-foreground font-bold">{format(load)}</text>
            <text x={scale.width / 2} y={scale.height / 2 + 18} textAnchor="middle" fontSize={12} className="fill-muted-foreground">factor de carga</text>
          </>
        )}
      </Plot>
      <Slider label={`${count} claves en ${RING} casillas`} value={count} range={[0, FULLEST]} step={1} onChange={setCount} />
      <Readout items={[{ label: "Fila más larga:", value: longestRun(taken), tone: "bad" }]} />
      <Readout items={[{ label: "Intentos, lineal:", value: format(tries.linear, 1), tone: "moving" }, { label: "Doble:", value: format(tries.double, 1), tone: "exact" }]} />
      <StepNotes
        index={load < 0.35 ? 0 : load < 0.62 ? 1 : 2}
        steps={[
          { title: "Casi vacía: se acierta a la primera", note: "Los intentos son los que cuesta, de media, añadir la clave siguiente." },
          { title: "Por la mitad: ya hay filas largas", note: "Aquí es donde los apuntes dicen basta. Con un factor de carga de 0,5 toca pasarse a una tabla mayor." },
          { title: "Casi llena: un atasco", note: "Con la exploración lineal, las filas se juntan entre ellas y los intentos se disparan. La doble aguanta más, pero también acaba pagando." },
        ]}
      />
    </AnimationFrame>
  )
}

const UNITS = inSmall.length + inBig.length
// La redispersión: al llenarse la tabla pequeña, todo pasa a la grande con la cuenta hecha de nuevo.
export function TableGrows() {
  const clock = useClock(UNITS, 11)
  const done = Math.min(Math.floor(clock.t + 1e-9), UNITS)
  const part = ease(Math.min((clock.t - done) * 1.25, 1))
  const count = done < 6 ? done : done < UNITS ? 6 : 7
  const size = done < 6 ? SMALL : BIG
  return (
    <AnimationFrame title="Mudanza a una tabla mayor">
      <Plot x={[-0.6, BIG - 0.4]} y={[-0.8, 7.6]} axes={false} ratio={0.62} min={260} max={350} label={`${count} elementos en una tabla de ${size}`}>
        {(scale) => {
          const side = Math.min(scale.px(1) - scale.px(0), 36) - 3
          const big = scale.height - 25 - side / 2
          const floors = { small: big * 0.42, big }
          const left = scale.px((BIG - SMALL) / 2)
          const spot = (stay: Stay, table: "small" | "big"): [number, number] => [table === "small" ? left + stay.slot * (side + 3) : scale.px(stay.slot), floors[table] - stay.row * (side + 1)]
          const row = (table: "small" | "big", length: number) =>
            Array.from({ length }, (_, i) => {
              const [x, y] = spot({ item: 0, slot: i, row: 0 }, table)
              return (
                <g key={`${table}${i}`} opacity={table === "small" ? (done >= 12 ? 0.3 : 1) : done < 6 ? 0.3 : 1}>
                  <rect x={x - side / 2} y={y - side / 2} width={side} height={side} rx={5} strokeWidth={1.25} className="fill-transparent stroke-foreground/40" />
                  <text x={x} y={y + side / 2 + 14} textAnchor="middle" fontSize={12} className="fill-muted-foreground">{i}</text>
                </g>
              )
            })
          return (
            <>
              {row("small", SMALL)}
              {row("big", BIG)}
              {GROWING.map((_, item) => {
                const old = inSmall.find((stay) => stay.item === item)
                const next = inBig.findIndex((stay) => stay.item === item)
                const moving = done === 6 + next || (old && done === item)
                let at: [number, number]
                if (old && done < item) return null
                if (old && done === item) at = [spot(old, "small")[0], 14 + (spot(old, "small")[1] - 14) * part]
                else if (old && done < 6 + next) at = spot(old, "small")
                else if (done < 6 + next) return null
                else if (done === 6 + next) {
                  const from: [number, number] = old ? spot(old, "small") : [scale.width - side, 14]
                  const to = spot(inBig[next], "big")
                  at = [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part]
                } else at = spot(inBig[next], "big")
                return (
                  <g key={item}>
                    <rect x={at[0] - side / 2 + 1} y={at[1] - side / 2 + 1} width={side - 2} height={side - 2} rx={4} className={moving ? "fill-orange-500" : "fill-blue-500/30"} />
                    <text x={at[0]} y={at[1] + 4} textAnchor="middle" fontSize={Math.min(14, side * 0.6)} className="fill-foreground font-medium">{GROWING[item]}</text>
                  </g>
                )
              })}
            </>
          )
        }}
      </Plot>
      <TimeControl clock={clock} play="Llenar" label={() => (done < 6 ? `${done} de 6 en la pequeña` : done < 12 ? "Mudanza" : done < UNITS ? "Llega el 8" : "Terminado")} />
      <Readout items={[{ label: "Factor de carga:", value: `${count}/${size} = ${format(count / size)}`, tone: count / size >= 1 ? "bad" : "moving" }]} />
      <StepNotes
        index={done < 6 ? 0 : done < 12 ? 1 : 2}
        steps={[
          { title: "Tabla de 6 con listas", note: "Cada número va a la casilla que da su resto al dividir entre 6. Los sinónimos se apilan." },
          { title: "Llena: se busca una de 13", note: "Es el primer primo mayor que el doble. El 14 estaba en la 2 y ahora va a la 1: hay que repetir la cuenta de todos, porque se divide entre otro número." },
          { title: "Con sitio de sobra", note: "La mudanza cuesta, pero pasa muy de vez en cuando. Repartida entre todas las veces que se añade algo, apenas se nota." },
        ]}
      />
    </AnimationFrame>
  )
}
