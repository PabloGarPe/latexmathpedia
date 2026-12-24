"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { answers, broken, CIRCLES, complete, culprit, extraBits, letterOf, LETTER_LIST, missed, pointed, QUESTIONS, remainderOf, slips, START_TILES, swapped } from "@/lib/animations/repairs"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Plot, Slider } from "./plot"
import { Stats } from "./tec-diode"

const START = [1, 2, 3, 4, 5, 6, 7, 8]
// Un número inventado con su letra: al equivocarse, la letra deja de cuadrar.
export function LetterCheck() {
  const [digits, setDigits] = useState(START)
  const [good, setGood] = useState(START)
  const [letter, wanted] = [letterOf(good), letterOf(digits)]
  const same = digits.every((digit, i) => digit === good[i])
  return (
    <AnimationFrame title="Equivócate a propósito">
      <div className="mx-auto grid max-w-md grid-cols-[repeat(8,minmax(0,1fr))_0.4rem_minmax(0,1.2fr)] gap-1 text-center font-mono text-xl font-semibold tabular-nums">
        {digits.map((digit, i) => <button key={i} type="button" aria-label={`Cifra ${i + 1}: ${digit}. Cambiar`} onClick={() => setDigits(digits.map((one, k) => (k === i ? (one + 1) % 10 : one)))} className={cn("cursor-pointer rounded-md border py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring", digit === good[i] ? "border-border bg-background" : "border-orange-500 bg-orange-500/25")}>{digit}</button>)}
        <span />
        <span className={cn("rounded-md border-2 py-2", letter === wanted ? "border-emerald-500 bg-emerald-500/15" : "border-red-500 bg-red-500/15")}>{letter}</span>
        {digits.slice(1).map((_, i) => <button key={i} type="button" aria-label={`Cambiar entre sí las cifras ${i + 1} y ${i + 2}`} onClick={() => setDigits(swapped(digits, i))} className="col-span-1 translate-x-1/2 cursor-pointer rounded-md border py-1 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">⇄</button>)}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setDigits(good)}>Deshacer</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setGood(digits)}>Darlo por bueno</Button>
      </div>
      <div className="mx-auto grid max-w-md grid-cols-8 gap-1 text-center text-xs tabular-nums sm:grid-cols-12" aria-label="Letra de cada resto">
        {LETTER_LIST.map((one, i) => <span key={one} className={cn("rounded border py-0.5", i === remainderOf(digits, 23) ? "border-orange-500 bg-orange-500/30 font-bold" : "border-border text-muted-foreground")}>{i} {one}</span>)}
      </div>
      <Stats items={[{ label: "Resto entre 23", value: remainderOf(digits, 23) }, { label: "Letra que le toca", value: wanted, className: "text-orange-700 dark:text-orange-400" }, { label: "Letra escrita", value: letter }]} />
      <StepNotes
        index={same ? 0 : letter === wanted ? 2 : 1}
        steps={[
          { title: "Un número inventado, con su letra", note: "Pulsa una cifra para cambiarla o una de las flechas para cambiar dos vecinas. Nada de lo que pongas sale de tu navegador." },
          { title: "✗ La letra no cuadra: se nota el despiste", note: "Al dividir entre 23 ahora sobra otra cosa. La letra no dice cuál es la cifra mala, pero avisa de que hay una." },
          { title: "Dos despistes se han compensado", note: "Con uno solo no puede pasar. Con dos o más, a veces la letra cuadra por casualidad: una de cada 23." },
        ]}
      />
    </AnimationFrame>
  )
}

// Con otro divisor, qué despistes no se notan.
export function OtherDivisor() {
  const [divisor, setDivisor] = useState(10)
  const all = slips(START)
  const hidden = missed(START, divisor)
  const count = (kind: "cifra" | "vecinas") => [hidden, all].map((list) => list.filter((slip) => slip.kind === kind).length)
  const [[cifra, cifras], [vecina, vecinas]] = [count("cifra"), count("vecinas")]
  const example = hidden[0]
  return (
    <AnimationFrame title="¿Y si no fuera el 23?">
      <Slider label={<>Dividir entre <strong>{divisor}</strong></>} value={divisor} range={[2, 40]} step={1} onChange={setDivisor} />
      <div className="mx-auto grid max-w-md grid-cols-[repeat(16,minmax(0,1fr))] gap-1" aria-hidden="true">
        {all.map((slip, i) => <span key={i} className={cn("aspect-square rounded-sm", remainderOf(slip.digits, divisor) === remainderOf(START, divisor) ? "bg-red-500" : slip.kind === "cifra" ? "bg-blue-500/40" : "bg-emerald-500/50")} />)}
      </div>
      <Stats items={[{ label: "Una cifra mal: no se nota", value: `${cifra} de ${cifras}`, className: cifra ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400" }, { label: "Dos vecinas: no se nota", value: `${vecina} de ${vecinas}`, className: vecina ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400" }]} />
      <div className="text-center font-mono text-sm tabular-nums">{START.join("")} → {example ? <strong className="text-red-700 dark:text-red-400">{example.digits.join("")}</strong> : <strong>ninguno se cuela</strong>}</div>
      <StepNotes
        index={hidden.length === 0 ? 1 : 0}
        steps={[
          { title: "Algunos despistes se cuelan", note: "Cada cuadradito es una manera de equivocarse, y en rojo, las que dejan el mismo resto. Con el 10 solo cuenta la última cifra; con el 9 da igual el orden." },
          { title: "✓ Se notan todos", note: "Con los primos a partir de 11 pasa siempre, sea cual sea el número. El 23 es el mayor que se puede usar sin quedarse sin letras." },
        ]}
      />
    </AnimationFrame>
  )
}

const SPOTS: [number, number][] = [[5, 6.55], [3.35, 3.85], [6.65, 3.85], [5, 4.85], [2.55, 6.9], [7.45, 6.9], [5, 1.9]]
// La posición de cada bit: 0 en A∩B, 1 en A∩C, 2 en B∩C, 3 en los tres, y uno solo en cada círculo.
const CENTERS: [number, number][] = [[3.75, 5.8], [6.25, 5.8], [5, 3.6]]
const CIRCLE_NAMES = ["izquierdo", "derecho", "de abajo"]
export function ThreeCircles() {
  const [bits, setBits] = useState(complete([1, 0, 1, 1]))
  const wrong = broken(bits)
  const guess = culprit(bits)
  return (
    <AnimationFrame title="Tres círculos que tienen que cuadrar">
      <div className="mx-auto w-full max-w-md">
        <Plot x={[0, 10]} y={[0.2, 9.4]} ratio={0.92} min={0} max={420} axes={false} label="Tres círculos que se cruzan con un bit en cada zona">
          {(scale) => {
            const r = scale.px(2.75) - scale.px(0)
            return (
              <>
                {CENTERS.map(([x, y], k) => <circle key={k} cx={scale.px(x)} cy={scale.py(y)} r={r} strokeWidth={3} className={cn("transition-colors", wrong[k] ? "fill-red-500/15 stroke-red-500" : "fill-emerald-500/10 stroke-emerald-500")} />)}
                {bits.map((bit, i) => {
                  const [x, y] = SPOTS[i]
                  return (
                    <g key={i} role="button" tabIndex={0} aria-label={`Bit ${i + 1}: ${bit}. Cambiar`} className="group cursor-pointer outline-none" onClick={() => setBits(bits.map((one, k) => (k === i ? 1 - one : one)))} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setBits(bits.map((one, k) => (k === i ? 1 - one : one))) } }}>
                      <circle cx={scale.px(x)} cy={scale.py(y)} r={18} fill="transparent" />
                      <circle cx={scale.px(x)} cy={scale.py(y)} r={16} strokeWidth={2} className={cn("group-focus-visible:stroke-ring", guess === i ? "fill-orange-500/50 stroke-orange-500" : i < 4 ? "fill-blue-200 stroke-blue-600 dark:fill-blue-950" : "fill-background stroke-foreground/50")} />
                      <text x={scale.px(x)} y={scale.py(y) + 6} textAnchor="middle" fontSize={17} className="pointer-events-none fill-foreground font-bold">{bit}</text>
                    </g>
                  )
                })}
              </>
            )
          }}
        </Plot>
      </div>
      <Button type="button" size="sm" className="cursor-pointer" disabled={guess === null} onClick={() => guess !== null && setBits(bits.map((bit, i) => (i === guess ? 1 - bit : bit)))}>Arreglar el que señalan</Button>
      <Stats items={[{ label: "Círculos que fallan", value: wrong.filter(Boolean).length, className: guess === null ? undefined : "text-red-700 dark:text-red-400" }, { label: "El culpable", value: guess === null ? "nadie" : guess < 4 ? "uno del mensaje" : "uno de repuesto", className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={guess === null ? 0 : 1}
        steps={[
          { title: "En cada círculo hay un número par de unos", note: "Los azules son el mensaje. Los blancos se ponen para que cuadre cada círculo. Estropea uno, el que quieras." },
          { title: `Falla${wrong.filter(Boolean).length > 1 ? "n" : ""}: ${CIRCLE_NAMES.filter((_, k) => wrong[k]).join(" y ")}`, note: `Solo hay un sitio que esté ${wrong.every(Boolean) ? "en los tres" : "justo ahí y en ningún otro"}: el naranja. Si estropeas dos a la vez, señalarán a un inocente.` },
        ]}
      />
    </AnimationFrame>
  )
}

// Las cuatro preguntas sobre una rejilla de dieciséis casillas.
export function FourQuestions() {
  const [tiles, setTiles] = useState(START_TILES)
  const [ask, setAsk] = useState(0)
  const replies = answers(tiles)
  const found = pointed(tiles)
  const question = QUESTIONS[ask]
  return (
    <AnimationFrame title="Encontrarlo con cuatro preguntas">
      <Choices label="Pregunta" options={QUESTIONS.map((_, k) => ({ value: k, text: `Pregunta ${k + 1}` }))} value={ask} onChange={setAsk} />
      <div className="mx-auto grid max-w-xs grid-cols-4 gap-1.5">
        {tiles.map((bit, i) => (
          <button key={i} type="button" disabled={i === 0} aria-label={`Casilla ${i}: ${bit}. Cambiar`} onClick={() => setTiles(tiles.map((one, k) => (k === i ? 1 - one : one)))} className={cn("relative grid aspect-square place-items-center rounded-md border-2 text-xl font-semibold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring", i ? "cursor-pointer" : "opacity-40", i & question ? "bg-blue-500/30" : "bg-background", found === i && i > 0 ? "border-orange-500" : "border-border")}>
            {i ? bit : "·"}
            <span className="absolute top-0.5 left-1.5 text-[11px] font-normal text-muted-foreground">{i || ""}</span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2 text-center text-sm">
        {replies.map((odd, k) => (
          <div key={k} className={cn("rounded-lg border px-1 py-1.5", k === ask && "border-foreground")}>
            <div className="text-xs text-muted-foreground">Pregunta {k + 1}</div>
            <div className={cn("font-semibold", odd ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400")}>{odd ? `falla: +${QUESTIONS[k]}` : "cuadra"}</div>
          </div>
        ))}
      </div>
      <Stats items={[{ label: "Suma de las que fallan", value: found || "0, todo bien", className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={found ? 1 : 0}
        steps={[
          { title: "Cada pregunta mira media rejilla", note: "En azul, las casillas que mira. Pregunta si entre ellas hay un número par de unos. Pulsa una casilla para estropearla." },
          { title: `Apuntan a la casilla ${found}`, note: "Cada respuesta descarta la mitad de los sitios. Con cuatro preguntas se distinguen dieciséis casos: quince casillas, y que no haya ningún error." },
        ]}
      />
    </AnimationFrame>
  )
}

// Lo que cuesta cada método según crece el mensaje.
export function ExtraCost() {
  const [size, setSize] = useState(26)
  const extra = extraBits(size)
  const rows = [{ name: "Repetir tres veces", extra: 2 * size, tone: "bg-red-500/70" }, { name: "Hamming", extra, tone: "bg-emerald-500" }]
  return (
    <AnimationFrame title="Lo que cuesta arreglar un error">
      {rows.map((row) => (
        <div key={row.name} className="space-y-1 text-sm">
          <div className="flex justify-between gap-2"><span>{row.name}</span><strong className="tabular-nums">{row.extra} de más</strong></div>
          <div className="flex h-7 overflow-hidden rounded-md border">
            <span className="bg-blue-500/50" style={{ width: `${(100 * size) / (3 * size)}%` }} />
            <span className={row.tone} style={{ width: `${(100 * row.extra) / (3 * size)}%` }} />
          </div>
        </div>
      ))}
      <Slider label={<>Mensaje de <strong>{size}</strong> bits</>} value={size} range={[4, 247]} step={1} onChange={setSize} />
      <Stats items={[{ label: "Repitiendo", value: "un 200 % más" }, { label: "Con Hamming", value: `un ${Math.round((100 * extra) / size)} % más`, className: "text-emerald-700 dark:text-emerald-400" }]} />
      <StepNotes
        index={size > 100 ? 1 : 0}
        steps={[
          { title: "Los dos arreglan un bit cambiado", note: "En azul, el mensaje. Repetir cuesta el doble de lo que mides. Hamming solo añade una pregunta cada vez que el mensaje se dobla." },
          { title: "Cuanto más largo, más barato", note: "La pega: Hamming arregla un error en todo el bloque, y repetir, uno en cada trío. Con mucho ruido no se hacen bloques tan largos." },
        ]}
      />
    </AnimationFrame>
  )
}
