"use client"

import { useState } from "react"
import { FITTS_MS, HICK_MS, MENU, menuCost, type MenuPlace } from "@/lib/animations/people"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Slider } from "./plot"
import { Stats } from "./tec-diode"

const [MOST, LEAST] = [10, 2]
const [SMALL, BIG] = [16, 36]
// Lo que cuesta de más tardar en total: el peor menú posible marca el final de la barra.
const WORST = menuCost(MOST, SMALL, "arriba").total
const ms = (value: number) => `${Math.round(value)} ms`
// Hick y Fitts juntos en un menú: decidir depende de cuántas opciones hay; llegar, de dónde están y lo altas que son.
export function MenuCost() {
  const [place, setPlace] = useState<MenuPlace>("arriba")
  const [count, setCount] = useState(6)
  const [size, setSize] = useState(20)
  const { items, move, decide, total } = menuCost(count, size, place)
  const [cursor, left, width] = [180, 90, 180]
  const bottom = items[count - 1].y + size
  return (
    <AnimationFrame title="Un menú, en milisegundos">
      <Choices label="Dónde se abre" options={[{ id: "arriba", text: "Arriba de la pantalla" }, { id: "cursor", text: "Junto al cursor" }]} value={place} onChange={setPlace} />
      <Slider label={`${count} opciones`} value={count} range={[LEAST, MOST]} step={1} onChange={setCount} />
      <Slider label={`Alto de cada una: ${size} px`} value={size} range={[SMALL, BIG]} step={1} onChange={setSize} />
      <svg viewBox={`0 0 360 ${MENU.height + 10}`} className="mx-auto block w-full max-w-[21rem] rounded-lg border bg-muted/40" role="img" aria-label={`Menú de ${count} opciones ${place === "arriba" ? "arriba de la pantalla" : "junto al cursor"}`}>
        {items.map(({ y, move: cost }, i) => (
          <g key={i}>
            <rect x={left} y={y + 1} width={width} height={size - 2} rx={4} className="fill-background stroke-border" />
            <text x={left + 10} y={y + size / 2 + 4} fontSize={12} className="fill-foreground">Opción {i + 1}</text>
            <text x={left + width - 10} y={y + size / 2 + 4} textAnchor="end" fontSize={12} className="fill-orange-700 tabular-nums dark:fill-orange-400">{ms(cost)}</text>
          </g>
        ))}
        <path d={`M${cursor} ${MENU.cursor - 3}V${bottom + 3}`} strokeWidth={2} strokeDasharray="5 5" className="stroke-orange-500" />
        <path d={`M${cursor} ${MENU.cursor}l0 17 4 -4 3 7 3 -1.5 -3 -6.5 6 0z`} className="fill-foreground stroke-background" />
      </svg>
      <div className="flex h-6 overflow-hidden rounded border bg-background">
        <div style={{ width: `${(decide / WORST) * 100}%` }} className="bg-blue-500 transition-[width] duration-300 motion-reduce:transition-none" />
        <div style={{ width: `${(move / WORST) * 100}%` }} className="bg-orange-500 transition-[width] duration-300 motion-reduce:transition-none" />
      </div>
      <Stats items={[{ label: "Decidir (Hick)", value: ms(decide), className: "text-blue-700 dark:text-blue-400" }, { label: "Llegar (Fitts)", value: ms(move), className: "text-orange-700 dark:text-orange-400" }, { label: "En total", value: ms(total) }]} />
      <StepNotes
        index={place === "arriba" ? 0 : count > 7 ? 2 : 1}
        steps={[
          { title: "Lejos y con opciones finas", note: "Prueba a abrirlo junto al cursor. No hay menos que decidir, pero sí menos camino." },
          { title: "El mismo menú, más barato", note: `Con ${HICK_MS} ms por bit al decidir y ${FITTS_MS} al mover, como en los apuntes. Es la media si se usan todas por igual.` },
          { title: "Cada opción nueva cuesta un poco", note: "Un poco de decidir y un poco de camino. Las que más se usan, mejor las más cercanas." },
        ]}
      />
    </AnimationFrame>
  )
}
