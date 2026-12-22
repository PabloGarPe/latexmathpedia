"use client"

import { useId, useState } from "react"
import { bend, light, patchPieces, project, repeats, surface, type SurfaceId, type Vec, type Vec3 } from "@/lib/animations/topology"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, DragPoint, format, Handle, pathOf, Plot, Readout, Slider, TimeControl, useClock, type Range, type Scale } from "./plot"

const HALF = 0.12
const ring = (from: number, to: number, count = 60) => Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count)

// Un segmento que se cierra, con un abierto alrededor de un punto y su preimagen en [0, 1].
export function CloseSegment() {
  const clock = useClock(1, 2.5)
  const [p, setP] = useState(0.95)
  const place = (s: number) => {
    const { along, toward } = bend(s - 0.5, clock.t, 3 + 1.2 * clock.t)
    return { x: along, y: -toward }
  }
  const closed = clock.t > 0.995
  // Los trozos de (p − ½·ancho, p + ½·ancho) que quedan en [0, 1], dando la vuelta.
  const parts = [0, -1, 1].map((k): Range => [Math.max(p + k - HALF, 0), Math.min(p + k + HALF, 1)]).filter(([low, high]) => low < high)
  const near = parts.length > 1
  return (
    <AnimationFrame title="Pegar los extremos de [0, 1]">
      <div className="mx-auto max-w-md">
        <Plot x={[-1.7, 1.7]} y={[-1, 1]} ratio={1 / 1.7} min={150} max={999} label={closed ? "El segmento, cerrado en circunferencia" : "El segmento, curvándose"}>
          {(scale) => (
            <>
              <path d={pathOf(ring(0, 1, 120).map(place), scale)} fill="none" strokeWidth={4} className="stroke-blue-600 dark:stroke-blue-400" />
              {parts.map(([low, high]) => <path key={low} d={pathOf(ring(low, high, 24).map(place), scale)} fill="none" strokeWidth={9} strokeOpacity={0.8} className="stroke-orange-500" />)}
              {[0, 1].map((s) => <circle key={s} cx={scale.px(place(s).x)} cy={scale.py(place(s).y)} r={5.5} strokeWidth={2} className="fill-emerald-500 stroke-background" />)}
            </>
          )}
        </Plot>
      </div>
      <TimeControl clock={clock} play="Cerrar" label={() => (closed ? "El 0 y el 1 son el mismo punto" : "El 0 y el 1 están separados")} />
      <Plot x={[-0.08, 1.08]} y={[-1, 1]} ratio={0.15} min={76} max={90} label={`En el segmento son ${parts.length} trozos`}>
        {(scale) => (
          <>
            <line x1={scale.px(0)} x2={scale.px(1)} y1={scale.py(0)} y2={scale.py(0)} strokeWidth={4} className="stroke-blue-600 dark:stroke-blue-400" />
            {parts.map(([low, high]) => (
              <g key={low}>
                <line x1={scale.px(low)} x2={scale.px(high)} y1={scale.py(0)} y2={scale.py(0)} strokeWidth={9} className="stroke-orange-500" />
                {[low, high].map((s) => s > 0 && s < 1 && <circle key={s} cx={scale.px(s)} cy={scale.py(0)} r={5} strokeWidth={2} className="fill-background stroke-orange-500" />)}
              </g>
            ))}
            {[0, 1].map((s) => (
              <g key={s}>
                <circle cx={scale.px(s)} cy={scale.py(0)} r={5.5} strokeWidth={2} className="fill-emerald-500 stroke-background" />
                <text x={scale.px(s)} y={scale.py(0) + 26} textAnchor="middle" fontSize={12} className="fill-muted-foreground">{s}</text>
              </g>
            ))}
            <Handle scale={scale} x={p} y={0} value={p} range={[0, 1]} step={0.02} label="Punto x" onMove={setP} />
          </>
        )}
      </Plot>
      <Readout items={[{ label: "x =", value: format(p), tone: "moving" }, { label: "Trozos en [0, 1]:", value: parts.length }]} />
      <StepNotes
        index={near ? 1 : 0}
        steps={[
          { title: "Lejos del pegado no cambia nada", note: "Un abierto alrededor de x es un intervalo, igual en el segmento que en la circunferencia." },
          { title: "Junto al pegado, hacen falta los dos lados", note: "En la circunferencia es un solo arco. En [0, 1] son dos trozos: uno pegado al 0 y otro pegado al 1." },
        ]}
      />
    </AnimationFrame>
  )
}

const FORMS: { id: SurfaceId; text: string; title: string; note: string }[] = [
  { id: "cilindro", text: "Cilindro", title: "Izquierda con derecha, a la misma altura", note: "Cada punto (0, y) se pega con (1, y). Quedan dos bordes, el de arriba y el de abajo." },
  { id: "mobius", text: "Banda de Möbius", title: "Izquierda con derecha, del revés", note: "Cada punto (0, y) se pega con (1, 1 − y): hay que dar media vuelta para que las flechas coincidan. Queda un solo borde." },
  { id: "toro", text: "Toro", title: "Izquierda con derecha y arriba con abajo", note: "Primero sale un tubo y luego se unen sus bocas. No queda ningún borde." },
]
const SIDES = "stroke-orange-500"
const CAPS = "stroke-emerald-500"
// Los lados que se pegan, con la flecha en el sentido en que se recorren.
const edges = (id: SurfaceId): { className: string; at: (s: number) => Vec }[] => [
  { className: SIDES, at: (s) => [-0.5, s] },
  { className: SIDES, at: (s) => [0.5, id === "mobius" ? -s : s] },
  ...(id === "toro" ? [-0.5, 0.5].map((v) => ({ className: CAPS, at: (s: number): Vec => [s, v] })) : []),
]
const GRID: Vec[] = Array.from({ length: 21 * 9 }, (_, i): Vec => [(i % 21) / 20 - 0.5, Math.floor(i / 21) / 8 - 0.5])
const RADIUS = 0.14
const TILT = 0.5
type Shape = { depth: number; d: string; kind: "face" | "edge" | "patch"; className?: string; shade?: number }

function SurfaceView({ id, t, yaw, patch, label }: { id: SurfaceId; t: number; yaw: number; patch?: Vec; label: string }) {
  const place = surface(id, t)
  const raw = ([u, v]: Vec) => project(place(u, v), yaw, TILT)
  // Centrada y del mayor tamaño que cabe en el dibujo, sin pasar del doble.
  const seen = GRID.map(raw)
  const [xs, ys] = [seen.map(([x]) => x), seen.map(([, y]) => y)]
  const [left, right, low, high] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const zoom = Math.min(2.4 / (right - left), 2.1 / (high - low), 2)
  const see = (at: Vec): Vec3 => {
    const [x, y, z] = raw(at)
    return [(x - (left + right) / 2) * zoom, (y - (low + high) / 2) * zoom, z * zoom]
  }
  return (
    <Plot x={[-1.35, 1.35]} y={[-1.2, 1.2]} ratio={2.4 / 2.7} min={100} max={999} label={label}>
      {(scale) => {
        const draw = (points: Vec3[], end = "") => pathOf(points.map(([x, y]) => ({ x, y })), scale) + end
        const depth = (points: Vec3[]) => points.reduce((sum, point) => sum + point[2], 0) / points.length
        const shapes: Shape[] = []
        // Menos caras en un dibujo pequeño, para que se mueva con soltura en el móvil.
        const [across, up] = scale.width < 420 ? [26, 10] : [40, 14]
        const face = (corners: Vec[], kind: "face" | "patch") => {
          const points = corners.map(see)
          shapes.push({ depth: depth(points) + (kind === "patch" ? 0.12 : 0), d: draw(points, "Z"), kind, shade: light(points) })
        }
        for (let i = 0; i < across; i++)
          for (let j = 0; j < up; j++) {
            const [u, v, du, dv] = [i / across - 0.5, j / up - 0.5, 1 / across, 1 / up]
            face([[u, v], [u + du, v], [u + du, v + dv], [u, v + dv]], "face")
          }
        for (const { className, at } of edges(id))
          for (let i = 0; i < 24; i++) {
            const points = [see(at(i / 24 - 0.5)), see(at((i + 1) / 24 - 0.5))]
            shapes.push({ depth: depth(points) + 0.15, d: draw(points), kind: "edge", className })
          }
        const spot = (r: number, k: number): Vec => [patch![0] + r * Math.cos((k * Math.PI) / 12), patch![1] + r * Math.sin((k * Math.PI) / 12)]
        if (patch)
          for (let k = 0; k < 24; k++)
            for (let r = 0; r < 3; r++) face([spot((RADIUS * r) / 3, k), spot((RADIUS * (r + 1)) / 3, k), spot((RADIUS * (r + 1)) / 3, k + 1), spot((RADIUS * r) / 3, k + 1)], "patch")
        shapes.sort((a, b) => a.depth - b.depth)
        return (
          <>
            {shapes.map(({ d, kind, className, shade = 0 }, i) => {
              if (kind === "edge") return <path key={i} d={d} fill="none" strokeWidth={4} strokeLinecap="round" className={className} />
              const color = kind === "face" ? `hsl(213 72% ${(42 + 34 * shade).toFixed(0)}%)` : `hsl(25 95% ${(44 + 16 * shade).toFixed(0)}%)`
              return <path key={i} d={d} fill={color} stroke={color} strokeWidth={0.7} />
            })}
            {t < 0.6 && edges(id).map(({ className, at }, i) => {
              const [[u, v], tip] = [at(-0.03), at(0.04)]
              const [du, dv] = u === tip[0] ? [0.045, 0] : [0, 0.045]
              return <path key={i} d={draw([[u + du, v + dv], tip, [u - du, v - dv]].map(([x, y]) => see([x, y])))} fill="none" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" className={className} />
            })}
            {patch && <path d={draw(Array.from({ length: 24 }, (_, k) => see(spot(RADIUS, k))), "Z")} fill="none" strokeDasharray="3 3" strokeWidth={1.5} className="stroke-orange-300" />}
          </>
        )
      }}
    </Plot>
  )
}

// Un cuadrado que se curva hasta pegar sus lados.
export function GlueSurface() {
  const [id, setId] = useState<SurfaceId>("cilindro")
  const [yaw, setYaw] = useState(25)
  const clock = useClock(1, 5)
  const index = FORMS.findIndex((form) => form.id === id)
  return (
    <AnimationFrame title="Un cuadrado y tres formas de pegarlo">
      <Choices label="Superficie" options={FORMS} value={id} onChange={(value) => { setId(value); clock.set(0) }} />
      <div className="mx-auto max-w-md">
        <SurfaceView id={id} t={clock.t} yaw={(yaw * Math.PI) / 180} label={`${FORMS[index].text}, pegado al ${format(100 * clock.t, 0)} %`} />
      </div>
      <TimeControl clock={clock} play="Pegar" label={() => (clock.t === 0 ? "Sin pegar" : clock.t > 0.995 ? "Pegado" : "Acercando los lados")} />
      <Slider label={`Girar: ${yaw}°`} value={yaw} range={[-180, 180]} step={1} onChange={setYaw} />
      <StepNotes index={index} steps={FORMS} />
    </AnimationFrame>
  )
}

const square: Range = [-0.62, 0.62]
// Una mancha en la superficie y los trozos de cuadrado de los que sale.
export function GluedPatch() {
  const [id, setId] = useState<SurfaceId>("cilindro")
  const [at, setAt] = useState<Vec>([0.44, 0.2])
  const clip = useId()
  const pieces = patchPieces(id, at, RADIUS)
  const arrow = (scale: Scale, { at: side }: { at: (s: number) => Vec }) => {
    const [tail, tip] = [side(-0.03), side(0.03)]
    const wide = Math.abs(tail[0] - tip[0]) > 0.01 ? [0, 0.035] : [0.035, 0]
    return pathOf([{ x: tail[0] + wide[0], y: tail[1] + wide[1] }, { x: tip[0], y: tip[1] }, { x: tail[0] - wide[0], y: tail[1] - wide[1] }], scale)
  }
  return (
    <AnimationFrame title="Una mancha sobre la costura">
      <Choices label="Superficie" options={FORMS} value={id} onChange={setId} />
      <div className="mx-auto grid max-w-2xl grid-cols-2 items-center gap-3">
        <Plot x={square} y={square} ratio={1} min={100} max={999} label={`Cuadrado sin pegar: la mancha son ${pieces} trozos`}>
          {(scale) => {
            const { px, py } = scale
            const side = px(0.5) - px(-0.5)
            return (
              <>
                <clipPath id={clip}><rect x={px(-0.5)} y={py(0.5)} width={side} height={side} /></clipPath>
                <rect x={px(-0.5)} y={py(0.5)} width={side} height={side} className="fill-blue-500/25 stroke-blue-600 dark:stroke-blue-400" />
                <g clipPath={`url(#${clip})`}>
                  {repeats(id, at).map(([u, v], i) => <circle key={i} cx={px(u)} cy={py(v)} r={RADIUS * side} className="fill-orange-500/75" />)}
                </g>
                {edges(id).map((edge, i) => <path key={i} d={pathOf([-0.5, 0.5].map((s) => ({ x: edge.at(s)[0], y: edge.at(s)[1] })), scale) + arrow(scale, edge)} fill="none" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className={edge.className} />)}
                <DragPoint scale={scale} at={at} within={{ x: [-0.5, 0.5], y: [-0.5, 0.5] }} step={0.04} label="Centro de la mancha" onMove={setAt} />
              </>
            )
          }}
        </Plot>
        <SurfaceView id={id} t={1} yaw={2 * Math.PI * (at[0] > 0 ? at[0] - 0.5 : at[0] + 0.5) + 0.3} patch={at} label={`${FORMS.find((form) => form.id === id)!.text} con la mancha entera`} />
      </div>
      <Readout items={[{ label: "En la superficie:", value: "1 mancha", tone: "moving" }, { label: "En el cuadrado:", value: pieces === 1 ? "1 trozo" : `${pieces} trozos` }]} />
      <StepNotes
        index={pieces === 1 ? 0 : 1}
        steps={[
          { title: "Por dentro no se nota", note: "Lejos de los lados que se pegan, la mancha es la misma antes y después." },
          { title: "Lo que se sale por un lado entra por el otro", note: "Para que la mancha sea un abierto de la superficie hacen falta todos sus trozos del cuadrado." },
        ]}
      />
    </AnimationFrame>
  )
}
