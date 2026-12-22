"use client"

import { useState } from "react"
import { RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { bestLine, COLUMNS, DATA, dot3, errorsOf, onFloor, reach, squares, view, type Line, type Vec, type Vec3 } from "@/lib/animations/matrices"
import { AnimationFrame } from "./animation-frame"
import { Arrow, DragPoint, ease, format, pathOf, Plot, Readout, Slider, useAnimation, type Range } from "./plot"

const POINTS: Vec[] = [[0, 0], [1, 2], [2, 1]]
const START: Line = { slope: 0.9, intercept: 0 }
const ENDS: Range = [-0.6, 2.6]
const X: Range = [-1, 3.6]
const Y: Range = [-1.1, 3]

// Suma de cuadrados dibujada: se mueven los puntos y la recta.
export function ErrorSquares() {
  const [points, setPoints] = useState(POINTS)
  const [line, setLine] = useState(START)
  const { run, running } = useAnimation()
  const best = bestLine(points)
  const [errors, least] = [errorsOf(points, line), squares(errorsOf(points, best))]
  const area = squares(errors)
  const at = (x: number) => line.slope * x + line.intercept
  const moveEnd = (index: 0 | 1) => ([, y]: Vec) => {
    const other = at(ENDS[1 - index])
    const slope = (index ? y - other : other - y) / (ENDS[1] - ENDS[0])
    setLine({ slope, intercept: y - slope * ENDS[index] })
  }
  const settle = () => run(900, (t) => setLine({ slope: line.slope + (best.slope - line.slope) * ease(t), intercept: line.intercept + (best.intercept - line.intercept) * ease(t) }))
  return (
    <AnimationFrame title="Haz pequeños los cuadrados">
      <div className="mx-auto max-w-xl">
        <Plot x={X} y={Y} ratio={4.1 / 4.6} min={100} max={999} label={`Los cuadrados suman ${format(area)}`}>
          {(scale) => (
            <>
              {points.map(([x, y], i) => {
                const side = Math.abs(errors[i])
                // El cuadrado se dibuja hacia el lado en el que no corta la recta.
                const right = errors[i] * line.slope <= 0
                return <rect key={i} x={scale.px(right ? x : x - side)} y={scale.py(Math.max(y, at(x)))} width={scale.px(side) - scale.px(0)} height={scale.py(0) - scale.py(side)} strokeWidth={1.5} className="fill-orange-500/30 stroke-orange-500" />
              })}
              <path d={pathOf(X.map((x) => ({ x, y: at(x) })), scale)} fill="none" strokeWidth={2.5} className="stroke-foreground" />
              {points.map((point, i) => (
                <DragPoint key={i} scale={scale} at={point} within={{ x: X, y: [-0.9, 2.8] }} axis="y" label={`Dato ${i + 1}`} className="fill-blue-500" onMove={(next) => setPoints(points.map((old, j) => (j === i ? next : old)))} />
              ))}
              {([0, 1] as const).map((i) => (
                <DragPoint key={i} scale={scale} at={[ENDS[i], at(ENDS[i])]} within={{ x: X, y: [-1, 2.9] }} axis="y" label={i ? "Extremo derecho de la recta" : "Extremo izquierdo de la recta"} onMove={moveEnd(i)} />
              ))}
            </>
          )}
        </Plot>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={running} onClick={settle}>La mejor recta</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={running} onClick={() => { setPoints(POINTS); setLine(START) }}><RotateCcw aria-hidden="true" />Volver a empezar</Button>
      </div>
      <Readout items={[{ label: "Área de tus cuadrados:", value: format(area), tone: area - least < 0.01 ? "ok" : "moving" }, { label: "La menor posible:", value: format(least), tone: "exact" }]} />
      <p className="text-sm text-muted-foreground">Los puntos azules son los datos, y suben y bajan. Los naranjas inclinan la recta.</p>
    </AnimationFrame>
  )
}

const FLOOR: Vec[] = [[-0.5, -1.3], [3.6, -1.3], [3.6, 2.1], [-0.5, 2.1]]
const PITCH = 0.42
const [B, C1, C2] = [DATA, ...COLUMNS].map(onFloor)
const flat = ([p, q]: Vec): Vec3 => [p, q, 0]
// Lo mismo en ℝ³: b, el plano de las columnas y el error, perpendicular cuando es el más corto.
export function ShadowOnPlane() {
  const [x, setX] = useState<Line>({ slope: 0.2, intercept: 1.2 })
  const [side, setSide] = useState(20)
  const { run, running } = useAnimation()
  const yaw = (side * Math.PI) / 180
  const see = (v: Vec3) => view(v, yaw, PITCH)
  const image = reach(x)
  const error = DATA.map((value, i) => value - image[i]) as Vec3
  const [one, two] = COLUMNS.map((column) => dot3(error, column))
  const straight = Math.abs(one) < 0.05 && Math.abs(two) < 0.05
  const [b, ax] = [see(B), see(onFloor(image))]
  const outline = FLOOR.map((corner) => see(flat(corner)))
  const grid = [0.25, 0.5, 0.75].flatMap((t) => [[0, 1, 3, 2], [1, 2, 0, 3]].map(([p, q, r, s]) => [p, r].map((from, k): Vec => { const to = [q, s][k]; return [outline[from][0] + (outline[to][0] - outline[from][0]) * t, outline[from][1] + (outline[to][1] - outline[from][1]) * t] })))
  const settle = () => run(1100, (t) => setX({ slope: x.slope + (0.5 - x.slope) * ease(t), intercept: x.intercept + (0.5 - x.intercept) * ease(t) }))
  const name = (at: Vec, [dx, dy]: Vec, text: string, className: string, scale: { px: (v: number) => number; py: (v: number) => number }) => (
    <text x={scale.px(at[0]) + dx} y={scale.py(at[1]) + dy} fontSize={15} textAnchor="middle" className={`italic ${className}`}>{text}</text>
  )
  return (
    <AnimationFrame title="La sombra de b">
      <div className="mx-auto max-w-2xl">
        <Plot x={[-1.9, 4.3]} y={[-1.5, 2.4]} ratio={3.9 / 6.2} min={100} max={999} label={`El error mide ${format(Math.sqrt(squares(error)))}${straight ? " y es perpendicular al plano" : ""}`}>
          {(scale) => (
            <>
              <rect x={0} y={0} width={scale.width} height={scale.height} className="fill-background" />
              <path d={`${pathOf(outline.map(([px, py]) => ({ x: px, y: py })), scale)}Z`} strokeWidth={1.5} className="fill-blue-500/12 stroke-blue-500/50" />
              <path d={grid.map((segment) => pathOf(segment.map(([px, py]) => ({ x: px, y: py })), scale)).join("")} fill="none" className="stroke-blue-500/25" />
              <Arrow scale={scale} from={see([0, 0, 0])} to={see(C1)} className="stroke-muted-foreground" width={2} />
              <Arrow scale={scale} from={see([0, 0, 0])} to={see(C2)} className="stroke-muted-foreground" width={2} />
              <Arrow scale={scale} from={see([0, 0, 0])} to={ax} className="stroke-orange-500" width={3} />
              <Arrow scale={scale} from={ax} to={b} className={straight ? "stroke-emerald-600 dark:stroke-emerald-400" : "stroke-red-500"} width={3} />
              <Arrow scale={scale} from={see([0, 0, 0])} to={b} className="stroke-blue-600 dark:stroke-blue-400" width={3} />
              {name(see(C1), [0, -9], "c₁", "fill-muted-foreground", scale)}
              {name(see(C2), [12, 14], "c₂", "fill-muted-foreground", scale)}
              {name(b, [-2, -10], "b", "fill-blue-700 dark:fill-blue-400", scale)}
              {name(ax, [4, 20], "Ax", "fill-orange-700 dark:fill-orange-400", scale)}
            </>
          )}
        </Plot>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Slider label={`Pendiente a₁ = ${format(x.slope)}`} value={x.slope} range={[-0.5, 1.5]} step={0.05} onChange={(slope) => setX({ ...x, slope })} />
        <Slider label={`Altura a₀ = ${format(x.intercept)}`} value={x.intercept} range={[-0.5, 1.5]} step={0.05} onChange={(intercept) => setX({ ...x, intercept })} />
        <Slider label="Dar la vuelta" value={side} range={[-40, 40]} step={1} onChange={setSide} />
      </div>
      <Button type="button" size="sm" className="cursor-pointer" disabled={running} onClick={settle}>Buscar la sombra</Button>
      <Readout items={[{ label: "Error e:", value: format(Math.sqrt(squares(error))), tone: straight ? "ok" : "bad" }, { label: "c₁·e =", value: format(one), tone: Math.abs(one) < 0.05 ? "ok" : "neutral" }, { label: "c₂·e =", value: format(two), tone: Math.abs(two) < 0.05 ? "ok" : "neutral" }]} />
      <p className="text-sm text-muted-foreground">Cuando los dos productos escalares valen 0, el error es perpendicular al plano. No hay otro más corto.</p>
    </AnimationFrame>
  )
}
