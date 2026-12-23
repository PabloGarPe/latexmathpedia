"use client"

import { useState } from "react"
import { balancedTree, HALVES, levels, ORDERS, pathTo, plainTree, ROTATIONS, stillPossible, type FlatNode, type OrderId, type RotationId } from "@/lib/animations/structures"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, ease, Plot, Readout, Slider, TimeControl, useClock } from "./plot"

const NODE = "fill-blue-500/10 stroke-blue-600 dark:stroke-blue-400"
const HOT = "fill-orange-500/40 stroke-orange-500"
const GOOD = "fill-emerald-500/30 stroke-emerald-600 dark:stroke-emerald-400"
const BAD = "fill-red-500/25 stroke-red-500"

export function Disc({ x, y, r, text, className, opacity = 1 }: { x: number; y: number; r: number; text: string | number; className: string; opacity?: number }) {
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} className="fill-background" />
      <circle cx={x} cy={y} r={r} strokeWidth={1.75} className={className} />
      <text x={x} y={y + r * 0.36} textAnchor="middle" fontSize={Math.min(14, r * 1.05)} className="fill-foreground font-medium">{text}</text>
    </g>
  )
}

// Cada pregunta en el árbol descarta media lista.
export function SearchTree() {
  const [key, setKey] = useState(11)
  const path = pathTo(HALVES, key)
  const clock = useClock(1, 3.2)
  const seen = Math.min(Math.floor(clock.t * path.length + 1e-9), path.length)
  const alive = stillPossible(HALVES, key, seen)
  const stop = path[seen - 1]
  return (
    <AnimationFrame title="Encuentra un número">
      <Plot x={[0.2, 15.8]} y={[-3.5, 0.5]} axes={false} ratio={0.46} min={190} max={290} label={`Quedan ${alive.length} números posibles`}>
        {(scale) => {
          const r = Math.min(15, (scale.px(1) - scale.px(0)) * 0.47)
          const at = ({ key: k, depth }: FlatNode) => [scale.px(k), scale.py(-depth)]
          return (
            <>
              {HALVES.map((node) => {
                if (node.parent === null) return null
                const parent = HALVES[node.parent - 1]
                const used = path.indexOf(node.key) > 0 && path.indexOf(node.key) < seen
                return <line key={node.key} x1={at(node)[0]} y1={at(node)[1]} x2={at(parent)[0]} y2={at(parent)[1]} strokeWidth={used ? 3 : 1.5} opacity={used || alive.includes(node.key) ? 1 : 0.2} className={used ? "stroke-orange-500" : "stroke-foreground/40"} />
              })}
              {HALVES.map((node) => {
                const visited = path.slice(0, seen).includes(node.key)
                return <Disc key={node.key} x={at(node)[0]} y={at(node)[1]} r={r} text={node.key} opacity={visited || alive.includes(node.key) ? 1 : 0.2} className={visited ? (node.key === key ? GOOD : HOT) : NODE} />
              })}
            </>
          )
        }}
      </Plot>
      <TimeControl clock={clock} play="Buscar" label={() => `${seen} de ${path.length} comparaciones`} />
      <Slider label={`Número que buscas: ${key}`} value={key} range={[1, 15]} step={1} onChange={(value) => { setKey(value); clock.set(0) }} />
      <Readout items={[{ label: "Candidatos:", value: alive.length, tone: "moving" }, { label: "De uno en uno serían:", value: key, tone: "neutral" }]} />
      <StepNotes
        index={!seen ? 0 : stop === key ? 3 : key < stop ? 1 : 2}
        steps={[
          { title: "Los menores a la izquierda, los mayores a la derecha", note: "Se cumple en todos los nodos, no solo en el de arriba. Se empieza por el 8." },
          { title: `${key} es menor que ${stop ?? 8}: a la izquierda`, note: "Todo lo de la derecha se descarta sin mirarlo." },
          { title: `${key} es mayor que ${stop ?? 8}: a la derecha`, note: "Todo lo de la izquierda se descarta sin mirarlo." },
          { title: `Encontrado: el ${key}`, note: "Cada comparación se quita de encima la mitad de lo que quedaba. Con 15 números nunca hacen falta más de cuatro." },
        ]}
      />
    </AnimationFrame>
  )
}

// Un árbol que va de un fotograma a otro. La x es el orden de la clave, así que los nodos solo se mueven en vertical.
function Morph({ from, to, t, keys, rows, label, tone, balances = false }: { from: FlatNode[]; to: FlatNode[]; t: number; keys: number[]; rows: number; label: string; tone: (key: number) => string; balances?: boolean }) {
  const part = ease(t)
  const depth = (key: number) => {
    const [a, b] = [from.find((node) => node.key === key), to.find((node) => node.key === key)]
    return (a ?? b!).depth + ((b ?? a!).depth - (a ?? b!).depth) * part
  }
  return (
    <Plot x={[-0.65, keys.length - (balances ? 0.15 : 0.35)]} y={[-rows + 0.45, 0.6]} axes={false} ratio={balances ? 0.52 : 1.05} min={balances ? 220 : 190} max={300} label={label}>
      {(scale) => {
        const r = Math.min(17, (scale.px(1) - scale.px(0)) * 0.46)
        const at = (key: number) => [scale.px(keys.indexOf(key)), scale.py(-depth(key))]
        const links = (nodes: FlatNode[], other: FlatNode[], opacity: number) =>
          nodes.map(({ key, parent }) => {
            if (parent === null) return null
            const kept = other.some((node) => node.key === key && node.parent === parent)
            return <line key={`${key}-${parent}-${opacity}`} x1={at(key)[0]} y1={at(key)[1]} x2={at(parent)[0]} y2={at(parent)[1]} strokeWidth={1.75} opacity={kept ? 1 : opacity} className="stroke-foreground/45" />
          })
        return (
          <>
            {balances && keys.map((key) => <line key={key} x1={at(key)[0]} x2={at(key)[0]} y1={at(key)[1]} y2={scale.height} strokeWidth={1} strokeDasharray="2 4" opacity={from.some((node) => node.key === key) ? 1 : to.some((node) => node.key === key) ? part : 0} className="stroke-foreground/25" />)}
            {links(from, to, 1 - part)}
            {links(to, from, part)}
            {to.map(({ key, balance }) => {
              const fresh = !from.some((node) => node.key === key)
              const shown = t >= 0.5 ? balance : (from.find((node) => node.key === key)?.balance ?? 0)
              return (
                <g key={key} opacity={fresh ? part : 1}>
                  <Disc x={at(key)[0]} y={at(key)[1]} r={r} text={key} className={tone(key)} />
                  {balances && <text x={at(key)[0] + r + 3} y={at(key)[1] - r + 4} fontSize={13} strokeWidth={4} paintOrder="stroke" strokeLinejoin="round" className={Math.abs(shown) > 1 ? "fill-red-600 stroke-background font-bold dark:fill-red-400" : "fill-muted-foreground stroke-background"}>{shown > 0 ? `+${shown}` : String(shown).replace("-", "−")}</text>}
                </g>
              )
            })}
          </>
        )
      }}
    </Plot>
  )
}

const SEVEN = [1, 2, 3, 4, 5, 6, 7]
// Las mismas claves en un árbol normal y en uno que se recoloca.
export function TwoGrowingTrees() {
  const [order, setOrder] = useState<OrderId>("orden")
  const clock = useClock(7, 9, 2)
  const done = Math.min(Math.floor(clock.t + 1e-9), 7)
  const keys = ORDERS[order]
  const next = keys.slice(0, Math.min(done + 1, 7))
  const trees = [{ name: "Normal", build: plainTree }, { name: "AVL", build: balancedTree }].map(({ name, build }) => ({ name, from: build(keys.slice(0, done)), to: build(next) }))
  return (
    <AnimationFrame title="Las mismas claves, dos árboles">
      <Choices<OrderId> label="Orden de llegada" options={[{ value: "orden", text: "Llegan en orden" }, { value: "mezcla", text: "Llegan mezclados" }]} value={order} onChange={(value) => { setOrder(value); clock.set(0) }} />
      <div className="flex gap-1.5">
        {keys.map((key, i) => <span key={key} className={cn("grid size-8 place-items-center rounded border text-sm", i < done ? "text-muted-foreground opacity-50" : i === done ? "border-orange-500 bg-orange-500/20 font-bold" : "")}>{key}</span>)}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {trees.map(({ name, from, to }) => (
          <div key={name} className="min-w-0 space-y-1.5 text-center text-sm">
            <Morph from={from} to={to} t={clock.t - done} keys={SEVEN} rows={7} label={`Árbol ${name}: ${levels(from)} niveles`} tone={(key) => (key === keys[done] ? HOT : NODE)} />
            <p>{name}: <strong className={levels(from) > 4 ? "text-red-600 dark:text-red-400" : ""}>{levels(from)} {levels(from) === 1 ? "nivel" : "niveles"}</strong></p>
          </div>
        ))}
      </div>
      <TimeControl clock={clock} play="Añadir" label={() => `${done} de 7 añadidos`} />
      <StepNotes
        index={done < 7 ? 0 : order === "orden" ? 1 : 2}
        steps={[
          { title: "Cada número baja hasta su hueco", note: "Menor a la izquierda, mayor a la derecha. El árbol AVL hace lo mismo y luego comprueba si se ha torcido." },
          { title: "El normal se ha vuelto una lista", note: "Todos han ido a la derecha. Para llegar al 7 hay que pasar por los siete. En el AVL bastan tres." },
          { title: "Con suerte, los dos son iguales", note: "El árbol normal depende del orden en que lleguen los datos. El AVL no." },
        ]}
      />
    </AnimationFrame>
  )
}

const TURNS: Record<RotationId, { keys: number[]; hot: number; steps: { title: string; note: string }[] }> = {
  simple: {
    keys: [10, 25, 30, 50, 75, 90, 95],
    hot: 95,
    steps: [
      { title: "Un árbol equilibrado", note: "El número de cada nodo es su factor de balance: niveles a su derecha menos niveles a su izquierda." },
      { title: "Entra el 95 y el 75 se pone en +2", note: "Por su derecha cuelgan dos niveles y por su izquierda ninguno. Más de 1 no se admite." },
      { title: "Rotación simple: sube el 90", note: "El 75 baja a su izquierda. Fíjate en que nadie se ha movido hacia los lados: el orden es el mismo." },
    ],
  },
  doble: {
    keys: [25, 26, 30, 50, 75],
    hot: 26,
    steps: [
      { title: "Otro árbol equilibrado", note: "Todos los factores están entre −1 y +1." },
      { title: "Entra el 26 y el 25 se pone en +2", note: "Esta vez hace codo: derecha y luego izquierda. Con un solo giro no se arregla." },
      { title: "Primer giro: se endereza el codo", note: "El 26 sube por encima del 30. El desequilibrio sigue, pero ya está en línea recta." },
      { title: "Segundo giro: sube el 26", note: "Y queda equilibrado. El que estaba en medio por valor acaba en medio en el árbol." },
    ],
  },
}
// Una rotación cambia quién está encima de quién, y nada más.
export function RotateTree() {
  const [id, setId] = useState<RotationId>("simple")
  const { keys, hot, steps } = TURNS[id]
  const frames = ROTATIONS[id].map(plainTree)
  const clock = useClock(frames.length - 1, 1.9 * (frames.length - 1))
  const k = Math.min(Math.floor(clock.t + 1e-9), frames.length - 1)
  const to = frames[Math.min(k + 1, frames.length - 1)]
  const now = clock.t - k >= 0.5 ? to : frames[k]
  return (
    <AnimationFrame title="Una rotación, a cámara lenta">
      <Choices<RotationId> label="Rotación" options={[{ value: "simple", text: "Simple: añadir el 95" }, { value: "doble", text: "Doble: añadir el 26" }]} value={id} onChange={(value) => { setId(value); clock.set(0) }} />
      <div>
        <Morph from={frames[k]} to={to} t={clock.t - k} keys={keys} rows={4} balances label={`Árbol de ${levels(now)} niveles`} tone={(key) => (Math.abs(now.find((node) => node.key === key)?.balance ?? 0) > 1 ? BAD : key === hot ? HOT : NODE)} />
        <div className="mt-1 grid text-center text-sm tabular-nums" style={{ gridTemplateColumns: `repeat(${keys.length}, 1fr)`, marginLeft: `${(15 / (keys.length + 0.5)).toFixed(3)}%`, marginRight: `${(35 / (keys.length + 0.5)).toFixed(3)}%` }}>
          {keys.map((key) => <span key={key} className={now.some((node) => node.key === key) ? "font-medium" : "invisible"}>{key}</span>)}
        </div>
      </div>
      <TimeControl clock={clock} play="Añadir y girar" label={() => "Paso a paso"} />
      <StepNotes index={Math.round(clock.t)} steps={steps} />
    </AnimationFrame>
  )
}
