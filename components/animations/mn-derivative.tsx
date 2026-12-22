"use client"

import { useState } from "react"
import { derivativeError, formulaError, roundingError, type Formula } from "@/lib/animations/numeric"
import { applyFormula, differenceFormula } from "@/lib/tools/numeric/differentiation"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, pathOf, Plot, Readout, sample, Slider, type Range } from "./plot"

const power = (k: number) => `10${`−${k}`.replace(/./g, (char) => (char === "−" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(char)]))}`

const HALVES = [1, 2, 4, 8].map((parts) => ({ value: 1 / parts, text: parts === 1 ? "h = 1" : `h = 1/${parts}` }))
// La secante de un lado y la centrada contra la tangente, para eˣ en 0.
export function OneSidedCentered() {
  const [h, setH] = useState(1)
  const line = (a: number, b: number) => (x: number) => Math.exp(a) + ((Math.exp(b) - Math.exp(a)) / (b - a)) * (x - a)
  const [side, centered] = [Math.expm1(h) / h, Math.sinh(h) / h]
  const view: Range = [-1.6, 1.4]
  return (
    <AnimationFrame title="Mirar a un lado o a los dos">
      <Choices label="Paso h" options={HALVES} value={h} onChange={setH} />
      <Plot x={view} y={[-0.6, 3.6]} ratio={0.5} min={230} max={340} label={`Con h = ${format(h, 3)}, la secante de un lado tiene pendiente ${format(side, 3)} y la centrada ${format(centered, 3)}`}>
        {(scale) => (
          <>
            <path d={pathOf(sample((x) => 1 + x, view, 1), scale)} fill="none" strokeWidth={2} strokeDasharray="5 4" className="stroke-emerald-600 dark:stroke-emerald-400" />
            <path d={pathOf(sample(Math.exp, view), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
            <path d={pathOf(sample(line(0, h), view, 1), scale)} fill="none" strokeWidth={2} className="stroke-orange-500" />
            <path d={pathOf(sample(line(-h, h), view, 1), scale)} fill="none" strokeWidth={2} className="stroke-violet-500" />
            {[-h, 0, h].map((x) => <circle key={x} cx={scale.px(x)} cy={scale.py(Math.exp(x))} r={5} strokeWidth={1.5} className={`${x < 0 ? "fill-violet-500" : "fill-orange-500"} stroke-background`} />)}
          </>
        )}
      </Plot>
      <div className="grid grid-cols-[auto_auto_1fr] gap-x-6 gap-y-1 text-sm tabular-nums">
        {[
          { name: "Tangente", slope: 1, color: "text-emerald-700 dark:text-emerald-400" },
          { name: "De un lado", slope: side, color: "text-orange-700 dark:text-orange-400" },
          { name: "Centrada", slope: centered, color: "text-violet-700 dark:text-violet-400" },
        ].map(({ name, slope, color }) => (
          <div key={name} className="col-span-3 grid grid-cols-subgrid">
            <span className={`font-medium ${color}`}>{name}</span>
            <span>pendiente {format(slope, 3)}</span>
            <span>{slope === 1 ? "" : `error ${format(slope - 1, 4)}`}</span>
          </div>
        ))}
      </div>
      <StepNotes
        index={h === 1 ? 0 : 1}
        steps={[
          { title: "La morada va casi paralela a la tangente", note: "La naranja solo mira hacia delante, donde la curva ya se ha empinado. La morada compensa un lado con el otro." },
          { title: "La mitad de paso", note: "Cada vez que partes h por la mitad, el error de un lado se queda en la mitad. El de la centrada, en la cuarta parte." },
        ]}
      />
    </AnimationFrame>
  )
}

// La gráfica de eˣ cerca de 1 con los números que tiene el ordenador: al ampliar aparecen escalones.
export function RoundingStairs() {
  const [k, setK] = useState(2)
  const width = 10 ** -k
  // En unidades de la propia ventana, para que el dibujo sea igual a cualquier escala.
  const computed = sample((t) => (Math.exp(1 + t * width) - Math.E) / width, [-1, 1], 700)
  return (
    <AnimationFrame title="La gráfica de eˣ, ampliada cada vez más">
      <Plot x={[-1, 1]} y={[-3, 3]} ratio={0.45} min={220} max={320} label={`Gráfica calculada de la exponencial en una ventana de ancho ${power(k)} alrededor de 1`}>
        {(scale) => (
          <>
            <path d={pathOf(sample((t) => Math.E * t, [-1, 1], 1), scale)} fill="none" strokeWidth={2} strokeDasharray="5 4" className="stroke-blue-500" />
            <path d={pathOf(computed, scale)} fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-orange-500" />
          </>
        )}
      </Plot>
      <Slider label={`Se ve desde 1 − ${power(k)} hasta 1 + ${power(k)}`} value={k} range={[1, 15]} step={1} onChange={setK} />
      <StepNotes
        index={k < 13 ? 0 : k < 15 ? 1 : 2}
        steps={[
          { title: "Parece una recta", note: "Es lo que hace que derivar funcione: de cerca, la curva y su tangente son lo mismo. Sigue ampliando." },
          { title: "Ya no es lisa", note: "El ordenador solo tiene unos cuantos números, y entre dos de ellos no hay nada." },
          { title: "Es una escalera", note: "La pendiente entre dos puntos depende de en qué escalón caiga cada uno. Entre dos números seguidos sale 2 o sale 4, cuando debería salir 2,72." },
        ]}
      />
    </AnimationFrame>
  )
}

const FORMULAS: { value: Formula; text: string; best: number }[] = [
  { value: "progresiva-2", text: "De un lado", best: 8 },
  { value: "centrada-3", text: "Centrada", best: 5 },
]
const E_TEXT = format(Math.E, 10)
const log = (value: number) => Math.log10(Math.max(value, 1e-13))
// El error frente al paso, en escala logarítmica: baja con la fórmula y sube con el redondeo.
export function StepError() {
  const [id, setId] = useState<Formula>("progresiva-2")
  const [k, setK] = useState(2)
  const { best } = FORMULAS.find(({ value }) => value === id)!
  const curve = sample((x) => log(derivativeError(id, 10 ** -x)), [1, 16], 90)
  const value = applyFormula(differenceFormula(id)!, Math.exp, 1, 10 ** -k)
  const text = format(value, 10)
  let good = 0
  while (good < text.length && text[good] === E_TEXT[good]) good++
  return (
    <AnimationFrame title="El error, según lo pequeño que sea h">
      <Choices label="Fórmula" options={FORMULAS} value={id} onChange={setId} />
      <Plot x={[0.5, 16.5]} y={[-12.5, 1.5]} ratio={0.5} min={240} max={340} label={`Con h = ${power(k)} el error es del orden de 10 elevado a ${format(log(derivativeError(id, 10 ** -k)), 0)}`}>
        {(scale) => (
          <>
            {[-3, -6, -9, -12].map((y) => (
              <g key={y}>
                <line x1={0} x2={scale.width} y1={scale.py(y)} y2={scale.py(y)} className="stroke-border" />
                <text x={6} y={scale.py(y) - 4} fontSize={12} className="fill-muted-foreground">{power(-y)}</text>
              </g>
            ))}
            <path d={pathOf(sample((x) => Math.log10(formulaError(id, 10 ** -x)), [0.5, 16.5], 1), scale)} fill="none" strokeWidth={2} strokeDasharray="5 4" className="stroke-blue-500" />
            <path d={pathOf(sample((x) => Math.log10(roundingError(id, 10 ** -x)), [0.5, 16.5], 1), scale)} fill="none" strokeWidth={2} strokeDasharray="5 4" className="stroke-red-500" />
            <path d={pathOf(curve, scale)} fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-orange-500" />
            <circle cx={scale.px(k)} cy={scale.py(log(derivativeError(id, 10 ** -k)))} r={6.5} strokeWidth={2} className="fill-orange-500 stroke-background" />
          </>
        )}
      </Plot>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-blue-500" />lo que falla la fórmula</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-red-500" />lo que falla la resta</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-orange-500" />el error de verdad</span>
      </div>
      <Slider label={`h = ${power(k)} (hacia la derecha, más pequeño)`} value={k} range={[1, 16]} step={1} onChange={setK} />
      <div className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
        <span className="text-muted-foreground">Sale</span>
        <span className="font-mono tabular-nums">
          <span className="font-semibold text-emerald-700 dark:text-emerald-400">{text.slice(0, good)}</span>
          <span className="text-red-700 dark:text-red-400">{text.slice(good)}</span>
        </span>
        <span className="text-muted-foreground">Exacto</span>
        <span className="font-mono text-blue-700 tabular-nums dark:text-blue-400">{E_TEXT}</span>
      </div>
      <StepNotes
        index={k === 16 && id === "progresiva-2" ? 3 : k > best ? 2 : k === best ? 1 : 0}
        steps={[
          { title: "Bajar h ayuda", note: "Aún manda el error de la fórmula, que es la recta azul: la secante se va pareciendo a la tangente." },
          { title: "Aquí está lo mejor", note: "Las dos rectas se cruzan. Lo que ganarías en la fórmula ya lo pierdes en la resta." },
          { title: "Bajar h estropea", note: "Se restan dos números casi iguales y lo que queda, que es casi todo redondeo, se divide entre algo diminuto." },
          { title: "Ya ni se nota la h", note: "1 + h se redondea a 1. Restas dos números iguales, y sale 0." },
        ]}
      />
    </AnimationFrame>
  )
}
