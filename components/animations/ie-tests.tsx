"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { byRatio, CELLS, cutFor, spend, typeOne, typeTwo } from "@/lib/animations/inference"
import { normalPdf, normalRange } from "@/lib/tools/stats/normal"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, ease, format, Handle, pathOf, Plot, Readout, sample, Slider, useAnimation, type Range, type Scale } from "./plot"

const percent = (value: number) => `${format(value * 100, 1)} %`
const under = (f: (x: number) => number, [from, to]: Range, scale: Scale) => (to > from ? `${pathOf([{ x: from, y: 0 }, ...sample(f, [from, to]), { x: to, y: 0 }], scale)}Z` : "")
const SPAN: Range = [-2.4, 4.4]

// Las dos campanas y la raya que decide: lo que se gana por un lado se pierde por el otro.
export function TwoBells() {
  const [cut, setCut] = useState(0.5)
  const [n, setN] = useState(1)
  const [mu, setMu] = useState(1)
  const { run, stop } = useAnimation()
  const shape = (center: number) => (x: number) => Math.exp((-n * (x - center) ** 2) / 2)
  const [first, second] = [typeOne(cut, n), typeTwo(cut, n, mu)]
  return (
    <AnimationFrame title="Arrastra la raya que decide">
      <Plot x={SPAN} y={[-0.16, 1.28]} ratio={0.45} min={220} max={290} label={`Error de tipo I ${percent(first)}, error de tipo II ${percent(second)}, potencia ${percent(1 - second)}`}>
        {(scale) => (
          <>
            <path d={under(shape(mu), [cut, SPAN[1]], scale)} className="fill-emerald-500/15" />
            <path d={under(shape(mu), [SPAN[0], cut], scale)} className="fill-orange-500/45" />
            <path d={under(shape(0), [cut, SPAN[1]], scale)} className="fill-red-500/55" />
            <path d={pathOf(sample(shape(0), SPAN, 300), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
            <path d={pathOf(sample(shape(mu), SPAN, 300), scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
            <text x={10} y={20} fontSize={13} className="fill-blue-700 dark:fill-blue-400">si H₀: μ = 0</text>
            <text x={scale.width - 10} y={20} textAnchor="end" fontSize={13} className="fill-orange-700 dark:fill-orange-400">si H₁: μ = {format(mu, 1)}</text>
            <line x1={scale.px(cut)} x2={scale.px(cut)} y1={scale.py(1.18)} y2={scale.py(0)} strokeWidth={3} className="stroke-foreground" />
            <text x={scale.px(cut) + 14} y={scale.height - 6} fontSize={12} className="fill-muted-foreground">rechazo →</text>
            <text x={scale.px(cut) - 14} y={scale.height - 6} textAnchor="end" fontSize={12} className="fill-muted-foreground">← no rechazo</text>
            <Handle scale={scale} x={cut} y={0} value={cut} range={[-1.5, 3.5]} label="Raya que decide" className="fill-foreground" onMove={(value) => { stop(); setCut(value) }} />
          </>
        )}
      </Plot>
      <Button type="button" size="sm" className="cursor-pointer" onClick={() => { const from = cut; run(700, (t) => setCut(from + (cutFor(0.05, n) - from) * ease(t))) }}>
        Dejar el error de tipo I en el 5 %
      </Button>
      <Readout items={[{ label: "Error de tipo I (rojo):", value: percent(first), tone: "bad" }, { label: "Error de tipo II (naranja):", value: percent(second), tone: "moving" }, { label: "Potencia (verde):", value: percent(1 - second), tone: "ok" }]} />
      <Slider label={`Tamaño de la muestra: n = ${n}`} value={n} range={[1, 16]} step={1} onChange={setN} />
      <Slider label={`Lo distinta que es H₁: μ = ${format(mu, 1)}`} value={mu} range={[0.3, 2.5]} step={0.1} onChange={setMu} />
    </AnimationFrame>
  )
}

const SIDES = [{ id: "uno", text: "H₁: μ > 5" }, { id: "dos", text: "H₁: μ ≠ 5" }]
const [CENTER, SE] = [5, 0.2]
const WINDOW: Range = [4.15, 5.85]
// El ejemplo de los apuntes: n = 25, σ = 1 y una media observada de 5,4.
export function PValueArea() {
  const [side, setSide] = useState("uno")
  const [observed, setObserved] = useState(5.4)
  const two = side === "dos"
  const z = (observed - CENTER) / SE
  const p = two ? 2 * normalRange(0, 1, Math.abs(z), Infinity) : normalRange(0, 1, z, Infinity)
  const cut = CENTER + (two ? cutFor(0.025, 25) : cutFor(0.05, 25))
  const bell = (x: number) => normalPdf(CENTER, SE, x) / normalPdf(CENTER, SE, CENTER)
  const far = Math.abs(observed - CENTER)
  const rejects = p < 0.05
  return (
    <AnimationFrame title="Arrastra la media que has observado">
      <Choices label="Hipótesis alternativa" options={SIDES} value={side} onChange={setSide} />
      <Plot x={WINDOW} y={[-0.2, 1.12]} ratio={0.4} min={200} max={260} label={`Media observada ${format(observed)}, p-valor ${format(p, 4)}`}>
        {(scale) => (
          <>
            <path d={under(bell, [two ? CENTER + far : observed, WINDOW[1]], scale)} className="fill-orange-500/50" />
            {two && <path d={under(bell, [WINDOW[0], CENTER - far], scale)} className="fill-orange-500/50" />}
            <path d={pathOf(sample(bell, WINDOW, 240), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
            <path d={`M${scale.px(cut)} ${scale.py(0)}H${scale.width}${two ? `M0 ${scale.py(0)}H${scale.px(2 * CENTER - cut)}` : ""}`} strokeWidth={6} className="stroke-red-500" />
            {[4.5, 5, 5.5].map((value) => <text key={value} x={scale.px(value)} y={scale.py(0) + 24} textAnchor="middle" fontSize={12} className="fill-muted-foreground">{format(value, 1)}</text>)}
            <line x1={scale.px(observed)} x2={scale.px(observed)} y1={scale.py(0)} y2={scale.py(Math.max(bell(observed), 0.3))} strokeWidth={2.5} className="stroke-orange-500" />
            <Handle scale={scale} x={observed} y={0} value={observed} range={[4.25, 5.75]} step={0.01} label="Media observada" onMove={setObserved} />
          </>
        )}
      </Plot>
      <Readout items={[{ label: "Media observada:", value: format(observed) }, { label: "z =", value: format(z) }, { label: "p-valor (naranja):", value: p < 0.0001 ? "< 0,0001" : format(p, 4), tone: rejects ? "bad" : "moving" }]} />
      <StepNotes
        index={rejects ? 0 : 1}
        steps={[
          { title: "Se rechaza H₀ al 5 %", note: "Si μ fuera 5, ver algo así de lejos sería raro: el área naranja es menor que 0,05. Es lo mismo que decir que la media cae en la zona roja del eje." },
          { title: "No se rechaza H₀ al 5 %", note: "Si μ fuera 5, algo así de lejos pasaría bastante a menudo. Eso no demuestra que μ sea 5: solo que estos datos no lo desmienten." },
        ]}
      />
    </AnimationFrame>
  )
}

const BUDGET = 0.05
const PRESETS = [
  { text: "Los de mejor cociente", cells: byRatio(BUDGET) },
  { text: "La otra cola", cells: [0] },
  { text: "Ninguno", cells: [] },
]
// Neyman-Pearson como una compra: cada trozo de la recta cuesta error de tipo I y da potencia.
export function NeymanPearson() {
  const [picked, setPicked] = useState<number[]>([])
  const { cost, gain } = spend(picked)
  const over = cost > BUDGET + 1e-9
  const best = picked.join() === PRESETS[0].cells.join()
  const toggle = (i: number) => setPicked(picked.includes(i) ? picked.filter((other) => other !== i) : [...picked, i].sort((a, b) => a - b))
  const top = Math.max(...CELLS.flatMap((cell) => [cell.cost, cell.gain]))
  return (
    <AnimationFrame title="Compra trozos de la recta para rechazar">
      <div className="grid grid-cols-12 gap-0.5 sm:gap-1">
        {CELLS.map((cell, i) => {
          const on = picked.includes(i)
          const name = i === 0 ? `menos de ${format(cell.to, 1)}` : i === CELLS.length - 1 ? `más de ${format(cell.from, 1)}` : `de ${format(cell.from, 1)} a ${format(cell.to, 1)}`
          return (
            <button key={i} type="button" aria-pressed={on} aria-label={`Trozo ${name}: cuesta ${percent(cell.cost)} y da ${percent(cell.gain)}`} onClick={() => toggle(i)} className={cn("flex cursor-pointer flex-col items-stretch rounded-md border pt-2 transition-colors", on ? "border-red-500 bg-red-500/15" : "bg-background hover:border-foreground/50")}>
              <span className="flex h-32 items-end justify-center gap-px sm:gap-1">
                <span className="w-2 rounded-t-sm bg-blue-500 sm:w-3" style={{ height: `${(cell.cost / top) * 100}%` }} />
                <span className="w-2 rounded-t-sm bg-orange-500 sm:w-3" style={{ height: `${(cell.gain / top) * 100}%` }} />
              </span>
              <span className="border-t py-1 text-center text-[11px] tabular-nums sm:text-xs">{format(cell.gain / cell.cost, cell.gain / cell.cost < 10 ? 1 : 0)}</span>
            </button>
          )
        })}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground"><span>← x pequeña</span><span>debajo, el cociente</span><span>x grande →</span></div>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map(({ text, cells }) => (
          <Button key={text} type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setPicked(cells)}>
            {text}
          </Button>
        ))}
      </div>
      <Readout items={[{ label: "Gastas (azul):", value: `${percent(cost)} de ${percent(BUDGET)}`, tone: over ? "bad" : "exact" }, { label: "Consigues (naranja):", value: `${percent(gain)} de potencia`, tone: "moving" }]} />
      <StepNotes
        index={over ? 1 : best ? 2 : 0}
        steps={[
          { title: "Tienes un 5 % para gastar", note: "Pulsa los trozos en los que rechazarías H₀. Cada uno cuesta lo que pesa la campana azul (μ = 0) y da lo que pesa la naranja (μ = 1)." },
          { title: "Te has pasado", note: "Con esta región se rechaza H₀ siendo cierta más del 5 % de las veces. Quita algún trozo." },
          { title: "No se puede hacer mejor", note: "Son los trozos que más dan por cada unidad que cuestan. Y salen todos seguidos: rechazar si x > 1,645, justo el resultado de los apuntes." },
        ]}
      />
    </AnimationFrame>
  )
}
