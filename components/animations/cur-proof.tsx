"use client"

import { useState } from "react"
import { BUG, CASES, FALSE_PROOF, FROM, halves, type Missing, TO } from "@/lib/animations/guides"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, pathOf, Plot, sample, Slider } from "./plot"

const PIECES = [
  { text: "Sea f una función continua en [a, b],", kind: "Me lo dan", note: "Una hipótesis. Apúntala y no la pierdas de vista: en algún paso tendrá que hacer falta. Si no aparece, o sobraba o no has entendido ese paso." },
  { text: "con f(a) < 0 y f(b) > 0.", kind: "Me lo dan", note: "Otra hipótesis. Aquí conviene hacer un dibujo: a la izquierda por debajo, a la derecha por encima." },
  { text: "Entonces existe", kind: "Qué clase de cosa se pide", note: "«Existe» quiere decir que basta con encontrar uno. No dice que sea el único ni cuál es. Si pusiera «para todo», habría que empezar con uno cualquiera." },
  { text: "un punto c entre a y b con f(c) = 0.", kind: "Lo que quiero", note: "Escríbelo abajo del papel, y la demostración en medio. Cuando te pierdas, mira qué te falta para llegar aquí." },
]
// Un enunciado por partes: qué se da y qué se quiere.
export function ReadStatement() {
  const [piece, setPiece] = useState(0)
  return (
    <AnimationFrame title="Antes de la demostración, el enunciado">
      <div className="rounded-lg border bg-background p-4 text-lg leading-9">
        {PIECES.map(({ text, kind }, i) => <button key={text} type="button" aria-pressed={piece === i} onClick={() => setPiece(i)} className={cn("mr-1.5 inline cursor-pointer rounded px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring", kind === "Me lo dan" ? "bg-blue-500/20" : kind === "Lo que quiero" ? "bg-emerald-500/25" : "bg-amber-400/30", piece === i && "underline decoration-2 underline-offset-4")}>{text}</button>)}
      </div>
      <StepNotes index={piece} steps={PIECES.map(({ kind, note }) => ({ title: kind, note }))} />
    </AnimationFrame>
  )
}

const STEPS = [
  { text: "Parto el intervalo por la mitad y me quedo con la mitad en la que cambia de signo.", uses: "usa: f(a) < 0 < f(b)" },
  { text: "Repito sin parar. Los trozos encogen hacia un punto c.", uses: "usa: los reales no tienen agujeros" },
  { text: "Los extremos izquierdos dan valores negativos y los derechos, positivos. Los dos se acercan a f(c).", uses: "usa: f es continua" },
  { text: "Luego f(c) no puede ser ni positivo ni negativo: es 0.", uses: "usa: los tres pasos de arriba" },
]
const ROUNDS = 6
// Quitar una hipótesis y ver el paso que se cae.
export function BreakTheProof() {
  const [missing, setMissing] = useState<Missing>("nada")
  const [round, setRound] = useState(2)
  const { f, broken } = CASES[missing]
  const list = halves(f, round)
  const [a, b] = list[list.length - 1]
  const jump = missing === "continua"
  const lines = jump ? [sample(f, [FROM, 1.2999]), sample(f, [1.3, TO])] : [sample(f, [FROM, TO])]
  return (
    <AnimationFrame title="Quita una hipótesis">
      <Choices label="Qué se quita" options={Object.entries(CASES).map(([id, { text }]) => ({ id, text }))} value={missing} onChange={(next) => setMissing(next as Missing)} />
      <Plot x={[-0.1, 2.1]} y={[-2.4, 3]} ratio={0.42} min={180} max={250} axes={false} label={`${CASES[missing].text}: el trozo que queda va de ${a} a ${b}`}>
        {(scale) => (
          <>
            <line x1={0} x2={scale.width} y1={scale.py(0)} y2={scale.py(0)} className="stroke-foreground/50" />
            {broken !== 0 && <rect x={scale.px(a)} width={Math.max(scale.px(b) - scale.px(a), 2)} y={0} height={scale.height} className="fill-orange-500/25" />}
            {lines.map((line, i) => <path key={i} d={pathOf(line, scale)} fill="none" strokeWidth={2.5} strokeDasharray={missing === "huecos" ? "2 4" : undefined} className="stroke-blue-600 dark:stroke-blue-400" />)}
            {missing === "nada" && <circle cx={scale.px(Math.SQRT2)} cy={scale.py(0)} r={5} className="fill-emerald-600 dark:fill-emerald-400" />}
            {missing === "huecos" && <circle cx={scale.px(Math.SQRT2)} cy={scale.py(0)} r={6} strokeWidth={2.5} className="fill-background stroke-red-500" />}
            {jump && <><circle cx={scale.px(1.3)} cy={scale.py(-0.68)} r={5} strokeWidth={2} className="fill-background stroke-blue-600 dark:stroke-blue-400" /><circle cx={scale.px(1.3)} cy={scale.py(0.5)} r={5} className="fill-blue-600 dark:fill-blue-400" /></>}
          </>
        )}
      </Plot>
      <Slider label={<>Partir por la mitad <strong>{round}</strong> {round === 1 ? "vez" : "veces"}</>} value={round} range={[0, ROUNDS]} step={1} onChange={setRound} />
      <div className="grid gap-1.5 text-sm">
        {STEPS.map(({ text, uses }, i) => (
          <div key={text} className={cn("rounded-md border px-3 py-2", broken === null || i < broken ? "border-emerald-600/50" : i === broken ? "border-red-500 bg-red-500/10" : "opacity-40")}>
            <span className="font-semibold">{broken === null || i < broken ? "✓" : i === broken ? "✗" : "·"} {i + 1}.</span> {text} <span className="text-muted-foreground">({uses})</span>
          </div>
        ))}
      </div>
      <StepNotes index={Object.keys(CASES).indexOf(missing)} steps={Object.values(CASES).map(({ title, note }) => ({ title, note }))} />
    </AnimationFrame>
  )
}

// Dos igual a uno: encontrar la línea que falla.
export function FindTheBug() {
  const [pick, setPick] = useState<number | null>(null)
  const [tested, setTested] = useState(0)
  const right = pick === BUG
  return (
    <AnimationFrame title="Esta demostración dice que 2 = 1">
      <Choices label="Comprobar" options={[{ value: 0, text: "Solo las letras" }, { value: 1, text: "Probar con a = b = 1" }]} value={tested} onChange={setTested} />
      <div className="grid gap-1.5">
        {FALSE_PROOF.map(({ line, why, sides: [left, side] }, i) => (
          <button key={line} type="button" aria-pressed={pick === i} onClick={() => setPick(i)} className={cn("grid cursor-pointer grid-cols-[1fr_auto] items-center gap-x-3 rounded-md border px-3 py-2 text-left outline-none hover:border-foreground/50 focus-visible:ring-2 focus-visible:ring-ring", pick === i && (right ? "border-emerald-600 bg-emerald-500/15" : "border-red-500 bg-red-500/10"))}>
            <span><span className="block font-medium">{line}</span><span className="block text-xs text-muted-foreground">{why}</span></span>
            <span className={cn("w-16 text-right font-mono text-sm", left === side ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400")}>{tested ? `${left} ${left === side ? "=" : "≠"} ${side}` : ""}</span>
          </button>
        ))}
      </div>
      <StepNotes
        index={pick === null ? 0 : right ? 2 : 1}
        steps={[
          { title: "Pulsa la línea en la que está la trampa", note: "Todas parecen inocentes. Lee qué se ha hecho para pasar de una a la siguiente." },
          { title: "✗ Esa sale bien de la anterior", note: "Busca un paso que no siempre se pueda hacer. Si no lo ves, prueba con números: es lo mejor que se puede hacer con una demostración que no se entiende." },
          { title: "✓ Se ha dividido entre cero", note: "Quitar a − b de los dos lados es dividir entre a − b, y habíamos dicho que a = b. Que 0 · 2 sea igual a 0 · 1 no quiere decir que 2 sea 1." },
        ]}
      />
    </AnimationFrame>
  )
}
