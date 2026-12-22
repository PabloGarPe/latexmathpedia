"use client"

import { useMemo, useState } from "react"
import { DENSITIES, grains, piles, type Density } from "@/lib/animations/probability"
import { project, type Vec3 } from "@/lib/animations/topology"
import { normalPdf } from "@/lib/tools/stats/normal"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, ease, format, Handle, pathOf, Plot, Readout, sample, Slider, TimeControl, useClock, type Range } from "./plot"

const find = (id: string) => DENSITIES.find((density) => density.id === id)!
const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count)
const [YAW, TILT, TALL] = [0.5, 0.5, 0.62]

// La montaña en perspectiva, sin lo que queda delante del corte y = `at`.
function Mountain({ density, at }: { density: Density; at: number }) {
  const { x: wide, y: deep, edges, f, peak } = density
  const see = (x: number, y: number, z: number): Vec3 =>
    project([(x - wide[0]) / (wide[1] - wide[0]) - 0.5, (y - deep[0]) / (deep[1] - deep[0]) - 0.5, (z / peak) * TALL], YAW, TILT)
  const top = (u: number, y: number): Vec3 => {
    const [low, high] = edges(y)
    const x = low + (high - low) * u
    return see(x, y, f(x, y))
  }
  const floor = [0, 1].flatMap((side) => steps(12).map((v): Vec3 => { const y = deep[0] + (deep[1] - deep[0]) * (side ? 1 - v : v); return see(edges(y)[side], y, 0) }))
  const [low, high] = edges(at)
  const near = deep[0] + (deep[1] - deep[0]) * 0.12
  const names = [{ name: "x", spot: see((edges(deep[0])[0] + edges(deep[0])[1]) / 2, deep[0], 0), move: [0.02, -0.09] }, { name: "y", spot: see(edges(near)[1], near, 0), move: [0.045, -0.085] }].map(({ name, spot, move }) => ({ name, spot: [spot[0] + move[0], spot[1] + move[1]] }))
  return (
    <div className="mx-auto max-w-lg">
      <Plot x={[-0.74, 0.74]} y={[-0.46, 0.92]} axes={false} ratio={1.38 / 1.48} min={100} max={999} label={`${density.text}, cortada en y = ${format(at)}`}>
        {(scale) => {
          const draw = (points: Vec3[]) => `${pathOf(points.map(([x, y]) => ({ x, y })), scale)}Z`
          const count = scale.width < 420 ? 18 : 26
          const back = deep[1] - 1e-9
          const rows = steps(count).map((v) => back + (at - back) * v)
          const faces = rows.slice(1).flatMap((y, j) =>
            steps(count).slice(1).map((u, i) => {
              const right = 1 - (count - i - 1) / count
              const far = rows[j]
              const [middle, start, end] = [(y + far) / 2, ...edges((y + far) / 2)]
              const height = (f(start + (end - start) * (u - 0.5 / count), middle) / peak) ** 0.7
              return { d: draw([top(right - 1 / count, far), top(right, far), top(right, y), top(right - 1 / count, y)]), height }
            }).reverse(),
          )
          const section = steps(60).map((u) => top(u, at))
          return (
            <>
              <path d={draw(floor)} strokeDasharray="5 4" strokeWidth={1.5} className="fill-foreground/5 stroke-foreground/40" />
              {at < back && faces.map(({ d, height }, i) => <path key={i} d={d} fill={`hsl(213 80% ${(34 + 38 * height).toFixed(0)}%)`} stroke={`hsl(213 80% ${(28 + 38 * height).toFixed(0)}%)`} strokeWidth={0.6} />)}
              <path d={draw([see(low, at, 0), ...section, see(high, at, 0)])} strokeWidth={2} strokeLinejoin="round" className="fill-orange-500/85 stroke-orange-700 dark:stroke-orange-300" />
              {names.map(({ name, spot: [x, y] }) => <text key={name} x={scale.px(x)} y={scale.py(y)} textAnchor="middle" fontSize={14} className="fill-muted-foreground italic">{name}</text>)}
            </>
          )
        }}
      </Plot>
    </div>
  )
}

const TOPS = { campana: 0.6, triangulo: 2.8, rampa: 4.3 }
// Un corte que se mueve: su forma es la condicionada y su área, la marginal.
export function MountainCut() {
  const [id, setId] = useState<string>("campana")
  const density = find(id)
  const [y, setY] = useState(density.start)
  const { edges, f, f2, x: wide, cut } = density
  const area = f2(y)
  const curve = (by: number) => {
    const [low, high] = edges(y)
    return [{ x: low, y: 0 }, ...sample((x) => f(x, y) / by, [low + 1e-9, high - 1e-9], 90), { x: high, y: 0 }]
  }
  const [margin, tall] = [(wide[1] - wide[0]) * 0.04, Math.max(...sample(f2, density.y).map((point) => point.y)) * 1.15]
  const index = DENSITIES.indexOf(density)
  return (
    <AnimationFrame title="Corta la montaña">
      <Choices label="Densidad conjunta" options={DENSITIES} value={density.id} onChange={(value) => { setId(value); setY(find(value).start) }} />
      <Mountain density={density} at={y} />
      <Slider label={`Corte en y = ${format(y)}`} value={y} range={cut} step={0.05} onChange={setY} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium">El corte (a rayas, con área 1)</p>
          <Plot x={[wide[0] - margin, wide[1] + margin]} y={[0, TOPS[density.id]]} ratio={0.55} min={150} max={190} label="Corte y densidad condicionada">
            {(scale) => (
              <>
                <path d={pathOf(curve(1), scale)} strokeWidth={2} className="fill-orange-500/40 stroke-orange-500" />
                <path d={pathOf(curve(area), scale)} fill="none" strokeWidth={2.5} strokeDasharray="6 4" className="stroke-blue-500" />
              </>
            )}
          </Plot>
        </div>
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium">El área de cada corte: f₂(y)</p>
          <Plot x={density.y} y={[0, tall]} ratio={0.55} min={150} max={190} label={`Marginal de Y; en y = ${format(y)} vale ${format(area)}`}>
            {(scale) => (
              <>
                <path d={pathOf(sample(f2, density.y), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
                <line x1={scale.px(y)} x2={scale.px(y)} y1={scale.py(0)} y2={scale.py(area)} strokeWidth={3} className="stroke-orange-500" />
                <circle cx={scale.px(y)} cy={scale.py(area)} r={6} className="fill-orange-500" />
              </>
            )}
          </Plot>
        </div>
      </div>
      <Readout items={[{ label: "Área del corte, f₂(y) =", value: format(area), tone: "moving" }]} />
      <StepNotes
        index={index}
        steps={[
          { title: "El corte se mueve con y", note: "Al subir y, el centro del corte se va hacia la derecha: saber lo que vale Y te dice algo de X. Son dependientes." },
          { title: "El corte se estrecha", note: "La altura es siempre 1, pero cada vez queda menos sitio. Sabiendo y, la x está repartida por igual en lo que queda." },
          { title: "El corte crece, pero no cambia de forma", note: "La curva a rayas no se mueve: con área 1, todos los cortes son iguales. Saber y no dice nada de x, así que son independientes." },
        ]}
      />
    </AnimationFrame>
  )
}

const [GRAINS, BINS, LEVEL] = [420, 24, 0.0185]
const SEEDS = { campana: 21, triangulo: 48, rampa: 5 }
const WALLS = [{ id: "x", text: "Contra el eje x" }, { id: "y", text: "Contra el eje y" }]
// Los granos de la montaña, vistos desde arriba, se empujan contra un eje y se amontonan.
export function PushToWall() {
  const [id, setId] = useState<string>("campana")
  const [wall, setWall] = useState("x")
  const clock = useClock(1, 2.4)
  const density = find(id)
  const { x: wide, y: deep, f1, f2 } = density
  const dots = useMemo(() => {
    const points = grains(density.id, SEEDS[density.id], GRAINS)
    const place = (axis: 0 | 1, range: Range) => piles(points.map((point) => point[axis]), range, BINS)
    const [onX, onY] = [place(0, wide), place(1, deep)]
    const unit = (value: number, [low, high]: Range) => (value - low) / (high - low)
    return points.map(([x, y], i) => ({ at: [unit(x, wide), unit(y, deep)], x: onX[i], y: onY[i] })).filter((dot) => dot.x.bin >= 0 && dot.y.bin >= 0)
  }, [density, wide, deep])
  const t = ease(clock.t)
  const tall = (value: number, [low, high]: Range) => ((value * (high - low)) / BINS) * GRAINS * LEVEL
  return (
    <AnimationFrame title="Empuja todo contra un eje">
      <Choices label="Densidad conjunta" options={DENSITIES} value={density.id} onChange={setId} />
      <Choices label="Eje" options={WALLS} value={wall} onChange={setWall} />
      <div className="mx-auto max-w-md">
        <Plot x={[-0.03, 1.03]} y={[-0.03, 1.03]} ratio={1} min={100} max={999} label={wall === "x" ? "Granos que caen sobre el eje x" : "Granos que van al eje y"}>
          {(scale) => (
            <>
              {dots.map(({ at, ...sites }, i) => {
                const { bin, level } = wall === "x" ? sites.x : sites.y
                const [along, up] = [(bin + 0.5) / BINS, (level + 0.5) * LEVEL]
                const [x, y] = wall === "x" ? [along, up] : [up, along]
                return <circle key={i} cx={scale.px(at[0] + (x - at[0]) * t).toFixed(1)} cy={scale.py(at[1] + (y - at[1]) * t).toFixed(1)} r={2.6} className="fill-orange-500/80" />
              })}
              <path
                d={pathOf(wall === "x" ? sample((u) => tall(f1(wide[0] + u * (wide[1] - wide[0])), wide), [0, 1]) : sample((u) => tall(f2(deep[0] + u * (deep[1] - deep[0])), deep), [0, 1]).map(({ x, y }) => ({ x: y, y: x })), scale)}
                fill="none"
                strokeWidth={2.5}
                opacity={Math.max(0, clock.t * 2 - 1)}
                className="stroke-blue-500"
              />
            </>
          )}
        </Plot>
      </div>
      <TimeControl clock={clock} play="Empujar" label={() => (clock.t < 0.01 ? "La montaña, desde arriba" : clock.t > 0.99 ? "La marginal" : "Empujando")} />
      <p className="text-sm text-muted-foreground">Hay más granos donde la montaña es más alta. Al empujarlos se pierde una de las dos coordenadas, y lo que se amontona es la distribución de la otra. En azul, la marginal exacta.</p>
    </AnimationFrame>
  )
}

const FIELD: Range = [-3.2, 3.2]
const RINGS = [2.45, 1.79, 1.18, 0.67]
const LOUD = 1.25
// La normal de dos dimensiones desde arriba, con ρ en un deslizador y un corte vertical que se arrastra.
export function CorrelationTilt() {
  const [rho, setRho] = useState(0.8)
  const [x, setX] = useState(1.2)
  const noise = useMemo(() => grains("campana", 21, 160), [])
  const narrow = Math.sqrt(1 - rho * rho)
  // Los granos salen con ρ = 0,6: se recupera su parte independiente y se vuelven a mezclar.
  const dots = noise.map(([a, b]) => [a, rho * a + (narrow * (b - 0.6 * a)) / 0.8])
  const bell = (mean: number, sd: number, base: number) => sample((y) => normalPdf(mean, sd, y), FIELD).map((point) => ({ x: base + LOUD * point.y, y: point.x }))
  const index = Math.abs(rho) < 0.05 ? 0 : Math.abs(rho) < 0.9 ? 1 : 2
  return (
    <AnimationFrame title="La normal de dos variables, vista desde arriba">
      <Slider label={`ρ = ${format(rho)}`} value={rho} range={[-0.95, 0.95]} step={0.05} onChange={setRho} />
      <div className="mx-auto max-w-md">
        <Plot x={FIELD} y={FIELD} ratio={1} min={100} max={999} xName="x" yName="y" label={`Normal con ρ = ${format(rho)}; con x = ${format(x)}, la media de Y es ${format(rho * x)}`}>
          {(scale) => (
            <>
              {RINGS.map((r) => (
                <path key={r} d={`${pathOf(Array.from({ length: 72 }, (_, k) => { const a = (k * Math.PI) / 36; return { x: r * Math.cos(a), y: r * (rho * Math.cos(a) + narrow * Math.sin(a)) } }), scale)}Z`} strokeWidth={1.5} className="fill-blue-500/15 stroke-blue-500/60" />
              ))}
              {dots.map(([a, b], i) => <circle key={i} cx={scale.px(a).toFixed(1)} cy={scale.py(b).toFixed(1)} r={2} className="fill-foreground/45" />)}
              <path d={pathOf(bell(0, 1, FIELD[0]), scale)} strokeWidth={2} className="fill-blue-500/25 stroke-blue-600 dark:stroke-blue-400" />
              <line x1={scale.px(x)} x2={scale.px(x)} y1={0} y2={scale.height} strokeWidth={2} className="stroke-orange-500" />
              <path d={pathOf(bell(rho * x, narrow, x), scale)} strokeWidth={2.5} className="fill-orange-500/35 stroke-orange-500" />
              <Handle scale={scale} x={x} y={-2.95} value={x} range={[-2, 1.6]} step={0.1} label="Valor de x que se conoce" onMove={setX} />
            </>
          )}
        </Plot>
      </div>
      <Readout items={[{ label: "Sabiendo que x =", value: format(x), tone: "moving" }, { label: "Y tiene media", value: format(rho * x) }, { label: "y desviación", value: format(narrow) }]} />
      <StepNotes
        index={index}
        steps={[
          { title: "Sin correlación, la montaña es redonda", note: "Arrastra la línea: la campana naranja no se mueve. Saber x no cambia nada de Y." },
          { title: "Con correlación, se estira en diagonal", note: "Arrastra la línea: la campana naranja sube o baja con ella, y es más estrecha que la azul de la izquierda. Saber x ayuda a adivinar Y." },
          { title: "Casi una recta", note: "Si sabes x, casi sabes y. Fíjate en la campana azul de la izquierda, la de Y sola: no se ha movido en ningún momento." },
        ]}
      />
    </AnimationFrame>
  )
}
