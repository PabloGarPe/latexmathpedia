"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { normals } from "@/lib/animations/inference"
import { chance, DIE, hits, inside, LAST, lastExit, manyExcess, meanSquare, SEQUENCES } from "@/lib/animations/probability"
import { normalPdf } from "@/lib/tools/stats/normal"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, DragPoint, format, pathOf, Plot, Readout, sample, Slider, TimeControl, useAnimation, useClock, type Range } from "./plot"

const [DRAWS, BIN, LIFT] = [2400, 0.25, 1.5]
const WIDE: Range = [-3.3, 3.3]
const EDGE = 3.25
// Con menos valores que estos, las barras se van llenando desde abajo.
const FULL = 120
// X arriba y −X abajo: dos campanas iguales con todos los valores cambiados de lado.
export function MirrorNormal() {
  const [count, setCount] = useState(8)
  const { run, stop, running } = useAnimation()
  const values = useMemo(() => normals(77, DRAWS + 40).filter((z) => Math.abs(z) < EDGE).slice(0, DRAWS), [])
  const seen = values.slice(0, count)
  const last = seen[count - 1]
  const bars = Array.from({ length: (2 * EDGE) / BIN }, (_, i) => seen.filter((value) => Math.floor((value + EDGE) / BIN) === i).length / Math.max(count, FULL) / BIN)
  return (
    <AnimationFrame title="Cada valor de X y su valor de −X">
      <Plot x={WIDE} y={[-1.12, 1.12]} ratio={0.62} min={280} max={400} label={`${count} valores; el último, X = ${format(last)}`}>
        {(scale) => {
          const curve = (side: number) => sample((x) => side * (0.3 + LIFT * normalPdf(0, 1, x)), WIDE)
          const wide = scale.px(BIN) - scale.px(0)
          return (
            <>
              {bars.map((height, i) => {
                const [left, tall] = [-EDGE + i * BIN, Math.min(height * LIFT, 0.8)]
                const long = scale.py(0) - scale.py(tall)
                return (
                  <g key={i}>
                    <rect x={scale.px(left) + 1} width={Math.max(wide - 2, 0)} y={scale.py(0.3 + tall)} height={long} className="fill-blue-500/40" />
                    <rect x={scale.px(-left - BIN) + 1} width={Math.max(wide - 2, 0)} y={scale.py(-0.3)} height={long} className="fill-orange-500/40" />
                  </g>
                )
              })}
              <rect x={0} width={scale.width} y={scale.py(0.3)} height={scale.py(-0.3) - scale.py(0.3)} className="fill-background" />
              {[1, -1].map((side) => <path key={side} d={pathOf(curve(side), scale)} fill="none" strokeWidth={2} className={side > 0 ? "stroke-blue-500" : "stroke-orange-500"} />)}
              {seen.slice(-10).map((value, i, shown) => {
                const now = i === shown.length - 1
                return (
                  <g key={count - shown.length + i} opacity={now ? 1 : 0.35}>
                    <line x1={scale.px(value)} x2={scale.px(-value)} y1={scale.py(0.3)} y2={scale.py(-0.3)} strokeWidth={now ? 2.5 : 1.2} className="stroke-foreground/70" />
                    <circle cx={scale.px(value)} cy={scale.py(0.3)} r={now ? 6 : 3.5} className="fill-blue-600" />
                    <circle cx={scale.px(-value)} cy={scale.py(-0.3)} r={now ? 6 : 3.5} className="fill-orange-600" />
                  </g>
                )
              })}
              <text x={10} y={20} fontSize={14} fontWeight={600} className="fill-blue-700 dark:fill-blue-400">X</text>
              <text x={10} y={scale.height - 10} fontSize={14} fontWeight={600} className="fill-orange-700 dark:fill-orange-400">−X</text>
            </>
          )
        }}
      </Plot>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={running || count >= DRAWS} onClick={() => setCount(count + 1)}>Sacar uno</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={running || count + 400 > DRAWS} onClick={() => run(1800, (t) => setCount(count + Math.round(400 * t)))}>400 más</Button>
        <Button type="button" size="sm" variant="ghost" className="cursor-pointer" onClick={() => { stop(); setCount(8) }}>Vaciar</Button>
      </div>
      <Readout items={[{ label: "X =", value: format(last), tone: "exact" }, { label: "−X =", value: format(-last), tone: "moving" }, { label: "Distancia entre los dos:", value: format(2 * Math.abs(last)), tone: "bad" }]} />
      <p className="text-sm text-muted-foreground">Las dos campanas se llenan igual. Pero cada raya une un valor con su pareja, y la mayoría de las veces están lejos.</p>
    </AnimationFrame>
  )
}

const KINDS = [["d", "En distribución"], ["p", "En probabilidad"], ["mc", "En media cuadrática"], ["cs", "Casi segura"]] as const
const OMEGAS: { x: Range; y: Range } = { x: [0, LAST + 1], y: [0.05, 0.97] }
// Cada columna es un n y cada altura, un resultado ω. Se pinta dónde Xₙ(ω) no es 0.
export function OmegaSweep() {
  const [id, setId] = useState<string>("barre")
  const [omega, setOmega] = useState(0.3)
  const clock = useClock(LAST, 6, 20)
  const n = Math.max(1, Math.round(clock.t))
  const index = SEQUENCES.findIndex((sequence) => sequence.id === id)
  const sequence = SEQUENCES[index]
  const blocks = Array.from({ length: n }, (_, i) => sequence.at(i + 1))
  const now = blocks[n - 1]
  const times = hits(sequence, omega, n)
  return (
    <AnimationFrame title="Todos los ω a la vez">
      <Choices<string> label="Sucesión" options={SEQUENCES} value={id} onChange={setId} />
      <div className="space-y-1">
        <p className="text-sm font-medium">Dónde Xₙ(ω) no es 0. Arrastra tu ω arriba y abajo</p>
        <Plot x={[-3, LAST + 1]} y={[-0.03, 1.03]} ratio={0.42} min={200} max={270} label={`Con n = ${n}, Xₙ no es 0 en un intervalo de longitud ${format(chance(now), 3)}`}>
          {(scale) => (
            <>
              <line x1={0} x2={scale.width} y1={scale.py(omega)} y2={scale.py(omega)} strokeWidth={2} className="stroke-blue-500" />
              {blocks.map((block, i) => (
                <rect
                  key={i}
                  x={scale.px(i + 0.55)}
                  width={Math.max(scale.px(0.9) - scale.px(0), 0)}
                  y={scale.py(block.to)}
                  height={Math.max(scale.py(block.from) - scale.py(block.to), 2)}
                  className={inside(block, omega) ? "fill-red-500" : i === n - 1 ? "fill-orange-500" : "fill-orange-500/45"}
                />
              ))}
              <DragPoint scale={scale} at={[-1.4, omega]} axis="y" within={OMEGAS} step={0.02} label="El resultado ω" className="fill-blue-600" onMove={([, y]) => setOmega(y)} />
            </>
          )}
        </Plot>
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium">Los valores Xₙ(ω) para tu ω</p>
        <Plot x={[-3, LAST + 1]} y={[-0.08 * sequence.top, sequence.top]} ratio={0.2} min={100} max={130} label={`Con tu ω, Xₙ ha dejado de ser 0 en ${times.length} ocasiones`}>
          {(scale) => (
            <>
              {blocks.map((block, i) => {
                const value = inside(block, omega) ? block.value : 0
                return (
                  <g key={i}>
                    {value > 0 && <line x1={scale.px(i + 1)} x2={scale.px(i + 1)} y1={scale.py(0)} y2={scale.py(value)} strokeWidth={2} className="stroke-red-500" />}
                    <circle cx={scale.px(i + 1)} cy={scale.py(value)} r={value > 0 ? 4 : 2} className={value > 0 ? "fill-red-500" : "fill-blue-500"} />
                  </g>
                )
              })}
            </>
          )}
        </Plot>
      </div>
      <TimeControl clock={clock} play="Avanzar n" label={() => `n = ${n}`} />
      <Readout items={[{ label: "P(Xₙ ≠ 0) =", value: format(chance(now), 3) }, { label: "E(Xₙ²) =", value: format(meanSquare(now)) }, { label: "Veces que tu ω se ha salido:", value: times.length, tone: "bad" }]} />
      <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        {KINDS.map(([kind, name]) => (
          <div key={kind} className={`rounded-md border px-3 py-2 ${sequence.holds[kind] ? "border-emerald-500/50 bg-emerald-500/10" : "border-red-500/50 bg-red-500/10"}`}>
            <dt>{name}</dt>
            <dd className={`font-semibold ${sequence.holds[kind] ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}`}>{sequence.holds[kind] ? "Va a 0" : "No va a 0"}</dd>
          </div>
        ))}
      </dl>
      <StepNotes
        index={index}
        steps={[
          { title: "Se cumplen las cuatro", note: "La zona pintada se encoge hacia abajo. Tu ω se queda fuera para siempre en cuanto 1/n es menor que él." },
          { title: "Pocas veces, pero a lo grande", note: "La zona es la misma y tu ω se queda igual de tranquilo. Pero cuando Xₙ no es 0 vale n, y la media de los cuadrados crece sin parar." },
          { title: "Ningún ω se libra", note: "En cada n la zona es pequeña, y cada vez más. Pero va dando vueltas, y a tu ω lo pilla una vez en cada vuelta. No se queda quieto nunca." },
        ]}
      />
    </AnimationFrame>
  )
}

const [PATHS, HORIZON] = [60, 1500]
const FATES = { out: "stroke-red-500/80", later: "stroke-orange-500/60", done: "stroke-emerald-500/50" }
// Sesenta medias a la vez y una banda: cuántas están fuera ahora y cuántas ya no se van a salir.
export function BandPaths() {
  const [epsilon, setEpsilon] = useState(0.2)
  const clock = useClock(HORIZON, 8, 120)
  const n = Math.max(1, Math.round(clock.t))
  const paths = useMemo(() => manyExcess(700, PATHS, HORIZON), [])
  const lasts = useMemo(() => paths.map((path) => lastExit(path, epsilon)), [paths, epsilon])
  const fate = (i: number) => (Math.abs(paths[i][n - 1]) / n > epsilon ? "out" : lasts[i] > n ? "later" : "done")
  const count = (kind: keyof typeof FATES) => paths.filter((_, i) => fate(i) === kind).length
  const curves = useMemo(() => paths.map((path) => path.flatMap((value, i) => ((i + 1) % 6 === 0 ? [{ x: i + 1, y: DIE.mu + value / (i + 1) }] : []))), [paths])
  return (
    <AnimationFrame title="Sesenta medias de un dado y una banda">
      <Plot x={[0, HORIZON]} y={[2.75, 4.25]} ratio={0.5} min={230} max={320} label={`Con n = ${n} hay ${count("out")} fuera de la banda`}>
        {(scale) => (
          <>
            <rect x={0} width={scale.width} y={scale.py(DIE.mu + epsilon)} height={scale.py(DIE.mu - epsilon) - scale.py(DIE.mu + epsilon)} className="fill-blue-500/15" />
            {curves.map((curve, i) => <path key={i} d={pathOf(curve, scale)} fill="none" strokeWidth={1.1} className={FATES[fate(i)]} />)}
            {[1, -1].map((side) => <line key={side} x1={0} x2={scale.width} y1={scale.py(DIE.mu + side * epsilon)} y2={scale.py(DIE.mu + side * epsilon)} strokeWidth={2} strokeDasharray="7 5" className="stroke-blue-600 dark:stroke-blue-400" />)}
            <line x1={scale.px(n)} x2={scale.px(n)} y1={0} y2={scale.height} strokeWidth={2} className="stroke-foreground/70" />
          </>
        )}
      </Plot>
      <TimeControl clock={clock} play="Avanzar n" label={() => `n = ${n}`} />
      <Slider label={`ε = ${format(epsilon)}`} value={epsilon} range={[0.1, 0.4]} step={0.05} onChange={setEpsilon} />
      <Readout items={[{ label: "Fuera ahora:", value: count("out"), tone: "bad" }, { label: "Dentro, pero volverán a salirse:", value: count("later"), tone: "moving" }, { label: "Ya no se salen:", value: count("done"), tone: "ok" }]} />
      <p className="text-sm text-muted-foreground">En probabilidad: en cada n, mirando solo la línea vertical, las rojas son cada vez menos. Casi segura: además, cada media acaba siendo verde. El dibujo llega hasta n = {HORIZON}, así que «ya no se salen» quiere decir hasta ahí.</p>
    </AnimationFrame>
  )
}
