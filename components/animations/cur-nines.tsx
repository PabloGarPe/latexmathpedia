"use client"

import { useState } from "react"
import { closest, descent, gap, MAX_DIGITS, ninesToBeat, type Pair } from "@/lib/animations/pictures"
import { Stepper } from "@/components/tools/stepper"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, Plot, Slider } from "./plot"
import { Stats } from "./tec-diode"

const nines = (count: number) => `0,${"9".repeat(count)}`
const DEEP = 8
// La lupa: por mucho que se acerque, la imagen no cambia.
export function NineZoom() {
  const [zoom, setZoom] = useState(0)
  const level = Math.floor(zoom + 1e-9)
  const part = zoom - level
  const spread = 10 ** part
  return (
    <AnimationFrame title="Acerca la lupa">
      <Plot x={[-1.12, 0.12]} y={[-1, 1]} ratio={0.32} min={130} max={190} axes={false} label={`Entre ${level ? nines(level) : "0"} y 1, con la lupa a ${10 ** level} aumentos`}>
        {(scale) => (
          <>
            <line x1={0} x2={scale.width} y1={scale.py(0)} y2={scale.py(0)} strokeWidth={2} className="stroke-foreground/50" />
            {[-1, 0, 1, 2].map((k) => {
              const [x, end] = [-spread * 10 ** -k, -spread * 10 ** -(k + 1)]
              const count = level + k
              if (count < 0) return null
              return (
                <g key={count}>
                  <rect x={scale.px(x)} width={Math.max(scale.px(end) - scale.px(x), 0)} y={scale.py(0) - 7} height={14} className={count % 2 ? "fill-orange-500/50" : "fill-blue-500/40"} />
                  <line x1={scale.px(x)} x2={scale.px(x)} y1={scale.py(0) - 14} y2={scale.py(0) + 14} strokeWidth={2} className="stroke-foreground" />
                  {k < 1 && scale.px(x) >= 0 && <text x={scale.px(x) + 3} y={scale.py(0) + 34} fontSize={13} className="fill-foreground">{count ? nines(count) : "0"}</text>}
                </g>
              )
            })}
            {part < 0.75 && level < DEEP + 1 && <text x={scale.px(-spread / 10)} y={scale.py(0) - 22} textAnchor="middle" fontSize={13} className="fill-foreground">{nines(level + 1)}</text>}
            <line x1={scale.px(0)} x2={scale.px(0)} y1={scale.py(0) - 24} y2={scale.py(0) + 24} strokeWidth={3} className="stroke-emerald-600 dark:stroke-emerald-400" />
            <text x={scale.px(0)} y={scale.py(0) + 40} textAnchor="middle" fontSize={15} className="fill-emerald-700 font-bold dark:fill-emerald-400">1</text>
          </>
        )}
      </Plot>
      <Slider label={<>Aumentos: <strong>×{Math.round(10 ** zoom).toLocaleString("es-ES", { useGrouping: "always" }).replace(/\./g, " ")}</strong></>} value={zoom} range={[0, DEEP]} step={0.05} onChange={setZoom} />
      <Stats items={[{ label: `De ${nines(level + 1)} a 1 hay`, value: `0,${"0".repeat(level)}1`, className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={level < 3 ? 0 : 1}
        steps={[
          { title: "Cada nueve llena nueve décimas partes de lo que falta", note: "Primero de 0 a 0,9. Luego, de lo que queda, otras nueve de diez. Y así." },
          { title: "Es siempre el mismo dibujo", note: "Por muchos nueves que pongas, si te paras, queda un hueco. Pero 0,999… es no pararse, y ningún hueco aguanta." },
        ]}
      />
    </AnimationFrame>
  )
}

// Quien lee propone un número menor que 1, y siempre hay nueves que lo pasan.
export function BeatIt() {
  const [digits, setDigits] = useState("9995")
  const need = ninesToBeat(digits)
  return (
    <AnimationFrame title="¿Hay algo entre 0,999… y 1?">
      <label className="grid gap-1 text-sm">
        <span>Escribe un número menor que 1, lo más cerca que quieras</span>
        <span className="flex items-center rounded-md border bg-background pl-3 font-mono text-lg focus-within:ring-2 focus-within:ring-ring">0,<input inputMode="numeric" value={digits} maxLength={MAX_DIGITS} onChange={(event) => setDigits(event.target.value.replace(/\D/g, ""))} className="w-full min-w-0 bg-transparent py-2 outline-none" /></span>
      </label>
      <div className="grid gap-1 font-mono text-lg tabular-nums">
        {[["El tuyo", digits || "0"], [`Con ${need} ${need === 1 ? "nueve" : "nueves"}`, "9".repeat(need)]].map(([name, text], row) => (
          <div key={row} className="grid grid-cols-[7.5rem_1fr] items-center gap-2">
            <span className="font-sans text-sm">{name}</span>
            <span className="truncate">0,{[...text].map((digit, i) => <span key={i} className={cn("rounded px-px", i === need - 1 && (row ? "bg-emerald-500/40 font-bold" : "bg-orange-500/40 font-bold"))}>{digit}</span>)}</span>
          </div>
        ))}
      </div>
      <StepNotes index={0} steps={[{ title: `✓ Con ${need} ${need === 1 ? "nueve basta" : "nueves basta"} para pasarte`, note: "Y 0,999… tiene más que esos, así que también te pasa. Con cualquier número menor que 1 ocurre lo mismo, porque en algún sitio tendrá una cifra que no sea un 9, o se acabará. En medio no cabe nada." }]} />
    </AnimationFrame>
  )
}

const STARTS: Pair[] = [{ a: 17, b: 12 }, { a: 41, b: 29 }, { a: 10, b: 7 }]
// Dos cuadrados dentro de uno: lo que se pisan y lo que dejan libre son otros más pequeños.
export function SquaresInside() {
  const [start, setStart] = useState(0)
  const [step, setStep] = useState(0)
  const list = descent(STARTS[start])
  const index = Math.min(step, list.length - 1)
  const { a, b } = list[index]
  const off = gap({ a, b })
  const [middle, corner] = [2 * b - a, a - b]
  return (
    <AnimationFrame title="Dos cuadrados dentro de otro">
      <Choices label="Medidas" options={STARTS.map(({ a, b }, i) => ({ value: i, text: `${a} y ${b}` }))} value={start} onChange={(next) => { setStart(next); setStep(0) }} />
      <div className="mx-auto max-w-xs">
        <Plot x={[-0.04, 1.04]} y={[-0.04, 1.04]} ratio={1} min={0} max={320} axes={false} label={`Un cuadrado de lado ${a} con dos de lado ${b} en esquinas opuestas`}>
          {(scale) => {
            const box = (x: number, y: number, side: number, className: string) => <rect x={scale.px(x / a)} y={scale.py((y + side) / a)} width={scale.px(side / a) - scale.px(0)} height={scale.px(side / a) - scale.px(0)} strokeWidth={2} className={className} />
            const tag = (x: number, y: number, side: number) => (scale.px(side / a) - scale.px(0) > 15 ? <text x={scale.px((x + side / 2) / a)} y={scale.py((y + side / 2) / a) + 5} textAnchor="middle" fontSize={15} className="fill-foreground font-semibold">{side}</text> : null)
            return (
              <>
                {box(0, 0, a, "fill-emerald-500/35 stroke-foreground")}
                {box(0, 0, b, "fill-blue-200 stroke-blue-600 dark:fill-blue-950 dark:stroke-blue-400")}
                {box(a - b, a - b, b, "fill-blue-200 stroke-blue-600 dark:fill-blue-950 dark:stroke-blue-400")}
                {middle > 0 && box(a - b, a - b, middle, "fill-orange-500/50 stroke-orange-500")}
                {middle > 0 && tag(a - b, a - b, middle)}
                {tag(0, b, corner)}
                {tag(b, 0, corner)}
              </>
            )
          }}
        </Plot>
      </div>
      <Stepper count={list.length} index={index} onChange={setStep} label="Más pequeños" />
      <Stats items={[{ label: `${a} × ${a}`, value: a * a }, { label: `2 × ${b} × ${b}`, value: 2 * b * b }, { label: "Diferencia", value: Math.abs(off), className: "text-red-700 dark:text-red-400" }]} />
      <StepNotes
        index={index === 0 ? 0 : index < list.length - 1 ? 1 : 2}
        steps={[
          { title: "¿Pueden medir lo mismo los dos azules y el grande?", note: "Si así fuera, lo que se pisan en el medio (naranja) tendría que valer justo como los dos huecos verdes. Aquí casi, pero no." },
          { title: "El naranja y los dos verdes son otra vez el mismo problema", note: "Un cuadrado que tendría que valer como dos. Y con números más pequeños, también enteros." },
          { title: "Y los enteros no pueden bajar para siempre", note: "Si una vez cuadrara, cuadraría en todos los pasos y habría infinitos, cada vez más pequeños. Por debajo de 1 no quedan. Así que no cuadra nunca." },
        ]}
      />
    </AnimationFrame>
  )
}

const MOST = 200
// La mejor fracción con cada denominador: cerca, pero nunca.
export function TryFractions() {
  const [b, setB] = useState(12)
  const { a } = closest(b)
  const off = gap({ a, b })
  return (
    <AnimationFrame title="Prueba con todas las fracciones">
      <div className="flex h-20 items-center justify-center gap-3 text-xl tabular-nums">
        <span className="grid text-center leading-tight"><span className="border-b border-foreground px-2">{a}</span><span>{b}</span></span>
        <span>=</span><span className="font-mono">{format(a / b, 6)}</span>
        <span className="hidden text-base text-muted-foreground sm:inline">√2 = 1,414214…</span>
      </div>
      <Slider label={<>Partir en <strong>{b}</strong> trozos</>} value={b} range={[1, MOST]} step={1} onChange={setB} />
      <Stats items={[{ label: `${a} × ${a}`, value: a * a }, { label: `2 × ${b} × ${b}`, value: 2 * b * b }, { label: "Se queda a", value: Math.abs(off), className: "text-red-700 dark:text-red-400" }]} />
      <StepNotes
        index={Math.abs(off) === 1 ? 0 : 1}
        steps={[
          { title: "Por uno solo", note: "Es lo más cerca que se puede estar. Pasa con 1, 2, 5, 12, 29, 70 y 169 trozos, y cada vez el decimal se parece más." },
          { title: "✗ No cuadra", note: "Es la mejor fracción con ese denominador. Busca las que se quedan a uno." },
        ]}
      />
    </AnimationFrame>
  )
}
