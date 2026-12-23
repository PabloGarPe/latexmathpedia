"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { childrenOf, HEAP, heapSpot, parentOf, popDown, pushUp, type HeapFrame, type HeapItem } from "@/lib/animations/structures"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Disc } from "./ed-trees"
import { ease, Plot, Readout, Slider, useAnimation, type Scale } from "./plot"

const MOST = 15
const ROWS = 4
const START: HeapItem[] = HEAP.map((key, id) => ({ id, key }))
const PLAIN = "fill-blue-500/10 stroke-blue-600 dark:stroke-blue-400"
const HOT = "fill-orange-500/50 stroke-orange-500"
const KID = "fill-emerald-500/30 stroke-emerald-600 dark:stroke-emerald-400"
const TOP = "fill-blue-500/45 stroke-blue-600 dark:stroke-blue-400"

// El árbol arriba y el vector debajo, en el mismo dibujo.
const geometry = (scale: Scale) => {
  const r = Math.min(16, scale.width / 24)
  const bottom = scale.height - 62
  const step = (scale.width - 16) / MOST
  const node = (i: number): [number, number] => [8 + heapSpot(i)[0] * (scale.width - 16), r + 6 + (heapSpot(i)[1] * (bottom - 2 * r - 12)) / (ROWS - 1)]
  const cell = (i: number): [number, number] => [8 + (i + 0.5) * step, scale.height - 32]
  return { r, step, node, cell }
}
function Skeleton({ scale, size }: { scale: Scale; size: number }) {
  const { step, node, cell } = geometry(scale)
  return (
    <>
      {Array.from({ length: size }, (_, i) => i > 0 && <line key={i} x1={node(i)[0]} y1={node(i)[1]} x2={node(parentOf(i))[0]} y2={node(parentOf(i))[1]} strokeWidth={1.75} className="stroke-foreground/35" />)}
      {Array.from({ length: MOST }, (_, i) => (
        <g key={i} opacity={i < size ? 1 : 0.35}>
          <rect x={cell(i)[0] - step / 2} y={cell(i)[1] - 14} width={step} height={28} strokeWidth={1.25} className="fill-transparent stroke-foreground/40" />
          <text x={cell(i)[0]} y={scale.height - 4} textAnchor="middle" fontSize={11} className="fill-muted-foreground">{i}</text>
        </g>
      ))}
    </>
  )
}

// Añadir es subir y sacar el primero es bajar, en el árbol y en el vector a la vez.
export function HeapBoth() {
  const [items, setItems] = useState<HeapItem[]>(START)
  const [frames, setFrames] = useState<HeapFrame[]>([{ items: START, pair: [] }])
  const [t, setT] = useState(0)
  const [key, setKey] = useState(13)
  const [fresh, setFresh] = useState(START.length)
  const [mode, setMode] = useState<"inicio" | "subir" | "bajar">("inicio")
  const { run, stop } = useAnimation()
  const play = (next: HeapFrame[], how: "subir" | "bajar") => {
    setFrames(next)
    setItems(next[next.length - 1].items)
    setMode(how)
    setT(0)
    if (next.length > 1) run(900 * (next.length - 1), (value) => setT(value * (next.length - 1)))
    else stop()
  }
  const k = Math.min(Math.floor(t + 1e-9), frames.length - 1)
  const [from, to] = [frames[k], frames[Math.min(k + 1, frames.length - 1)]]
  const part = ease(Math.min(Math.max(((t - k) - 0.25) / 0.75, 0), 1))
  const over = k === frames.length - 1
  const swaps = frames.length - 1
  return (
    <AnimationFrame title="Un árbol y un vector a la vez">
      <Plot x={[0, 1]} y={[0, 1]} axes={false} ratio={0.62} min={255} max={330} label={`Montículo: ${from.items.map((item) => item.key).join(", ")}`}>
        {(scale) => {
          const { r, step, node, cell } = geometry(scale)
          return (
            <>
              <Skeleton scale={scale} size={from.items.length} />
              {from.items.map((item, i) => {
                const j = to.items.findIndex((other) => other.id === item.id)
                const between = (spot: (n: number) => [number, number]) => spot(i).map((value, axis) => value + (spot(j)[axis] - value) * part)
                const hot = (mode === "subir" ? frames[0].items[frames[0].items.length - 1] : frames[0].items[0])?.id === item.id && mode !== "inicio"
                const [x, y] = between(node)
                const [cx, cy] = between(cell)
                return (
                  <g key={item.id}>
                    <Disc x={x} y={y} r={r} text={item.key} className={hot ? HOT : i === 0 && over ? TOP : PLAIN} />
                    <rect x={cx - step / 2 + 1.5} y={cy - 12.5} width={step - 3} height={25} rx={3} className={hot ? "fill-orange-500/60" : i === 0 && over ? "fill-blue-500/45" : "fill-blue-500/15"} />
                    <text x={cx} y={cy + 4.5} textAnchor="middle" fontSize={13} className="fill-foreground font-medium">{item.key}</text>
                  </g>
                )
              })}
            </>
          )
        }}
      </Plot>
      <Slider label={`Número para añadir: ${key}`} value={key} range={[1, 40]} step={1} onChange={setKey} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={items.length >= MOST} onClick={() => { play(pushUp(items, { id: fresh, key }), "subir"); setFresh(fresh + 1) }}>Añadir</Button>
        <Button type="button" size="sm" className="cursor-pointer" disabled={items.length < 2} onClick={() => play(popDown(items), "bajar")}>Sacar el menor</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => { stop(); setItems(START); setFrames([{ items: START, pair: [] }]); setT(0); setMode("inicio") }}>Volver a empezar</Button>
      </div>
      <Readout items={[{ label: "Cambios:", value: mode === "inicio" ? "—" : swaps, tone: "moving" }, { label: "Como mucho:", value: from.items.length ? Math.floor(Math.log2(from.items.length)) : 0, tone: "exact" }]} />
      <StepNotes
        index={["inicio", "subir", "bajar"].indexOf(mode)}
        steps={[
          { title: "Ningún padre es mayor que sus hijos", note: "Es la única regla. Por eso el menor está arriba. Entre hermanos no hay orden: mira el 20 y el 16." },
          { title: "Entra al final y sube", note: "Se compara solo con su padre. Si es menor, se cambian. Para en cuanto deja de serlo." },
          { title: "El último tapa el hueco de arriba y baja", note: "Se cambia con el menor de sus dos hijos, hasta que ninguno sea menor que él." },
        ]}
      />
    </AnimationFrame>
  )
}

const FULL = [12, 14, 15, 20, 16, 17, 19, 24, 30, 21, 18, 40]
// El padre y los hijos de una posición salen de una cuenta: no hacen falta flechas.
export function HeapLinks() {
  const [i, setI] = useState(3)
  const kids = childrenOf(i, FULL.length)
  const role = (k: number) => (k === i ? "yo" : i > 0 && k === parentOf(i) ? "padre" : kids.includes(k) ? "hijo" : "")
  return (
    <AnimationFrame title="La familia, con una cuenta">
      <Plot x={[0, 1]} y={[0, 1]} axes={false} ratio={0.62} min={255} max={330} label={`Posición ${i}: su padre y sus hijos`}>
        {(scale) => {
          const { r, step, node, cell } = geometry(scale)
          const arc = (k: number, className: string) => {
            const [a, b] = [cell(i)[0], cell(k)[0]]
            const y = cell(i)[1] - 14
            return <path key={k} d={`M${a} ${y}Q${(a + b) / 2} ${y - 14 - Math.abs(a - b) * 0.12} ${b} ${y}`} fill="none" strokeWidth={2.5} className={className} />
          }
          return (
            <>
              <Skeleton scale={scale} size={FULL.length} />
              {i > 0 && arc(parentOf(i), "stroke-blue-600 dark:stroke-blue-400")}
              {kids.map((k) => arc(k, "stroke-emerald-600 dark:stroke-emerald-400"))}
              {FULL.map((key, k) => (
                <g key={k} className="cursor-pointer" onClick={() => setI(k)}>
                  <Disc x={node(k)[0]} y={node(k)[1]} r={r} text={key} className={{ yo: HOT, padre: TOP, hijo: KID, "": "fill-transparent stroke-foreground/40" }[role(k)]} />
                  <rect x={cell(k)[0] - step / 2 + 1.5} y={cell(k)[1] - 12.5} width={step - 3} height={25} rx={3} className={{ yo: "fill-orange-500/60", padre: "fill-blue-500/45", hijo: "fill-emerald-500/40", "": "fill-transparent" }[role(k)]} />
                  <text x={cell(k)[0]} y={cell(k)[1] + 4.5} textAnchor="middle" fontSize={13} className="fill-foreground font-medium">{key}</text>
                </g>
              ))}
            </>
          )
        }}
      </Plot>
      <Slider label={`Posición i = ${i}`} value={i} range={[0, FULL.length - 1]} step={1} onChange={setI} />
      <Readout items={[{ label: "Padre, (i − 1) / 2 sin decimales:", value: i ? parentOf(i) : "no tiene", tone: "exact" }]} />
      <Readout items={[{ label: "Hijos, 2i + 1 y 2i + 2:", value: kids.length ? kids.join(" y ") : "no tiene", tone: "ok" }]} />
      <StepNotes
        index={i === 0 ? 0 : kids.length ? 1 : 2}
        steps={[
          { title: "La posición 0 es la raíz", note: "No tiene padre. Es donde está siempre el menor." },
          { title: "El árbol se guarda por filas, sin huecos", note: "Por eso basta el número de la casilla para saber quién está encima y quién debajo." },
          { title: "Una hoja: sus hijos caerían fuera", note: "La cuenta da posiciones que no existen. Más o menos la mitad del vector son hojas." },
        ]}
      />
    </AnimationFrame>
  )
}
