"use client"

import { useState } from "react"
import { apply, errorsAlong, iteration, jacobiRadius, length, powerSteps, shearing, solve, spinning, stepsPerDigit, withAxes, type System, type Vec } from "@/lib/animations/matrices"
import { svd } from "@/lib/tools/numeric/orthogonal"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Arrow, Choices, DragPoint, format, pathOf, Plot, Readout, Slider, TimeControl, useClock, type Range, type Scale } from "./plot"

const toPath = (points: Vec[], scale: Scale) => pathOf(points.map(([x, y]) => ({ x, y })), scale)
const between = (p: Vec, q: Vec, t: number): Vec => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]

const SYSTEMS: { id: string; text: string; system: System; start: Vec; title: string; note: string }[] = [
  { id: "escalera", text: "En escalera", system: { a: [[3, -2], [-2, 3]], b: [1, 1] }, start: [-1.6, -1.2], title: "Peldaño a peldaño hasta el corte", note: "Gauss-Seidel va en horizontal hasta la primera recta y en vertical hasta la segunda. Jacobi hace los dos movimientos desde el mismo punto, y por eso avanza menos." },
  { id: "espiral", text: "En espiral", system: { a: [[1, 1], [1, -2]], b: [2, 0] }, start: [-1, -0.6], title: "Dando vueltas, pero cada vez más cerca", note: "Es el sistema del ejemplo de los apuntes. Los dos rodean la solución, y cada vuelta es más pequeña que la anterior." },
  { id: "cambiado", text: "Con las ecuaciones cambiadas", system: { a: [[1, -2], [1, 1]], b: [0, 2] }, start: [1.1, 0.8], title: "El mismo sistema, y se escapa", note: "Son las mismas dos rectas, pero ahora se despeja x₁ de la otra. Cada paso aleja, por muy cerca que empieces." },
]
const X: Range = [-2.2, 4]
const Y: Range = [-1.9, 3]
const STEPS = 8
// Jacobi y Gauss-Seidel sobre dos rectas.
export function IterationStairs() {
  const [id, setId] = useState("escalera")
  const [starts, setStarts] = useState<Record<string, Vec>>({})
  const clock = useClock(STEPS, 9, 2)
  const index = SYSTEMS.findIndex((option) => option.id === id)
  const { system, start: initial } = SYSTEMS[index]
  const { a, b } = system
  const start = starts[id] ?? initial
  const exact = solve(system)
  const k = Math.min(Math.floor(clock.t + 1e-9), STEPS)
  const part = clock.t - k
  const both = (["jacobi", "gauss-seidel"] as const).map((method) => {
    const path = iteration(system, method, start, STEPS)
    const stairs = method === "gauss-seidel"
    const done = path.slice(0, k + 1).flatMap(({ x, corner }, i) => (stairs && i ? [corner, x] : [x]))
    const [from, to] = [path[k].x, path[Math.min(k + 1, STEPS)]]
    const at = !stairs ? between(from, to.x, part) : part < 0.5 ? between(from, to.corner, 2 * part) : between(to.corner, to.x, 2 * part - 1)
    return { method, stairs, points: [...done, ...(stairs && part >= 0.5 ? [to.corner] : []), at], at, gap: Math.hypot(path[k].x[0] - exact[0], path[k].x[1] - exact[1]) }
  })
  return (
    <AnimationFrame title="Dos maneras de acercarse">
      <Choices label="Sistema" options={SYSTEMS} value={id} onChange={setId} />
      <div className="grid gap-3 sm:grid-cols-2">
        {both.map(({ method, stairs, points, at, gap }) => (
          <Plot key={method} x={X} y={Y} ratio={0.8} min={190} max={360} label={`${stairs ? "Gauss-Seidel" : "Jacobi"} tras ${k} pasos, a ${format(gap)} de la solución`}>
            {(scale) => (
              <>
                {[0, 1].map((i) => <path key={i} d={pathOf(X.map((x) => ({ x, y: (b[i] - a[i][0] * x) / a[i][1] })), scale)} fill="none" strokeWidth={2} className={i ? "stroke-blue-500/40" : "stroke-blue-500"} />)}
                <path d={toPath(points, scale)} fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-orange-500" />
                <circle cx={scale.px(exact[0])} cy={scale.py(exact[1])} r={5} className="fill-blue-600 dark:fill-blue-400" />
                <circle cx={scale.px(at[0])} cy={scale.py(at[1])} r={6} strokeWidth={2} className="fill-orange-500 stroke-background" />
                <DragPoint scale={scale} at={start} within={{ x: [-2, 3.8], y: [-1.7, 2.7] }} label={`Punto de salida, ${stairs ? "Gauss-Seidel" : "Jacobi"}`} className="fill-foreground" onMove={(next) => setStarts({ ...starts, [id]: next })} />
                <text x={10} y={20} fontSize={14} strokeWidth={5} paintOrder="stroke" className="fill-foreground stroke-background font-medium">{stairs ? "Gauss-Seidel" : "Jacobi"}</text>
              </>
            )}
          </Plot>
        ))}
      </div>
      <TimeControl clock={clock} label={() => `Paso ${k}`} />
      <Readout items={[...both.map(({ stairs, gap }) => ({ label: `${stairs ? "Gauss-Seidel" : "Jacobi"}, a`, value: format(gap, 3), tone: "moving" as const })), { label: "ρ(B):", value: `${format(jacobiRadius(system))} y ${format(jacobiRadius(system) ** 2)}`, tone: jacobiRadius(system) < 1 ? "ok" : "bad" }]} />
      <StepNotes index={index} steps={SYSTEMS} />
    </AnimationFrame>
  )
}

const LAST = 20
const KINDS = [
  { id: "gira", text: "Gira", matrix: spinning, title: "Cada paso multiplica el error por ρ", note: "Con ρ = 0,5 se divide entre dos cada vez. Con 0,95 también llega, pero no lo verás en veinte pasos." },
  { id: "crece", text: "Primero crece", matrix: shearing, title: "Puede empeorar antes de mejorar", note: "Los primeros errores crecen aunque ρ sea menor que 1. A la larga manda ρ, y todos acaban en 0." },
]
const FIRST: Vec = [0.15, 1]
// e⁽ᵏ⁾ = Bᵏe⁽⁰⁾: el radio espectral dice si encoge y cómo de deprisa.
export function SpectralSpeed() {
  const [id, setId] = useState("gira")
  const [rho, setRho] = useState(0.8)
  const index = KINDS.findIndex((option) => option.id === id)
  const matrix = KINDS[index].matrix(rho)
  const errors = errorsAlong(matrix, FIRST, LAST)
  const sizes = errors.map(length)
  const steps = stepsPerDigit(rho)
  const [shrinks, tone] = [rho < 1, rho < 1 ? "fill-emerald-500" : "fill-red-500"]
  return (
    <AnimationFrame title="El radio espectral es la velocidad">
      <Choices label="Matriz de iteración" options={KINDS} value={id} onChange={setId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Plot x={[-2.2, 2.2]} y={[-1.6, 1.6]} ratio={0.73} min={190} max={320} label="Los errores sucesivos, como puntos que rodean o se acercan al origen">
          {(scale) => (
            <>
              <path d={toPath(errors, scale)} fill="none" strokeWidth={1.5} className="stroke-orange-500/50" />
              {errors.map(([x, y], k) => <circle key={k} cx={scale.px(x)} cy={scale.py(y)} r={k ? 4 : 6.5} className={k ? "fill-orange-500" : "fill-foreground"} />)}
              <circle cx={scale.px(0)} cy={scale.py(0)} r={4} className="fill-blue-600 dark:fill-blue-400" />
            </>
          )}
        </Plot>
        <Plot x={[0, LAST + 1]} y={[0, 2.4]} ratio={0.73} min={190} max={320} label={`Tamaño del error en ${LAST} pasos; el último es ${format(sizes[LAST])}`}>
          {(scale) => (
            <>
              {sizes.map((size, k) => <rect key={k} x={scale.px(k) + 1.5} width={Math.max(scale.px(1) - 3, 0)} y={Math.max(scale.py(size), 0)} height={scale.height - Math.max(scale.py(size), 0)} className={tone} />)}
              <text x={scale.width - 8} y={18} textAnchor="end" fontSize={13} className="fill-muted-foreground">tamaño del error en cada paso</text>
            </>
          )}
        </Plot>
      </div>
      <Slider label={`Radio espectral ρ(B) = ${format(rho)}`} value={rho} range={[0.3, 1.2]} step={0.05} onChange={(value) => setRho(Math.round(value * 100) / 100)} />
      <Readout items={[{ label: "Una cifra más cada", value: shrinks ? `${format(steps, 1)} pasos` : "nunca", tone: shrinks ? "ok" : "bad" }, { label: "‖B‖₂ =", value: format(svd(matrix).s[0]) }]} />
      <StepNotes index={index} steps={KINDS} />
    </AnimationFrame>
  )
}

const AXIS = 0.5
const TURNS = 8
const [V1, V2]: Vec[] = [[Math.cos(AXIS), Math.sin(AXIS)], [-Math.sin(AXIS), Math.cos(AXIS)]]
// Método de la potencia: multiplicar por A y volver a poner longitud 1.
export function PowerTurns() {
  const [second, setSecond] = useState(1.2)
  const [angle, setAngle] = useState(-0.95)
  const clock = useClock(TURNS, 9, 1.5)
  const a = withAxes(AXIS, second)
  const rows = powerSteps(a, [Math.cos(angle), Math.sin(angle)], TURNS)
  const k = Math.min(Math.floor(clock.t + 1e-9), TURNS)
  const part = clock.t - k
  const { x, image, estimate } = rows[k]
  const size = length(image)
  // Media fase para multiplicar por A y media para volver a la circunferencia.
  const now: Vec = part < 0.5 ? between(x, image, 2 * part) : between(image, [image[0] / size, image[1] / size], 2 * part - 1)
  const cosine = Math.min(Math.abs(x[0] * V1[0] + x[1] * V1[1]), 1)
  const away = (Math.acos(cosine) * 180) / Math.PI
  const stuck = cosine < 1e-6
  const place = ([px, py]: Vec) => {
    const next = Math.atan2(py, px)
    // Cerca de v₂ se pega a él, para poder ver qué pasa justo ahí.
    const off = Math.sin(next - AXIS - Math.PI / 2)
    setAngle(Math.abs(off) < 0.05 ? AXIS + (Math.cos(next - AXIS - Math.PI / 2) > 0 ? 1 : -1) * (Math.PI / 2) : next)
  }
  return (
    <AnimationFrame title="Multiplicar por A, una y otra vez">
      <div className="mx-auto max-w-xl">
        <Plot x={[-2.2, 2.2]} y={[-1.7, 1.7]} ratio={3.4 / 4.4} min={100} max={999} label={`Tras ${k} pasos el vector está a ${format(away, 1)} grados de la dirección dominante`}>
          {(scale) => (
            <>
              <circle cx={scale.px(0)} cy={scale.py(0)} r={scale.px(1) - scale.px(0)} fill="none" strokeDasharray="4 4" className="stroke-muted-foreground/70" />
              <path d={toPath([[-3 * V1[0], -3 * V1[1]], [3 * V1[0], 3 * V1[1]]], scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
              <path d={toPath([[-3 * V2[0], -3 * V2[1]], [3 * V2[0], 3 * V2[1]]], scale)} fill="none" strokeWidth={1.5} strokeDasharray="6 5" className="stroke-blue-500/60" />
              {rows.slice(0, k).map((row, i) => <Arrow key={i} scale={scale} from={[0, 0]} to={row.x} className="stroke-orange-500/30" width={2} />)}
              <Arrow scale={scale} from={[0, 0]} to={now} className="stroke-orange-600 dark:stroke-orange-400" width={3.5} />
              <DragPoint scale={scale} at={rows[0].x} within={{ x: [-2, 2], y: [-1.6, 1.6] }} label="Vector inicial" className="fill-foreground" onMove={place} />
              <text x={scale.px(1.75 * V1[0])} y={scale.py(1.75 * V1[1]) - 12} textAnchor="middle" fontSize={15} className="fill-blue-700 italic dark:fill-blue-400">v₁</text>
              <text x={scale.px(1.5 * V2[0]) + 16} y={scale.py(1.5 * V2[1]) + 4} textAnchor="middle" fontSize={15} className="fill-blue-700 italic dark:fill-blue-400">v₂</text>
            </>
          )}
        </Plot>
      </div>
      <TimeControl clock={clock} label={() => `Paso ${k}`} />
      <Slider label={`λ₁ = 2, λ₂ = ${format(second, 1)}`} value={second} range={[-1.8, 1.8]} step={0.1} onChange={(value) => setSecond(Math.round(value * 10) / 10)} />
      <Readout items={[{ label: "Le faltan", value: `${format(away, 1)}°`, tone: stuck ? "bad" : "moving" }, { label: "λ₁, según este paso:", value: format(estimate), tone: "exact" }]} />
      <p className="text-sm text-muted-foreground">El punto que se arrastra es el vector inicial. Ponlo justo sobre la línea discontinua y no se moverá de ahí: no tiene nada de v₁ que amplificar.</p>
    </AnimationFrame>
  )
}
