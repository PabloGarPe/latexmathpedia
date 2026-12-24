"use client"

import { useMemo, useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { ANA_PAINTS, blend, BRUNO_PAINTS, COMMON, MODULI, powers, quickSteps, type ModulusKey, type Paint } from "@/lib/animations/secrets"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Plot, Slider, TimeControl, useClock } from "./plot"
import { Stats } from "./tec-diode"

const css = (paint: Paint) => `rgb(${paint.join(" ")})`
function Pot({ paint, label, shown, secret }: { paint: Paint; label: string; shown: boolean; secret?: boolean }) {
  return (
    <div className={cn("grid justify-items-center gap-1 text-center text-xs transition-opacity duration-500 motion-reduce:transition-none", !shown && "opacity-0")} aria-hidden={!shown}>
      <span className={cn("block h-12 w-full max-w-20 rounded-b-xl rounded-t-sm border-2", secret ? "border-dashed border-foreground/60" : "border-foreground/20")} style={{ backgroundColor: css(paint) }} />
      <span className="text-muted-foreground">{label}</span>
    </div>
  )
}

const PAINT_STEPS = [
  { title: "Un color a la vista de todos", note: "Ana y Bruno se ponen de acuerdo en el amarillo a gritos. Marta escucha y también lo tiene." },
  { title: "Cada persona elige uno y no lo dice", note: "Los de borde discontinuo no salen nunca de su columna." },
  { title: "Se mandan la mezcla", note: "Mezclan su color con el amarillo y se lo envían. Marta ve las dos mezclas, pero no sabe separarlas." },
  { title: "✓ Cada cual le añade el suyo", note: "Las dos tienen amarillo, el de Ana y el de Bruno. Da igual el orden: es el mismo color, y nadie lo ha dicho en voz alta." },
  { title: "¿Y si Marta junta lo que ha oído?", note: "Le sale con el doble de amarillo. Sin uno de los dos secretos no llega." },
]
// El secreto compartido con pintura: tres columnas y cinco pasos.
export function PaintSecret() {
  const [step, setStep] = useState(0)
  const [ana, setAna] = useState(0)
  const [bruno, setBruno] = useState(0)
  const [a, b] = [ANA_PAINTS[ana], BRUNO_PAINTS[bruno]]
  const key = blend(COMMON, a, b)
  const chooser = (paints: Paint[], value: number, onChange: (i: number) => void, name: string) => (
    <div role="group" aria-label={`Color secreto de ${name}`} className="flex justify-center gap-1.5">
      {paints.map((paint, i) => <button key={i} type="button" aria-label={`Color ${i + 1}`} aria-pressed={i === value} onClick={() => onChange(i)} className={cn("size-7 cursor-pointer rounded-full border-2 outline-none focus-visible:ring-2 focus-visible:ring-ring", i === value ? "border-foreground" : "border-transparent")} style={{ backgroundColor: css(paint) }} />)}
    </div>
  )
  return (
    <AnimationFrame title="Un color secreto acordado a gritos">
      <div className="grid grid-cols-3 gap-2 text-center text-sm">
        {(["Ana", "Marta, que escucha", "Bruno"] as const).map((name, i) => (
          <div key={name} className={cn("grid content-start gap-3 rounded-lg border p-2", i === 1 ? "bg-muted/40" : "bg-background")}>
            <p className="flex min-h-10 items-center justify-center font-medium">{name}</p>
            <Pot paint={COMMON} label="común" shown />
            {i === 1 ? <Pot paint={blend(COMMON, a)} label="de Ana" shown={step >= 2} /> : <Pot paint={i === 0 ? a : b} label="secreto" shown={step >= 1} secret />}
            {i === 1 ? <Pot paint={blend(COMMON, b)} label="de Bruno" shown={step >= 2} /> : <Pot paint={blend(COMMON, i === 0 ? b : a)} label="le llega" shown={step >= 2} />}
            {i === 1 ? <Pot paint={blend(COMMON, a, COMMON, b)} label="todo junto" shown={step >= 4} /> : <Pot paint={key} label="clave" shown={step >= 3} secret />}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 items-center gap-2 text-center text-xs text-muted-foreground">
        {chooser(ANA_PAINTS, ana, setAna, "Ana")}
        <span>← secretos →</span>
        {chooser(BRUNO_PAINTS, bruno, setBruno, "Bruno")}
      </div>
      <Stepper count={PAINT_STEPS.length} index={step} onChange={setStep} />
      <StepNotes index={step} steps={PAINT_STEPS} />
    </AnimationFrame>
  )
}

// Todas las potencias de g en un reloj de p horas: ir es calcular una, volver es buscar cuál era.
export function PowerCloud() {
  const [which, setWhich] = useState<ModulusKey>("small")
  const [share, setShare] = useState(68)
  const { p, g } = MODULI[which]
  const list = useMemo(() => powers(g, p), [g, p])
  const secret = Math.max(2, Math.round((share / 100) * (p - 2)))
  const value = list[secret - 1]
  const clock = useClock(1, 4)
  const tried = Math.min(Math.floor(clock.t * (p - 1)), secret)
  const found = tried === secret
  return (
    <AnimationFrame title="Fácil de ir, difícil de volver">
      <Choices label="Tamaño del reloj" options={[{ id: "small", text: "Reloj de 101" }, { id: "large", text: "Reloj de 1009" }]} value={which} onChange={(next) => { setWhich(next); clock.set(0) }} />
      <Plot x={[0, p]} y={[0, p]} ratio={0.6} label={`Potencias de ${g} en un reloj de ${p}`} axes={false} xName="número secreto" yName="resultado">
        {(scale) => (
          <>
            <path d={list.map((y, i) => `M${scale.px(i + 1).toFixed(1)} ${scale.py(y).toFixed(1)}h0`).join("")} strokeWidth={which === "small" ? 6 : 3} strokeLinecap="round" className="stroke-blue-500/60" />
            <line x1={0} x2={scale.width} y1={scale.py(value)} y2={scale.py(value)} strokeWidth={1.5} strokeDasharray="5 4" className="stroke-orange-500" />
            <rect x={0} y={0} width={scale.px(tried)} height={scale.height} className="fill-red-500/10" />
            {tried > 0 && <circle cx={scale.px(tried)} cy={scale.py(list[tried - 1])} r={5} className={found ? "fill-emerald-500" : "fill-red-500"} />}
            {tried === 0 && <circle cx={scale.px(secret)} cy={scale.py(value)} r={6} strokeWidth={2} className="fill-orange-500 stroke-background" />}
          </>
        )}
      </Plot>
      <Slider label={<>Secreto de Ana: <strong>{secret}</strong>. Lo que grita: <strong>{value}</strong></>} value={share} range={[1, 100]} step={1} onChange={(next) => { setShare(next); clock.set(0) }} />
      <TimeControl clock={clock} play="Probar uno a uno" label={() => <>Marta va por el <strong>{tried}</strong></>} />
      <Stats items={[{ label: "Multiplicaciones de Ana", value: quickSteps(secret), className: "text-blue-700 dark:text-blue-400" }, { label: "Intentos de Marta", value: found ? secret : tried, className: found ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400" }]} />
      <StepNotes
        index={found ? 1 : 0}
        steps={[
          { title: "¿De qué número sale el que ha gritado?", note: "Cada punto es una potencia. Mueve el secreto de uno en uno y el resultado salta a cualquier sitio: no hay una cuesta que seguir." },
          { title: "✓ Lo encuentra, porque el reloj es pequeño", note: "Con un reloj diez veces mayor, Ana hace unas pocas cuentas más y Marta, diez veces más. Los de verdad tienen cientos de cifras." },
        ]}
      />
    </AnimationFrame>
  )
}
