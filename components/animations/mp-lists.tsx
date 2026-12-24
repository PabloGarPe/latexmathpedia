"use client"

import { useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { Button } from "@/components/ui/button"
import { arrayFrames, EMPTY, hops, linkedFrames, moves, putIn, takeOut, type LinkedFrame, type ListOperation } from "@/lib/animations/java"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Handle, pathOf, Plot, Slider } from "./plot"
import { Stats } from "./tec-diode"
import { Label } from "./tpp-parts"

const range = (count: number) => Array.from({ length: count }, (_, i) => i)
const LETTERS = [..."ABCDEF"]
const CAPACITY = 8
const OPERATIONS: { id: ListOperation; text: string }[] = [{ id: "insertar", text: "Insertar" }, { id: "borrar", text: "Borrar" }, { id: "leer", text: "Leer" }]
const nodeX = (i: number) => 40 + i * 58
const NODE = 32

// Los nodos no se mueven: solo cambian las flechas.
function Chain({ operation, index, frame }: { operation: ListOperation; index: number; frame: LinkedFrame }) {
  const inserting = operation === "insertar"
  const made = inserting && frame.stage !== "busca"
  const done = frame.stage === "hecho"
  const newX = nodeX(index) - 29
  const [top, mid, low] = [44, 60, 104]
  const arrow = (d: string, key: string, tone = "stroke-foreground/70", hidden = false) => <path key={key} d={d} fill="none" strokeWidth={2} markerEnd="url(#mp-tip)" className={cn(tone, "transition-opacity duration-300 motion-reduce:transition-none", hidden && "opacity-0")} />
  const changed = "stroke-orange-500"
  // La flecha que llega al nodo i: sale de `head` o del nodo anterior.
  const into = (i: number) => (i === 0 ? `M20 22L${nodeX(0) + 6} ${top - 4}` : `M${nodeX(i - 1) + NODE} ${mid}L${nodeX(i) - 5} ${mid}`)
  const bypass = index === 0 ? `M36 12C56 6 82 14 ${nodeX(1) + 10} ${top - 4}` : `M${nodeX(index - 1) + NODE - 6} ${top}C${nodeX(index)} 12 ${nodeX(index) + 36} 12 ${nodeX(index + 1) + 8} ${top - 4}`
  return (
    <svg viewBox="0 0 400 128" className="mx-auto block w-full max-w-[30rem]" role="img" aria-label={`Lista enlazada: ${done ? "operación terminada" : `${frame.hops} saltos`}`}>
      <defs>
        <marker id="mp-tip" viewBox="0 0 8 8" refX={6} refY={4} markerWidth={5} markerHeight={5} orient="auto-start-reverse"><path d="M0 0L8 4L0 8Z" className="fill-muted-foreground" /></marker>
      </defs>
      <text x={2} y={16} fontSize={12} className="fill-muted-foreground font-mono">head</text>
      {LETTERS.map((letter, i) => {
        const cut = done && operation === "borrar" && i === index
        const here = frame.at === i
        const read = done && operation === "leer" && here
        return (
          <g key={letter}>
            {arrow(into(i), `a${i}`, undefined, (done && inserting && i === index) || (done && operation === "borrar" && (i === index || i === index + 1)))}
            <g className={cn("transition-opacity duration-300 motion-reduce:transition-none", cut && "opacity-25")}>
              <rect x={nodeX(i)} y={top} width={NODE} height={NODE} rx={7} strokeWidth={2} className={cn("transition-colors duration-300 motion-reduce:transition-none", read ? "fill-emerald-500/20 stroke-emerald-500" : here ? "fill-orange-500/20 stroke-orange-500" : "fill-background stroke-blue-500")} />
              <text x={nodeX(i) + NODE / 2} y={mid + 5} textAnchor="middle" fontSize={15} className="fill-foreground font-semibold">{letter}</text>
            </g>
          </g>
        )
      })}
      <g className={cn("transition-opacity duration-300 motion-reduce:transition-none", !made && "opacity-0")}>
        <rect x={newX} y={90} width={NODE} height={NODE} rx={7} strokeWidth={2} className="fill-emerald-500/20 stroke-emerald-500" />
        <text x={newX + NODE / 2} y={111} textAnchor="middle" fontSize={15} className="fill-foreground font-semibold">X</text>
        {index < LETTERS.length && arrow(`M${newX + NODE} ${low - 4}L${nodeX(index) + 14} ${top + NODE + 5}`, "next", changed)}
      </g>
      {inserting && arrow(index === 0 ? `M14 22L${newX + 14} 85` : `M${nodeX(index - 1) + 16} ${top + NODE}L${newX + 1} ${low - 9}`, "previous", changed, !done)}
      {operation === "borrar" && (index < LETTERS.length - 1 ? arrow(bypass, "bypass", changed, !done) : null)}
    </svg>
  )
}

// La misma operación en las dos listas, a la vez: una mueve elementos y la otra camina hasta el sitio.
export function ListRace() {
  const [operation, setOperation] = useState<ListOperation>("insertar")
  const [wanted, setWanted] = useState(2)
  const [step, setStep] = useState(3)
  const most = operation === "insertar" ? LETTERS.length : LETTERS.length - 1
  const index = Math.min(wanted, most)
  const array = arrayFrames(operation, LETTERS, index, CAPACITY)
  const linked = linkedFrames(operation, index)
  const count = Math.max(array.length, linked.length)
  const at = Math.min(step, count - 1)
  const slots = array[Math.min(at, array.length - 1)]
  const chain = linked[Math.min(at, linked.length - 1)]
  const chainDone = chain.stage === "hecho"
  const finished = at === count - 1
  const [moved, walked] = [moves(operation, LETTERS.length, index), hops(operation, index)]
  const winner = moved === walked ? 0 : moved < walked ? 1 : 2
  return (
    <AnimationFrame title="La misma operación en las dos listas">
      <Choices label="Operación" options={OPERATIONS} value={operation} onChange={(value) => { setOperation(value); setStep(0) }} />
      <Slider label={operation === "insertar" ? `Insertar X en la posición ${index}` : `${operation === "borrar" ? "Borrar" : "Leer"} la posición ${index}`} value={index} range={[0, most]} step={1} onChange={(value) => { setWanted(value); setStep(0) }} />
      <div className="space-y-1.5">
        <Label>ArrayList {slots.done && "✓"}</Label>
        <div className="mx-auto grid max-w-[30rem] grid-cols-8 gap-1">
          {slots.slots.map((letter, i) => (
            <div key={i} className="text-center">
              <div className={cn("grid h-9 place-items-center rounded border-2 font-semibold transition-colors duration-300 motion-reduce:transition-none", slots.touched === i ? (slots.done ? "border-emerald-500 bg-emerald-500/20" : "border-orange-500 bg-orange-500/20") : letter ? "border-blue-500" : "border-dashed")}>{letter ?? ""}</div>
              <span className="text-[11px] text-muted-foreground tabular-nums">{i}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>LinkedList {chainDone && "✓"}</Label>
        <Chain operation={operation} index={index} frame={chain} />
      </div>
      <Stepper count={count} index={at} onChange={setStep} intervalMs={900} />
      <Stats items={[{ label: "Elementos movidos en el array", value: Math.min(at, moved) }, { label: "Saltos en la lista enlazada", value: chain.hops }]} />
      <StepNotes
        index={!finished ? (operation === "insertar" ? 0 : operation === "borrar" ? 1 : 2) : operation === "leer" ? 3 : 4 + winner}
        steps={[
          { title: "Una hace sitio, la otra busca el sitio", note: "En el array hay que correr a la derecha todo lo que va detrás. En la enlazada hay que llegar al nodo anterior, y desde head." },
          { title: "Una tapa el hueco, la otra se lo salta", note: "En el array se corre todo a la izquierda. En la enlazada basta con que el anterior apunte al siguiente, pero hay que llegar a él." },
          { title: "Una calcula dónde está, la otra pregunta", note: "En el array la posición lleva directa a su casilla. En la enlazada solo se sabe quién es el siguiente." },
          { title: "Para leer, el array", note: "Cuesta lo mismo la primera posición que la última. En la enlazada, cuanto más lejos, más saltos." },
          { title: "Empate", note: "Lo que una se ahorra moviendo, la otra lo gasta caminando." },
          { title: "Aquí gana el array", note: "Estaba cerca del final: había poco que mover y mucho que caminar." },
          { title: "Aquí gana la enlazada", note: "Estaba cerca del principio: había poco que caminar y mucho que mover." },
        ]}
      />
    </AnimationFrame>
  )
}

const SIZE = 1000
// Pasos según la posición en una lista de 1000: al insertar, una recta sube y la otra baja.
export function PositionCost() {
  const [operation, setOperation] = useState<ListOperation>("insertar")
  const [index, setIndex] = useState(250)
  const costs = { array: moves(operation, SIZE, index), linked: hops(operation, index) }
  const reading = operation === "leer"
  return (
    <AnimationFrame title="Lo que cuesta según dónde sea, con 1000 elementos">
      <Choices label="Operación" options={OPERATIONS} value={operation} onChange={setOperation} />
      <Plot x={[-40, 1040]} y={[-130, 1150]} xName="posición" yName="pasos" axes={false} ratio={0.45} min={210} max={300} label={`En la posición ${index}, el array da ${costs.array} pasos y la enlazada ${costs.linked}`}>
        {(scale) => {
          const curve = (f: (i: number) => number) => pathOf([0, 1, SIZE].map((x) => ({ x, y: f(x) })), scale)
          return (
            <>
              <line x1={0} x2={scale.width} y1={scale.py(0)} y2={scale.py(0)} className="stroke-border" />
              <line x1={scale.px(index)} x2={scale.px(index)} y1={scale.py(1080)} y2={scale.py(0)} strokeDasharray="4 4" className="stroke-muted-foreground/60" />
              <path d={curve((i) => Math.max(0, moves(operation, SIZE, i)))} fill="none" strokeWidth={3} className="stroke-blue-500" />
              <path d={curve((i) => hops(operation, i))} fill="none" strokeWidth={3} className="stroke-orange-500" />
              {[0, 500].map((x) => <text key={x} x={scale.px(x)} y={scale.py(0) + 15} textAnchor="middle" fontSize={11} className="fill-muted-foreground">{x}</text>)}
              <circle cx={scale.px(index)} cy={scale.py(costs.array)} r={5} className="fill-blue-500" />
              <Handle scale={scale} x={index} y={costs.linked} value={index} range={[0, SIZE - 1]} step={1} label="Posición" onMove={(value) => setIndex(Math.min(SIZE - 1, Math.max(0, Math.round(value))))} />
            </>
          )
        }}
      </Plot>
      <Slider label={`Posición ${index}`} value={index} range={[0, SIZE - 1]} step={1} onChange={setIndex} />
      <Stats items={[{ label: "ArrayList: mover", value: costs.array, className: "text-blue-700 dark:text-blue-400" }, { label: "LinkedList: caminar", value: costs.linked, className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={reading ? 0 : index < 40 ? 1 : index > 960 ? 3 : 2}
        steps={[
          { title: "Leer: el array no se entera de la posición", note: "La enlazada sí, y se nota mucho si lees todas con un for y get(i): vuelve a empezar desde head cada vez." },
          { title: "Al principio, la enlazada", note: "No hay nada que caminar. El array tiene que mover casi todo." },
          { title: "Por el medio, ninguna es gratis", note: "Una mueve y la otra camina. Las dos rectas se cruzan en el centro." },
          { title: "Al final, el array", note: "No hay casi nada que mover. La enlazada tiene que recorrerse entera." },
        ]}
      />
    </AnimationFrame>
  )
}

const MOST = 6
const START = takeOut([..."ABCD"].reduce(putIn, EMPTY))
// Dos listas con las puertas cerradas: en la pila se entra y se sale por el mismo lado; en la cola, no.
export function StackAndQueue() {
  const [state, setState] = useState(START)
  const [next, setNext] = useState(4)
  const [last, setLast] = useState<"in" | "out" | "reset">("out")
  const letter = String.fromCharCode(65 + (next % 26))
  const size = state.stack.length
  const rows = [
    { name: "Pila", left: "entra y sale", right: "", items: state.stack, fresh: 0, out: state.popped },
    { name: "Cola", left: "sale", right: "entra", items: state.queue, fresh: size - 1, out: state.served },
  ]
  return (
    <AnimationFrame title="Las mismas letras, dos puertas distintas">
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="min-w-24 cursor-pointer" disabled={size === MOST} onClick={() => { setState(putIn(state, letter)); setNext(next + 1); setLast("in") }}>Meter {letter}</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={size === 0} onClick={() => { setState(takeOut(state)); setLast("out") }}>Sacar de las dos</Button>
        <Button type="button" size="sm" variant="ghost" className="cursor-pointer" onClick={() => { setState(EMPTY); setNext(0); setLast("reset") }}>Vaciar</Button>
      </div>
      {rows.map((row) => (
        <div key={row.name} className="space-y-1">
          <div className="flex justify-between text-xs"><span><strong>{row.name}</strong> · {row.left}</span><span>{row.right}</span></div>
          <div className={cn("grid grid-cols-6 gap-1 border-y-2 border-foreground/60 px-1.5 py-1.5", row.name === "Pila" && "border-r-4")}>
            {range(MOST).map((i) => (
              <div key={i} className={cn("grid h-9 place-items-center rounded border-2 font-semibold transition-colors duration-300 motion-reduce:transition-none", !row.items[i] ? "border-transparent" : i === 0 ? "border-orange-500 bg-orange-500/20" : last === "in" && i === row.fresh ? "border-emerald-500 bg-emerald-500/15" : "border-blue-500")}>{row.items[i] ?? ""}</div>
            ))}
          </div>
          <div className="truncate text-xs text-muted-foreground">Han salido: <span className="font-mono font-semibold text-foreground">{row.out.slice(-10).join(" ") || "—"}</span></div>
        </div>
      ))}
      <p className="text-xs text-muted-foreground">Naranja: la siguiente en salir.</p>
      <StepNotes
        index={size === 0 ? 0 : last === "in" ? 1 : 2}
        steps={[
          { title: "Vacías", note: "Mete tres o cuatro letras y luego sácalas." },
          { title: "En la pila se cuela; en la cola espera", note: "La nueva se pone la primera en la pila y la última en la cola." },
          { title: "De la pila sale la última en llegar; de la cola, la primera", note: "Son las mismas letras, metidas en el mismo orden. Solo cambia la puerta de salida." },
        ]}
      />
    </AnimationFrame>
  )
}
