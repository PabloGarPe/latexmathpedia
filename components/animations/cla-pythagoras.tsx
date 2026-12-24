"use client"

import { useState } from "react"
import { fourTriangles, holes, LEGS, SIDE, squaresOnSides, type Point } from "@/lib/animations/classics"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { format, Plot, Slider, TimeControl, useClock, type Scale } from "./plot"
import { Stats } from "./tec-diode"

const outline = (points: Point[], { px, py }: Scale) => `M${points.map(([x, y]) => `${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join("L")}Z`
const middle = (points: Point[]): Point => [0, 1].map((k) => points.reduce((sum, point) => sum + point[k], 0) / points.length) as Point

function Tag({ scale, at: [x, y], children, className }: { scale: Scale; at: Point; children: string; className: string }) {
  return <text x={scale.px(x)} y={scale.py(y)} textAnchor="middle" dominantBaseline="central" fontSize={17} className={`font-semibold ${className}`}>{children}</text>
}

// Los mismos cuatro triángulos colocados de dos maneras: el hueco pasa de un cuadrado inclinado a dos rectos.
export function PythagorasSlide() {
  const [a, setA] = useState(3)
  const clock = useClock(1, 4)
  const { tilted, straight } = holes(a)
  const [start, finish] = [clock.t < 0.001, clock.t > 0.999]
  const b = SIDE - a
  return (
    <AnimationFrame title="Cuatro triángulos en una caja">
      <div className="mx-auto w-full max-w-sm">
        <Plot x={[-0.15, SIDE + 0.15]} y={[-0.15, SIDE + 0.15]} ratio={1} min={0} max={400} axes={false} label="Cuatro triángulos rectángulos iguales dentro de un cuadrado, y el hueco que dejan">
          {(scale) => (
            <>
              <path d={outline([[0, 0], [SIDE, 0], [SIDE, SIDE], [0, SIDE]], scale)} className="fill-orange-500/20 stroke-foreground/50" strokeWidth={1.5} />
              {fourTriangles(a, clock.t).map((triangle, i) => <path key={i} d={outline(triangle, scale)} className="fill-blue-200 stroke-blue-600 dark:fill-blue-900 dark:stroke-blue-400" strokeWidth={1.5} strokeLinejoin="round" />)}
              {start && <Tag scale={scale} at={middle(tilted)} className="fill-orange-700 dark:fill-orange-400">c²</Tag>}
              {finish && straight.map((square, i) => <Tag key={i} scale={scale} at={middle(square)} className="fill-orange-700 dark:fill-orange-400">{i === 0 ? "a²" : "b²"}</Tag>)}
            </>
          )}
        </Plot>
      </div>
      <TimeControl clock={clock} play="Recolocar" label={() => "Mover los triángulos"} />
      <Slider label={<>Forma del triángulo: a = {format(a, 1)}, b = {format(b, 1)}</>} value={a} range={[1.5, 5.5]} step={0.5} onChange={setA} />
      <Stats
        items={[
          { label: "Hueco inclinado, c²", value: format(a * a + b * b), className: "text-orange-700 dark:text-orange-400" },
          { label: "Dos huecos, a² + b²", value: `${format(a * a)} + ${format(b * b)}`, className: "text-orange-700 dark:text-orange-400" },
        ]}
      />
      <StepNotes
        index={start ? 0 : finish ? 2 : 1}
        steps={[
          { title: "El hueco es un cuadrado de lado c", note: "Cada uno de sus lados es la hipotenusa de un triángulo." },
          { title: "Los triángulos resbalan", note: "Ni giran ni cambian de tamaño, y la caja es la misma. Así que el hueco, en total, mide siempre igual." },
          { title: "✓ El mismo hueco, en dos trozos", note: "Un cuadrado de lado a y otro de lado b. Cambia la forma del triángulo y repite." },
        ]}
      />
    </AnimationFrame>
  )
}

// Con el ángulo recto los dos cuadrados pequeños suman el grande; con otro, no.
export function AngleSquares() {
  const [angle, setAngle] = useState(70)
  const { triangle, short, long, longArea } = squaresOnSides(angle)
  const sum = LEGS[0] ** 2 + LEGS[1] ** 2
  const right = angle === 90
  return (
    <AnimationFrame title="¿Y si el ángulo no es recto?">
      <div className="mx-auto w-full max-w-md">
        <Plot x={[-5.2, 9.8]} y={[-4.3, 8.7]} ratio={13 / 15} min={0} max={420} axes={false} label="Un triángulo con un cuadrado sobre cada lado">
          {(scale) => (
            <>
              {short.map((square, i) => <path key={i} d={outline(square, scale)} className="fill-blue-500/20 stroke-blue-600 dark:stroke-blue-400" strokeWidth={2} />)}
              <path d={outline(long, scale)} className="fill-orange-500/20 stroke-orange-500" strokeWidth={2} />
              <path d={outline(triangle, scale)} className={right ? "fill-emerald-500/30 stroke-foreground" : "fill-foreground/10 stroke-foreground"} strokeWidth={2.5} strokeLinejoin="round" />
              {short.map((square, i) => <Tag key={i} scale={scale} at={middle(square)} className="fill-blue-700 dark:fill-blue-400">{String(LEGS[i] ** 2)}</Tag>)}
              <Tag scale={scale} at={middle(long)} className="fill-orange-700 dark:fill-orange-400">{format(longArea, 1)}</Tag>
            </>
          )}
        </Plot>
      </div>
      <Slider label={<>Ángulo entre los lados 3 y 4: <strong>{angle}°</strong></>} value={angle} range={[40, 130]} step={1} onChange={setAngle} />
      <Stats
        items={[
          { label: "Los dos pequeños", value: `9 + 16 = ${sum}`, className: "text-blue-700 dark:text-blue-400" },
          { label: "El grande", value: format(longArea, 1), className: right ? "text-emerald-700 dark:text-emerald-400" : "text-orange-700 dark:text-orange-400" },
        ]}
      />
      <StepNotes
        index={right ? 1 : angle < 90 ? 0 : 2}
        steps={[
          { title: "Cerrado: el grande se queda corto", note: "Los extremos están más cerca, así que el tercer lado es menor." },
          { title: "✓ Con 90°, justo", note: "El tercer lado mide 5. Es el triángulo que usan en las obras para sacar una esquina recta." },
          { title: "Abierto: el grande se pasa", note: "Los extremos se separan y el tercer lado crece." },
        ]}
      />
    </AnimationFrame>
  )
}
