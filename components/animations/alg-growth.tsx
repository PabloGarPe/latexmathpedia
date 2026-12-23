"use client"

import { useState } from "react"
import { BOXES, ORDERS, reach, SPLIT_SIZE, splitLevels, SPLITS, type OrderId, type SplitId } from "@/lib/animations/algorithms"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, ease, format, Plot, Readout, TimeControl, useClock } from "./plot"

const thousands = (value: number) => Math.round(value).toLocaleString("es-ES", { useGrouping: "always" })
const LEAST = 4
const MOST = 16
// Cuánto crece el trabajo al pasar de n/2 a n.
const jump = (id: OrderId, n: number) => {
  const [half, whole] = [ORDERS[id].cost(n / 2), ORDERS[id].cost(n)]
  if (id === "1") return "igual"
  if (id === "log") return "+1"
  return `×${Number.isInteger(whole / half) ? thousands(whole / half) : format(whole / half, 1)}`
}
// El trabajo de seis algoritmos como casillas: en azul, lo que costaba la mitad.
export function WorkBoxes() {
  const clock = useClock(MOST - LEAST, 7, 4)
  const size = LEAST + clock.t
  const n = Math.round(size)
  return (
    <AnimationFrame title="El doble de datos, ¿cuánto más trabajo?">
      <Plot x={[0, 1]} y={[0, 1]} axes={false} ratio={0.66} min={318} max={400} label={`Trabajo para n = ${n}: ${BOXES.map(({ id }) => `${ORDERS[id].text}, ${thousands(ORDERS[id].cost(n))}`).join("; ")}`}>
        {({ width, height }) => {
          const side = Math.min((width - 40) / 3, height / 2 - 46)
          const cell = side / MOST
          return BOXES.map(({ id, box }, i) => {
            const [x, y] = [(width * ((i % 3) + 0.5)) / 3 - side / 2, 22 + Math.floor(i / 3) * (height / 2)]
            const [w, h] = box(size).map((value) => Math.min(value, MOST))
            const [hw, hh] = box(size / 2)
            const over = box(size)[1] > MOST + 1e-9
            const lines = [
              ...Array.from({ length: Math.ceil(w) - 1 }, (_, c) => `M${(x + (c + 1) * cell).toFixed(1)} ${y}v${(h * cell).toFixed(1)}`),
              ...Array.from({ length: Math.max(Math.ceil(h) - 1, 0) }, (_, r) => `M${x.toFixed(1)} ${(y + (r + 1) * cell).toFixed(1)}h${(w * cell).toFixed(1)}`),
            ].join("")
            return (
              <g key={id}>
                <text x={x + side / 2} y={y - 7} textAnchor="middle" fontSize={14} className="fill-foreground font-semibold">{ORDERS[id].text}</text>
                <rect x={x} y={y} width={side} height={side} className={over ? "fill-transparent stroke-red-500" : "fill-transparent stroke-border"} />
                <rect x={x} y={y} width={w * cell} height={h * cell} className={over ? "fill-red-500/50" : "fill-orange-500/60"} />
                {id !== "1" && <rect x={x} y={y} width={Math.min(hw, MOST) * cell} height={Math.min(hh, MOST) * cell} className="fill-blue-500 dark:fill-blue-400" />}
                <path d={lines} strokeWidth={0.75} className="stroke-background" />
                <text x={x + side / 2} y={y + side + 15} textAnchor="middle" fontSize={12} className={over ? "fill-red-700 font-medium dark:fill-red-400" : "fill-muted-foreground"}>
                  {thousands(ORDERS[id].cost(n))} · {jump(id, n)}
                </text>
              </g>
            )
          })
        }}
      </Plot>
      <TimeControl clock={clock} play="Crecer" label={() => `n = ${n} datos; la mitad serían ${format(n / 2, n % 2)}`} />
      <StepNotes
        index={n <= 8 ? 0 : 1}
        steps={[
          { title: "Azul, la mitad de los datos. Naranja, lo que añade doblarlos", note: "Con log n se añade una casilla. Con n, otro tanto. Con n², tres cuadrados más como el que había." },
          { title: "2ⁿ ya no cabe", note: "Con 16 datos necesitaría 256 cuadros como el suyo. El de n² se llena justo ahí." },
        ]}
      />
    </AnimationFrame>
  )
}

const BASE = 20
const RACERS: OrderId[] = ["n", "nlog", "n2", "n3", "2n"]
// Un ordenador más rápido: hasta dónde llega cada algoritmo en el mismo tiempo.
export function FasterMachine() {
  const clock = useClock(3, 6, 1)
  const speed = Math.round(10 ** clock.t)
  const goals = RACERS.map((id) => reach(id, BASE, 10 ** clock.t))
  return (
    <AnimationFrame title="¿Y si compro un ordenador más rápido?">
      <Plot x={[-0.78, 3.4]} y={[-0.9, RACERS.length - 0.35]} axes={false} ratio={0.5} min={230} max={300} label={`Con un ordenador ${speed} veces más rápido: ${RACERS.map((id, i) => `${ORDERS[id].text}, ${goals[i]} datos`).join("; ")}`}>
        {({ px, py, height }) => (
          <>
            {[0, 1, 2, 3].map((mark) => (
              <g key={mark}>
                <line x1={px(mark)} x2={px(mark)} y1={8} y2={height - 24} strokeDasharray="3 4" className="stroke-foreground/25" />
                <text x={px(mark)} y={height - 8} textAnchor="middle" fontSize={12} className="fill-muted-foreground">{thousands(BASE * 10 ** mark)}</text>
              </g>
            ))}
            {RACERS.map((id, i) => {
              const y = py(RACERS.length - 1 - i)
              const x = px(Math.log10(goals[i] / BASE))
              return (
                <g key={id}>
                  <text x={6} y={y + 4.5} fontSize={13} className="fill-foreground font-medium">{ORDERS[id].text}</text>
                  <line x1={px(0)} x2={x} y1={y} y2={y} strokeWidth={9} strokeLinecap="round" className={id === "2n" ? "stroke-red-500/70" : "stroke-orange-500/70"} />
                  <circle cx={px(0)} cy={y} r={4.5} className="fill-blue-600 dark:fill-blue-400" />
                  <text x={x} y={y - 9} textAnchor="middle" fontSize={12} className="fill-foreground font-semibold">{thousands(goals[i])}</text>
                </g>
              )
            })}
          </>
        )}
      </Plot>
      <TimeControl clock={clock} play="Acelerar" label={() => (speed === 1 ? "El ordenador de siempre" : `${thousands(speed)} veces más rápido`)} />
      <StepNotes
        index={clock.t < 1.5 ? 0 : 1}
        steps={[
          { title: "Todos partían de 20 datos en el mismo tiempo", note: "Cada raya vertical son diez veces más datos. El número es hasta dónde llega ahora." },
          { title: "A 2ⁿ el dinero no le sirve", note: "Con una máquina mil veces mejor, n pasa de 20 datos a 20.000. A 2ⁿ le caben nueve más." },
        ]}
      />
    </AnimationFrame>
  )
}

const LEVELS = Math.log2(SPLIT_SIZE) + 1
const VERDICT: Record<SplitId, { order: string; title: string; note: string }> = {
  binaria: { order: "log n", title: "Una columna: todos los niveles cuestan lo mismo", note: "Solo se sigue por una mitad y cada paso es una comparación. El coste es el número de niveles." },
  maximo: { order: "n", title: "Ganan las hojas", note: "Hay dos mitades y juntarlas es barato. Cada fila cuesta el doble que la de arriba, y la última manda." },
  mezcla: { order: "n log n", title: "Empate", note: "Los trozos se parten, pero mezclarlos cuesta lo que miden. Cada fila suma n, y hay log n filas." },
  cara: { order: "n²", title: "Gana la raíz", note: "Si juntar dos mitades costara n², casi todo se iría en el primer paso. Partir más abajo apenas pesa." },
}
// El árbol de llamadas por niveles: el ancho de cada bloque es lo que cuesta.
export function SplitTree() {
  const [id, setId] = useState<SplitId>("mezcla")
  const clock = useClock(LEVELS, 5, LEVELS)
  const levels = splitLevels(SPLITS[id])
  const shown = levels.slice(0, Math.max(Math.ceil(clock.t - 1e-9), 1))
  return (
    <AnimationFrame title="¿En qué piso se va el tiempo?">
      <Choices<SplitId> label="Algoritmo" options={(Object.keys(SPLITS) as SplitId[]).map((value) => ({ value, text: SPLITS[value].text }))} value={id} onChange={setId} />
      <Plot x={[0, 1]} y={[0, 1]} axes={false} ratio={0.5} min={250} max={310} label={`${SPLITS[id].text}: coste de cada nivel, ${levels.map((level) => level.total).join(", ")}`}>
        {({ width, height }) => {
          const [left, right, top] = [62, 38, 24]
          const middle = left + (width - left - right) / 2
          const unit = (width - left - right - 12) / Math.max(SPLIT_SIZE, ...levels.map((level) => level.total))
          const step = (height - top) / LEVELS
          const tall = step * 0.56
          const y = (i: number) => top + i * step + 4
          const x = (i: number, node: number) => middle + unit * levels[i].each * (node + 0.5 - levels[i].nodes / 2)
          return (
            <>
              <text x={8} y={15} fontSize={12} className="fill-muted-foreground">Trozos</text>
              <text x={width - 8} y={15} textAnchor="end" fontSize={12} className="fill-muted-foreground">Coste</text>
              {shown.map((level, i) => {
                const part = i === 0 ? 1 : ease(Math.min(clock.t - i, 1))
                const now = i === 0 ? y(0) : y(i - 1) + (y(i) - y(i - 1)) * part
                const wide = level.each * unit
                return (
                  <g key={i} opacity={part}>
                    {i > 0 && Array.from({ length: level.nodes }, (_, node) => <line key={node} x1={x(i - 1, Math.floor(node / SPLITS[id].a))} y1={y(i - 1) + tall} x2={x(i, node)} y2={now} strokeWidth={1} className="stroke-foreground/30" />)}
                    {Array.from({ length: level.nodes }, (_, node) => <rect key={node} x={x(i, node) - wide / 2 + (wide > 5 ? 1 : 0.4)} y={now} width={Math.max(wide - (wide > 5 ? 2 : 0.8), 0.6)} height={tall} rx={Math.min(3, wide / 4)} className="fill-orange-500/70" />)}
                    <text x={8} y={now + tall / 2 + 4.5} fontSize={12} className="fill-foreground">{level.nodes} de {level.size}</text>
                    <text x={width - 8} y={now + tall / 2 + 4.5} textAnchor="end" fontSize={13} className="fill-foreground font-semibold tabular-nums">{level.total}</text>
                  </g>
                )
              })}
            </>
          )
        }}
      </Plot>
      <TimeControl clock={clock} play="Partir" label={() => `${SPLIT_SIZE} datos, ${shown.length} ${shown.length === 1 ? "nivel" : "niveles"}`} />
      <Readout items={[{ label: "Suma:", value: shown.reduce((sum, level) => sum + level.total, 0), tone: "moving" }, { label: "Orden:", value: VERDICT[id].order, tone: "exact" }]} />
      <StepNotes index={(Object.keys(SPLITS) as SplitId[]).indexOf(id)} steps={(Object.keys(SPLITS) as SplitId[]).map((key) => VERDICT[key])} />
    </AnimationFrame>
  )
}
