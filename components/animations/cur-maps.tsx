"use client"

import { useMemo, useState } from "react"
import { circleOn, flatArea, globe, inflation, mercatorLat, mercatorY, moveShape, PROJECTIONS, realArea, roundTriangle, shortWay, type Flat, type ProjectionId, type Spot } from "@/lib/animations/maps"
import { LAND, SHAPES } from "@/lib/animations/world"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, DragPoint, ease, format, Plot, Slider, useAnimation, type Scale } from "./plot"
import { Stats } from "./tec-diode"

const outline = (points: Flat[], { px, py }: Scale) => `${points.map(([x, y], i) => `${i ? "L" : "M"}${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join("")}Z`
const RAD = Math.PI / 180
const HOMES = { groenlandia: { text: "Groenlandia", at: [-41, 74] }, espana: { text: "España", at: [-3.5, 40] }, finlandia: { text: "Finlandia", at: [26, 64.5] }, madagascar: { text: "Madagascar", at: [46.7, -19.4] } } as const satisfies Record<keyof typeof SHAPES, { text: string; at: Spot }>
type ShapeId = keyof typeof SHAPES
const FLAT_LAND = LAND.map((ring) => ring.map(PROJECTIONS.mercator))

// Un país que se arrastra por un mapa de Mercator sin cambiar de tamaño en la esfera.
export function DragCountry() {
  const [id, setId] = useState<ShapeId>("groenlandia")
  const [at, setAt] = useState<Spot>([...HOMES.groenlandia.at])
  const shape = useMemo(() => moveShape(SHAPES[id], [...HOMES[id].at], at), [id, at])
  const times = inflation(shape)
  const near = Math.abs(at[1]) < 25
  return (
    <AnimationFrame title="Lleva un país a otro sitio">
      <Choices label="País" options={Object.entries(HOMES).map(([id, { text }]) => ({ id: id as ShapeId, text }))} value={id} onChange={(next) => { setId(next); setAt([...HOMES[next].at]) }} />
      <Plot x={[-3.2, 3.2]} y={[-1.35, 3]} ratio={4.35 / 6.4} min={0} max={520} axes={false} label={`Mapa del mundo con ${HOMES[id].text} movida`}>
        {(scale) => (
          <>
            <path d={FLAT_LAND.map((ring) => outline(ring, scale)).join("")} className="fill-foreground/15" />
            <line x1={0} x2={scale.width} y1={scale.py(0)} y2={scale.py(0)} strokeDasharray="4 4" className="stroke-foreground/30" />
            <text x={6} y={scale.py(0) - 5} fontSize={12} className="fill-muted-foreground">ecuador</text>
            <path d={outline(shape.map(PROJECTIONS.mercator), scale)} strokeWidth={1.5} strokeLinejoin="round" className="fill-orange-500/60 stroke-orange-600" />
            <DragPoint scale={scale} at={[at[0] * RAD, mercatorY(at[1])]} within={{ x: [-2.2, 2.2], y: [mercatorY(-50), mercatorY(75)] }} label={`Posición de ${HOMES[id].text}`} onMove={([x, y]) => setAt([x / RAD, mercatorLat(y)])} />
          </>
        )}
      </Plot>
      <Slider label={<>Latitud: <strong>{Math.round(Math.abs(at[1]))}°</strong> {at[1] >= 0 ? "norte" : "sur"}</>} value={Math.round(at[1])} range={[-50, 75]} step={1} onChange={(lat) => setAt([at[0], lat])} />
      <Stats items={[{ label: "Tamaño de verdad", value: `${format(realArea(SHAPES[id]) / 1e6, 1)} millones de km²` }, { label: "En el mapa se ve", value: `${format(times, 1)} veces mayor`, className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={near ? 1 : 0}
        steps={[
          { title: "Arrástralo hasta África", note: "El país no cambia: es el mismo trozo de esfera en otro sitio. Lo que cambia es cuánto lo estira el mapa ahí." },
          { title: "Este es su tamaño al lado de África", note: "En el ecuador el mapa no exagera. África mide 30 millones de km²: Groenlandia cabe en ella catorce veces." },
        ]}
      />
    </AnimationFrame>
  )
}

const VIEWS: { id: ProjectionId; text: string; title: string; note: string }[] = [
  { id: "mercator", text: "Mercator", title: "Conserva las formas", note: "Todos siguen siendo redondos, y una calle que gira en ángulo recto se ve recta. Pero cerca de los polos se hinchan sin límite." },
  { id: "areas", text: "Equal Earth", title: "Conserva los tamaños", note: "Todos ocupan lo mismo, pero los de los lados se aplastan y se tuercen." },
  { id: "cuadricula", text: "Cuadrícula", title: "No conserva ninguna de las dos cosas", note: "Es la más sencilla: longitud a lo ancho y latitud a lo alto. Los círculos se estiran a lo ancho y también crecen." },
]
const RINGS = [-45, 0, 45, 68].flatMap((lat) => [-150, -90, -30, 30, 90, 150].map((lon) => circleOn([lon, lat], 7)))
// Los mismos círculos de la esfera, en tres mapas.
export function CircleMaps() {
  const [id, setId] = useState<ProjectionId>("mercator")
  const [from, setFrom] = useState<ProjectionId>("mercator")
  const [t, setT] = useState(1)
  const { run } = useAnimation()
  const flat = (spot: Spot): Flat => {
    const [a, b] = [PROJECTIONS[from](spot), PROJECTIONS[id](spot)]
    return [a[0] + (b[0] - a[0]) * ease(t), a[1] + (b[1] - a[1]) * ease(t)]
  }
  // Junto al borde, un círculo que cruza al otro lado se dibuja sin partirlo.
  const whole = (ring: Spot[]) => ring.map(([lon, lat]): Spot => [ring[0][0] - lon > 180 ? lon + 360 : lon - ring[0][0] > 180 ? lon - 360 : lon, lat])
  const show = (next: ProjectionId) => {
    if (next === id) return
    setFrom(id)
    setId(next)
    setT(0)
    run(900, setT)
  }
  const sizes = RINGS.map((ring) => flatArea(whole(ring).map(PROJECTIONS[id])))
  const index = VIEWS.findIndex((view) => view.id === id)
  return (
    <AnimationFrame title="Los mismos círculos en tres mapas">
      <Choices label="Mapa" options={VIEWS.map(({ id, text }) => ({ id, text }))} value={id} onChange={show} />
      <Plot x={[-3.4, 3.4]} y={[-1.5, 3]} ratio={4.5 / 6.8} min={0} max={520} axes={false} label={`Mapa del mundo en ${VIEWS[index].text} con círculos iguales`}>
        {(scale) => (
          <>
            <path d={LAND.map((ring) => outline(ring.map(flat), scale)).join("")} className="fill-foreground/15" />
            <path d={RINGS.map((ring) => outline(whole(ring).map(flat), scale)).join("")} strokeWidth={1.5} className="fill-orange-500/30 stroke-orange-500" />
          </>
        )}
      </Plot>
      <Stats items={[{ label: "El mayor es", value: `${format(Math.max(...sizes) / Math.min(...sizes), 1)} veces el menor`, className: "text-orange-700 dark:text-orange-400" }, { label: "En la Tierra", value: "todos iguales" }]} />
      <StepNotes index={index} steps={VIEWS} />
    </AnimationFrame>
  )
}

const TILT = 18
// Un triángulo sobre la esfera: cuanto mayor es, más suman sus ángulos.
export function RoundTriangle() {
  const [side, setSide] = useState(30)
  const { corners, angle } = roundTriangle(side)
  const seen = (spots: Spot[], { px, py }: Scale) => {
    let pen = "M"
    return spots.map((spot) => { const { x, y, z } = globe(spot, TILT); if (z < 0) { pen = "M"; return "" } const command = `${pen}${px(x).toFixed(1)} ${py(y).toFixed(1)}`; pen = "L"; return command }).join("")
  }
  const span = (from: number, to: number, f: (value: number) => Spot) => Array.from({ length: 61 }, (_, i) => f(from + ((to - from) * i) / 60))
  const edges = corners.map((corner, i) => shortWay(corner, corners[(i + 1) % 3]))
  return (
    <AnimationFrame title="Un triángulo que no cabe en un papel">
      <div className="mx-auto w-full max-w-sm">
        <Plot x={[-1.06, 1.06]} y={[-1.06, 1.06]} ratio={1} min={0} max={400} axes={false} label={`Triángulo de ${side} grados de lado sobre una esfera`}>
          {(scale) => (
            <>
              <circle cx={scale.px(0)} cy={scale.py(0)} r={scale.px(1) - scale.px(0)} className="fill-blue-500/10 stroke-blue-500/60" />
              <path d={[-60, -30, 0, 30, 60].map((lat) => seen(span(-180, 180, (lon) => [lon, lat]), scale)).join("") + [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150, 180].map((lon) => seen(span(-90, 90, (lat) => [lon, lat]), scale)).join("")} fill="none" className="stroke-blue-500/25" />
              <path d={`${seen(edges.flat(), scale)}Z`} strokeWidth={2.5} strokeLinejoin="round" className="fill-orange-500/30 stroke-orange-500" />
              {corners.map((corner, i) => { const { x, y } = globe(corner, TILT); return <circle key={i} cx={scale.px(x)} cy={scale.py(y)} r={4.5} className="fill-orange-600" /> })}
            </>
          )}
        </Plot>
      </div>
      <Slider label={<>Lado: <strong>{Math.round(side * 111.2)} km</strong></>} value={side} range={[2, 90]} step={1} onChange={setSide} />
      <Stats items={[{ label: "Cada ángulo", value: `${format(angle, 1)}°`, className: "text-orange-700 dark:text-orange-400" }, { label: "Los tres suman", value: `${format(3 * angle, 1)}°` }, { label: "En un papel", value: "180°" }]} />
      <StepNotes
        index={side < 8 ? 0 : side < 86 ? 1 : 2}
        steps={[
          { title: "Pequeño, casi como en el papel", note: "Por eso el plano de una ciudad no engaña: de cerca, la Tierra es plana." },
          { title: "Suman más de 180 grados", note: "Los lados son los caminos más cortos sobre la esfera. Si se pudiera aplanar sin deformar, los ángulos sumarían 180." },
          { title: "Un triángulo con tres esquinas rectas", note: "Con lados de 10 000 km: del polo norte al ecuador, un cuarto de vuelta y otra vez al polo. En un papel no existe." },
        ]}
      />
    </AnimationFrame>
  )
}
