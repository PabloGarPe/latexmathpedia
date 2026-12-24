"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { bestThrough, inCorner, lie, pointHeights, POINTS, QR_LEVELS, QR_SIZE, qrMatrix, qrParts, readQr, stickerCells, type QrLevel, type QrPart } from "@/lib/animations/secrets"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, Plot } from "./plot"
import { Stats } from "./tec-diode"

const LEVEL_CHOICES = QR_LEVELS.map(({ id, data }) => ({ id: id as QrLevel, text: `${100 - data} % de repuestos` }))
const CELLS = QR_SIZE ** 2
const cellPath = (cells: number[]) => cells.map((cell) => `M${cell % QR_SIZE} ${Math.floor(cell / QR_SIZE)}h1v1h-1z`).join("")
const darkCells = (matrix: boolean[][]) => matrix.flatMap((row, r) => row.flatMap((dark, c) => (dark ? [r * QR_SIZE + c] : [])))
// Sitios para la pegatina «al azar»: primero lejos de las esquinas.
const SPOTS = [[16, 20], [12, 14], [20, 14], [14, 28], [22, 20], [28, 14], [11, 21], [17, 10], [24, 26], [29, 21], [3, 14], [18, 3], [30, 30], [3, 3], [29, 3], [3, 29]].map(([row, column]) => row * QR_SIZE + column)

// Un QR de verdad con un lector de verdad: se van pegando pegatinas hasta que deja de leerse.
export function StickeredQr() {
  const [level, setLevel] = useState<QrLevel>("high")
  const [stickers, setStickers] = useState<number[]>([])
  const matrix = useMemo(() => qrMatrix(level), [level])
  const hidden = useMemo(() => new Set(stickers.flatMap(stickerCells)), [stickers])
  const read = useMemo(() => readQr(matrix, hidden), [matrix, hidden])
  const corner = [...hidden].some((cell) => inCorner(Math.floor(cell / QR_SIZE), cell % QR_SIZE))
  const add = (cell: number) => setStickers((list) => [...list, cell])
  return (
    <AnimationFrame title="¿Cuántas pegatinas aguanta?">
      <Choices label="Repuestos del código" options={LEVEL_CHOICES} value={level} onChange={setLevel} />
      <div className="mx-auto w-full max-w-xs rounded-lg bg-white p-4">
        <svg
          viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`}
          role="img"
          aria-label={`Código QR con ${stickers.length} pegatinas`}
          className="block w-full cursor-pointer"
          shapeRendering="crispEdges"
          onClick={(event) => {
            const box = event.currentTarget.getBoundingClientRect()
            const at = (value: number, length: number) => Math.min(Math.max(Math.floor((value / length) * QR_SIZE), 0), QR_SIZE - 1)
            add(at(event.clientY - box.top, box.height) * QR_SIZE + at(event.clientX - box.left, box.width))
          }}
        >
          <path d={cellPath(darkCells(matrix))} className="fill-black" />
          <path d={cellPath([...hidden])} className="fill-orange-400" />
        </svg>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" onClick={() => add(SPOTS[stickers.length % SPOTS.length])}>Pegar una</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setStickers(stickers.slice(0, -1))}>Quitar la última</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setStickers([])}>Limpiar</Button>
      </div>
      <Stats items={[{ label: "Tapado", value: `${Math.round((100 * hidden.size) / CELLS)} %` }, { label: "El lector", value: read ? "✓ lo lee" : "✗ no puede", className: read ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400" }]} />
      <StepNotes
        index={read ? (stickers.length === 0 ? 0 : 1) : corner ? 3 : 2}
        steps={[
          { title: "Un QR de verdad", note: "Lleva a este blog. Pulsa encima para pegarle una pegatina. La página lo intenta leer cada vez, con un lector como el del móvil." },
          { title: "✓ Le falta un trozo y se lee igual", note: "No adivina: lo que falta se calcula con lo que queda." },
          { title: "✗ Demasiado", note: "Ya no queda suficiente para calcular lo que falta. Con más repuestos habría aguantado más." },
          { title: "✗ Has tocado una esquina", note: "Los tres cuadrados de las esquinas no llevan mensaje: sirven para encontrar el código. Para eso no hay repuestos." },
        ]}
      />
    </AnimationFrame>
  )
}

const PARTS: { ids: QrPart[]; text: string; className: string; swatch: string; note: string }[] = [
  { ids: ["corner"], text: "Las esquinas", className: "fill-violet-600", swatch: "bg-violet-600", note: "Le dicen a la cámara dónde está el código y cómo está girado. Son tres para que se note cuál falta." },
  { ids: ["guide"], text: "Las guías", className: "fill-emerald-600", swatch: "bg-emerald-600", note: "Dos líneas a rayas para contar casillas y un cuadradito para enderezar la foto si está torcida." },
  { ids: ["format"], text: "Las instrucciones", className: "fill-red-600", swatch: "bg-red-600", note: "Cuántos repuestos hay y cómo está disfrazado el dibujo. Van dos veces, por si acaso." },
  { ids: ["data"], text: "El mensaje", className: "fill-blue-600", swatch: "bg-blue-600", note: "La dirección de la web, letra a letra, en zigzag desde abajo a la derecha." },
  { ids: ["spare"], text: "Los repuestos", className: "fill-orange-500", swatch: "bg-orange-500", note: "Números calculados a partir del mensaje. Si se pierde algo, con ellos se despeja lo que falta." },
]
// Las casillas del QR, pintadas según para qué sirven.
export function QrAnatomy() {
  const [level, setLevel] = useState<QrLevel>("high")
  const [part, setPart] = useState(4)
  const matrix = useMemo(() => qrMatrix(level), [level])
  const parts = useMemo(() => qrParts(level), [level])
  const dark = new Set(darkCells(matrix))
  return (
    <AnimationFrame title="Qué hay dentro de un QR">
      <Choices label="Repuestos del código" options={LEVEL_CHOICES} value={level} onChange={setLevel} />
      <div className="grid items-center gap-4 sm:grid-cols-2">
        <div className="mx-auto w-full max-w-xs rounded-lg bg-white p-4">
          <svg viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`} role="img" aria-label={`Código QR con ${PARTS[part].text.toLowerCase()} en color`} className="block w-full" shapeRendering="crispEdges">
            {PARTS.map(({ ids, text, className }, i) => {
              const cells = parts.flatMap((one, cell) => (ids.includes(one) ? [cell] : []))
              return (
                <g key={text}>
                  {i === part && <path d={cellPath(cells)} className={className} opacity={0.3} />}
                  <path d={cellPath(cells.filter((cell) => dark.has(cell)))} className={i === part ? className : "fill-neutral-300"} />
                </g>
              )
            })}
          </svg>
        </div>
        <div role="group" aria-label="Parte del código" className="grid gap-1.5">
          {PARTS.map(({ text, swatch, ids }, i) => (
            <button key={text} type="button" aria-pressed={i === part} onClick={() => setPart(i)} className={cn("flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring", i === part ? "border-foreground font-medium" : "border-border")}>
              <span aria-hidden="true" className={cn("size-3 shrink-0 rounded-sm", swatch)} />
              {text}
              <span className="ml-auto text-muted-foreground tabular-nums">{Math.round((100 * parts.filter((one) => ids.includes(one)).length) / CELLS)} %</span>
            </button>
          ))}
        </div>
      </div>
      <StepNotes index={part} steps={PARTS.map(({ text, note }) => ({ title: text, note }))} />
    </AnimationFrame>
  )
}

type Damage = "borrar" | "mentir"
const HEIGHTS = pointHeights([4, 6])
// Seis puntos de una recta: si se borran, bastan dos; si mienten, manda la recta en la que coinciden más.
export function SpareLine() {
  const [damage, setDamage] = useState<Damage>("borrar")
  const [hit, setHit] = useState<number[]>([])
  const points = HEIGHTS.map((height, i) => ({ i, y: hit.includes(i) && damage === "mentir" ? lie(height, i) : height })).filter(({ i }) => damage === "mentir" || !hit.includes(i))
  const found = bestThrough(points, damage === "borrar" ? 2 : 4)
  const toggle = (i: number) => setHit((list) => (list.includes(i) ? list.filter((one) => one !== i) : [...list, i]))
  return (
    <AnimationFrame title="Un mensaje de dos números y cuatro repuestos">
      <Choices label="Qué les pasa a los puntos" options={[{ id: "borrar", text: "Se borran" }, { id: "mentir", text: "Llegan cambiados" }]} value={damage} onChange={(next) => { setDamage(next); setHit([]) }} />
      <Plot x={[0.3, 6.7]} y={[-2, 21]} ratio={0.62} label="Seis puntos en línea recta, dos del mensaje y cuatro de repuesto" axes={false}>
        {(scale) => (
          <>
            <rect x={0} y={0} width={scale.px(2.5)} height={scale.height} className="fill-blue-500/10" />
            <text x={scale.px(1.4)} y={16} textAnchor="middle" fontSize={12} className="fill-blue-700 dark:fill-blue-400">mensaje</text>
            <text x={scale.px(3.5)} y={16} textAnchor="middle" fontSize={12} className="fill-muted-foreground">repuestos</text>
            {found && <line x1={0} x2={scale.width} y1={scale.py(found.from - 0.7 * found.slope)} y2={scale.py(found.from + 5.7 * found.slope)} strokeWidth={2} className="stroke-emerald-500" />}
            {HEIGHTS.map((height, i) => {
              const broken = hit.includes(i)
              const y = broken && damage === "mentir" ? lie(height, i) : height
              return (
                <g key={i} role="button" tabIndex={0} aria-pressed={broken} aria-label={`Punto ${i + 1}`} className="group cursor-pointer outline-none" onClick={() => toggle(i)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggle(i) } }}>
                  <rect x={scale.px(i + 0.6)} y={24} width={scale.px(1.4) - scale.px(0.6)} height={scale.height - 24} rx={6} fill="transparent" strokeWidth={2} className="stroke-transparent group-focus-visible:stroke-ring" />
                  <circle cx={scale.px(i + 1)} cy={scale.py(y)} r={7} strokeWidth={2} className={broken ? (damage === "borrar" ? "fill-none stroke-muted-foreground" : "fill-red-500 stroke-background") : "fill-blue-600 stroke-background dark:fill-blue-400"} strokeDasharray={broken && damage === "borrar" ? "3 3" : undefined} />
                  <text x={scale.px(i + 1)} y={scale.height - 8} textAnchor="middle" fontSize={13} className={broken ? "fill-red-700 dark:fill-red-400" : "fill-foreground"}>{broken && damage === "borrar" ? "?" : y}</text>
                </g>
              )
            })}
          </>
        )}
      </Plot>
      <Stats items={[{ label: damage === "borrar" ? "Borrados" : "Cambiados", value: `${hit.length} de ${POINTS}` }, { label: "Mensaje recuperado", value: found ? `${format(found.from, 0)} y ${format(found.from + found.slope, 0)}` : "no se sabe", className: found ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400" }]} />
      <StepNotes
        index={damage === "borrar" ? (found ? (hit.length ? 1 : 0) : 2) : found ? 3 : 4}
        steps={[
          { title: "Todos están en la misma recta", note: "El mensaje son los dos primeros números. Los otros cuatro se han calculado siguiendo la recta. Pulsa un punto para borrarlo." },
          { title: "✓ La recta sigue ahí", note: "Por dos puntos pasa una sola recta. Da igual cuáles queden: con ella se vuelven a leer los que faltan." },
          { title: "✗ Con uno solo no basta", note: "Por un punto pasan infinitas rectas. Se pueden perder cuatro de los seis, pero no cinco." },
          { title: hit.length ? "✓ Los que mienten se quedan solos" : "Ahora no se sabe cuál está mal", note: "Pulsa un punto para cambiarlo. Los que dicen la verdad coinciden en una recta, y quien miente se queda fuera." },
          { title: "✗ Demasiadas mentiras", note: "Ninguna recta tiene cuatro puntos encima. Saber cuál está mal cuesta el doble: con cuatro repuestos se arreglan dos cambios." },
        ]}
      />
    </AnimationFrame>
  )
}
