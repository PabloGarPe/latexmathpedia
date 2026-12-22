"use client"

import { useMemo, useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { cancellation, gapAt, nearest, tenthSum, toyFloats } from "@/lib/animations/numeric"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Arrow, Choices, format, Handle, Plot, Readout, Slider } from "./plot"

const BITS = [2, 3, 4].map((value) => ({ value, text: `${value} bits` }))

// Todos los números de una coma flotante con muy pocos bits, y el que se guarda en lugar del que quieres.
export function ToyFloats() {
  const [bits, setBits] = useState(2)
  const [x, setX] = useState(4.6)
  const values = useMemo(() => toyFloats(bits), [bits])
  const stored = nearest(values, x)
  const gap = gapAt(values, x)
  const digits = (value: number) => format(value, 4).replace(/,?0+$/, "")
  return (
    <AnimationFrame title="Todos los números que existen">
      <Choices label="Bits de la mantisa" options={BITS} value={bits} onChange={setBits} />
      <Plot x={[-0.35, 8]} y={[-1, 1.4]} ratio={0.2} min={120} max={150} label={`Hay ${values.length} números entre 0 y 8. El más cercano a ${format(x)} es ${digits(stored)}`}>
        {(scale) => (
          <>
            <path d={values.map((value) => `M${scale.px(value).toFixed(1)} ${scale.py(0.35).toFixed(1)}V${scale.py(-0.35).toFixed(1)}`).join("")} strokeWidth={1.5} className="stroke-foreground/60" />
            {[0, 1, 2, 4, 7].map((value) => (
              <text key={value} x={scale.px(value)} y={scale.py(-0.8)} textAnchor="middle" fontSize={13} className="fill-muted-foreground">
                {value}
              </text>
            ))}
            <Arrow scale={scale} from={[x, 0.85]} to={[stored, 0.38]} className="stroke-orange-500" />
            <path d={`M${scale.px(stored)} ${scale.py(0.35)}V${scale.py(-0.35)}`} strokeWidth={4} className="stroke-orange-500" />
            <Handle scale={scale} x={x} y={0.9} value={x} range={[0, 7]} label="Número que quieres guardar" className="fill-blue-500" onMove={setX} />
          </>
        )}
      </Plot>
      <Readout
        items={[
          { label: "Quieres", value: format(x), tone: "exact" },
          { label: "Se guarda", value: digits(stored), tone: "moving" },
          { label: "Error", value: format(Math.abs(x - stored), 3) },
          { label: "Hueco aquí", value: digits(gap) },
        ]}
      />
      <StepNotes
        index={x < 0.5 ? 0 : x < 4 ? 1 : 2}
        steps={[
          { title: "Cerca del 0, muy juntos", note: "Aquí el número que se guarda está casi encima del que querías." },
          { title: "Cada potencia de 2, el doble de hueco", note: "Entre 1 y 2 hay tantos números como entre 2 y 4, pero repartidos en el doble de sitio." },
          { title: "Lejos, muy separados", note: "El error es mayor, pero el número también. Lo que se mantiene es el error relativo: las cifras que aciertas." },
        ]}
      />
    </AnimationFrame>
  )
}

const TENTHS = tenthSum()

// 0,1 + 0,2 con lupa: los dos llegan pasados y la suma cae justo entre dos números.
export function TenthSum() {
  const [step, setStep] = useState(0)
  const { a, sum, ticks, stored, next } = TENTHS
  return (
    <AnimationFrame title="Alrededor de 0,3, con una lupa enorme">
      <Plot x={[-4.6, 8.4]} y={[-1.3, 1.5]} ratio={0.26} min={150} max={190} label="Los dos números que se pueden guardar más cercanos a 0,3 y dónde cae la suma">
        {(scale) => (
          <>
            {ticks.map((tick) => <path key={tick} d={`M${scale.px(tick)} ${scale.py(0.4)}V${scale.py(-0.4)}`} strokeWidth={2.5} className="stroke-foreground/60" />)}
            <text x={scale.px(stored)} y={scale.py(-0.85)} textAnchor="middle" fontSize={12} className="fill-muted-foreground">el «0,3» guardado</text>
            <text x={scale.px(next)} y={scale.py(-0.85)} textAnchor="middle" fontSize={12} className={step === 4 ? "fill-orange-700 font-semibold dark:fill-orange-400" : "fill-muted-foreground"}>0,30000000000000004</text>
            <path d={`M${scale.px(0)} ${scale.py(1)}V${scale.py(-0.4)}`} strokeWidth={2} strokeDasharray="4 3" className="stroke-blue-500" />
            <text x={scale.px(0)} y={scale.py(1.15)} textAnchor="middle" fontSize={12} className="fill-blue-700 font-semibold dark:fill-blue-400">0,3 exacto</text>
            {step >= 1 && <Arrow scale={scale} from={[0, 0.7]} to={[a, 0.7]} className="stroke-orange-500" />}
            {step >= 2 && <Arrow scale={scale} from={[a, 0.7]} to={[sum, 0.7]} className="stroke-violet-500" />}
            {step >= 3 && <path d={`M${scale.px(sum)} ${scale.py(0.7)}V${scale.py(0)}`} strokeWidth={1.5} strokeDasharray="3 3" className="stroke-muted-foreground" />}
            {step >= 3 && <circle cx={scale.px(sum)} cy={scale.py(0)} r={5.5} className="fill-orange-500" />}
            {step === 4 && <Arrow scale={scale} from={[sum, 0]} to={[next - 0.15, 0]} className="stroke-orange-500" />}
            {step === 4 && <path d={`M${scale.px(next)} ${scale.py(0.4)}V${scale.py(-0.4)}`} strokeWidth={5} className="stroke-orange-500" />}
          </>
        )}
      </Plot>
      <Stepper count={5} index={step} onChange={setStep} intervalMs={2200} firstNumber={1} />
      <StepNotes
        index={step}
        steps={[
          { title: "El 0,3 no está", note: "Las rayas grises son los números que existen. Entre una y la siguiente hay unos 5,5 · 10⁻¹⁷." },
          { title: "El 0,1 se guarda un poco pasado", note: "Tampoco existe, así que se usa el más cercano, que se pasa en 0,55 · 10⁻¹⁷." },
          { title: "Y el 0,2 también", note: "Se pasa el doble. Los dos errores van hacia el mismo lado y se suman." },
          { title: "La suma cae entre dos rayas", note: "Justo en medio. Ahí no hay ningún número, y toca redondear." },
          { title: "Se va a la de la derecha", note: "En un empate se elige el que acaba en bit 0, y es ese. El «0,3» que escribes tú se guarda en la de la izquierda: por eso no son iguales." },
        ]}
      />
    </AnimationFrame>
  )
}

const comma = (text: string) => text.replace(".", ",")
const common = (a: string, b: string) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i }

function Digits({ text, split, good }: { text: string; split: number; good: boolean }) {
  return (
    <span className="font-mono tabular-nums">
      <span className={good ? "font-semibold text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"}>{text.slice(0, split)}</span>
      <span className={good ? "text-red-700 dark:text-red-400" : "font-semibold text-foreground"}>{text.slice(split)}</span>
    </span>
  )
}

// Restar dos números casi iguales con 8 cifras: las que coinciden se van y quedan las malas.
export function Cancellation() {
  const [k, setK] = useState(1)
  const { big, small, difference, exact, good, rewritten } = cancellation(2 * 10 ** k)
  const [first, second] = [big, small].map((value) => comma(value.toPrecision(8)))
  const shared = common(first, second)
  const result = comma(difference === 0 ? "0,0000000" : difference.toPrecision(8))
  const lead = result.search(/[1-9]/)
  const rows = [
    { name: "√(x + 1)", node: <Digits text={first} split={shared} good={false} /> },
    { name: "√x", node: <Digits text={second} split={shared} good={false} /> },
    { name: "Restando", node: <Digits text={result} split={good ? lead + good : 0} good /> },
    { name: "Sin restar", node: <Digits text={comma(rewritten.toPrecision(8))} split={99} good /> },
    { name: "Exacto", node: <span className="font-mono text-blue-700 tabular-nums dark:text-blue-400">{comma(exact.toPrecision(8))}</span> },
  ]
  return (
    <AnimationFrame title="Una resta en una calculadora de 8 cifras">
      <Slider label={`x = ${2 * 10 ** k}`} value={k} range={[0, 8]} step={1} onChange={setK} />
      <div className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 rounded-lg border bg-background p-3 text-sm">
        {rows.map(({ name, node }, i) => (
          <div key={name} className={`col-span-2 grid grid-cols-subgrid ${i === 2 ? "border-t pt-1.5" : ""}`}>
            <span className="text-muted-foreground">{name}</span>
            {node}
          </div>
        ))}
      </div>
      <Readout items={[{ label: "Cifras buenas al restar", value: `${good} de 8`, tone: good >= 5 ? "ok" : "bad" }]} />
      <StepNotes
        index={k < 2 ? 0 : k < 8 ? 1 : 2}
        steps={[
          { title: "Casi todo va bien", note: "En gris, las cifras en que coinciden los dos números. Sube x y mira cómo aumentan." },
          { title: "Lo que coincide se cancela", note: "Quedan las últimas cifras, que venían redondeadas. El resultado enseña ocho, pero las rojas no significan nada." },
          { title: "Ya no queda ninguna", note: "Con 8 cifras los dos números son el mismo y la resta da 0." },
        ]}
      />
    </AnimationFrame>
  )
}
