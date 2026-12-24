"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { draw, heat, isCopy, LONGEST, nextWords, PHRASES, STOP, withEveryWord, write, type Option } from "@/lib/animations/words"
import { seededRandom } from "@/lib/random"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, Slider } from "./plot"
import { Stats } from "./tec-diode"

const percent = (value: number) => `${Math.round(100 * value)} %`
const ROWS = 8
const named = (word: string) => (word === STOP ? "(punto final)" : word)
function Bars({ options, onPick }: { options: Option[]; onPick?: (word: string) => void }) {
  const inside = ({ word, chance }: Option) => (
    <>
      <span className="absolute inset-y-0 left-0 rounded-l-[5px] bg-orange-500/30" style={{ width: `${100 * chance}%` }} />
      <span className="relative flex justify-between gap-2"><span className="font-mono">{named(word)}</span><span className="tabular-nums">{percent(chance)}</span></span>
    </>
  )
  return (
    <div className="grid gap-1 text-sm">
      {Array.from({ length: ROWS }, (_, i) => {
        const option = options[i]
        const style = "relative h-8 overflow-hidden rounded-md border px-3 py-1.5 text-left leading-5"
        if (!option) return <span key={i} className={cn(style, "border-dashed opacity-40")} />
        return onPick ? <button key={i} type="button" onClick={() => onPick(option.word)} className={cn(style, "cursor-pointer outline-none hover:border-foreground/50 focus-visible:ring-2 focus-visible:ring-ring")}>{inside(option)}</button> : <span key={i} className={style}>{inside(option)}</span>
      })}
    </div>
  )
}
const Phrase = ({ words, start }: { words: string[]; start?: number }) => (
  <div className="flex h-20 flex-wrap content-start gap-x-1.5 rounded-md border bg-muted/40 px-3 py-2 text-base">
    {words.map((word, i) => <span key={i} className={cn(i === words.length - 1 && i !== start && "font-semibold text-orange-700 dark:text-orange-400")}>{word}</span>)}
    <span className="text-muted-foreground">▏</span>
  </div>
)

// Escribir una frase palabra a palabra, eligiendo entre lo que ha venido detrás otras veces.
export function NextWord() {
  const [words, setWords] = useState<string[]>([])
  const [rolls, setRolls] = useState(1)
  const over = words.at(-1) === STOP || words.length >= LONGEST
  const options = over ? [] : nextWords(words, 2)
  const add = (word: string) => setWords([...words, word])
  return (
    <AnimationFrame title="¿Y ahora qué palabra?">
      <Phrase words={words} />
      <Bars options={options} onPick={add} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={over} onClick={() => { add(draw(options, seededRandom(97 * rolls + words.length)())); setRolls(rolls + 1) }}>Sortear una</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setWords([])}>Empezar otra</Button>
      </div>
      <StepNotes
        index={over ? 2 : words.length ? 1 : 0}
        steps={[
          { title: "Con qué suelen empezar las frases", note: `Este «chatbot» ha leído ${PHRASES.length} frases y solo cuenta qué palabra va detrás de cuáles. Elige una, o que la sortee.` },
          { title: "Mira las dos últimas palabras y vuelve a contar", note: "Si una continuación ha salido más veces, su barra es más larga. No sabe qué es un gato." },
          { title: "✓ Frase terminada", note: "El punto final también es una palabra que se sortea. Nadie ha planeado la frase entera." },
        ]}
      />
    </AnimationFrame>
  )
}

const Samples = ({ list }: { list: string[][] }) => (
  <div className="grid gap-1.5 text-sm">
    {list.map((words, i) => <div key={i} className="flex h-14 items-center rounded-md border px-3 leading-5">{words.join(" ")}</div>)}
  </div>
)
const REPLIES = [9, 8, 20, 11]
// La temperatura: cuánto se atreve a salirse de lo más probable.
export function Temperature() {
  const [value, setValue] = useState(1)
  const all = heat(withEveryWord(nextWords(["el"], 2)), value)
  const shown = all.slice(0, ROWS - 1)
  const options = [...shown, { word: "(cualquier otra)", chance: 1 - shown.reduce((sum, { chance }) => sum + chance, 0) }]
  return (
    <AnimationFrame title="La temperatura">
      <div className="text-sm">Después de «el»…</div>
      <Bars options={options} />
      <Slider label={<>Temperatura: <strong>{format(value, 1)}</strong></>} value={value} range={[0.1, 2]} step={0.1} onChange={setValue} />
      <div className="text-sm">Cuatro respuestas a la misma pregunta:</div>
      <Samples list={REPLIES.map((seed) => write(seed, 2, value, ["el"], true))} />
      <StepNotes
        index={value < 0.5 ? 0 : value > 1.4 ? 2 : 1}
        steps={[
          { title: "Fría: siempre lo más probable", note: "Se repite. Va bien para que copie un dato, y aburre si se le pide un cuento." },
          { title: "Templada: como lo que ha leído", note: "Cada palabra sale tantas veces como salía. Preguntar dos veces lo mismo da respuestas distintas." },
          { title: "Caliente: todo le parece posible", note: "Ninguna palabra es del todo imposible. Al calentar, las que nunca venían a cuento empiezan a colarse, y la frase se deshace." },
        ]}
      />
    </AnimationFrame>
  )
}

const BEGIN = ["el", "gato"]
const TELLERS = [1, 4, 6, 14]
// Cuántas palabras hacia atrás mira.
export function HowFarBack() {
  const [memory, setMemory] = useState(1)
  const list = TELLERS.map((seed) => write(seed, memory, 1, BEGIN))
  const many = Array.from({ length: 200 }, (_, seed) => write(seed + 1, memory, 1, BEGIN))
  return (
    <AnimationFrame title="¿Cuánto recuerda?">
      <Choices label="Memoria" options={[1, 2, 3].map((value) => ({ value, text: value === 1 ? "Una palabra" : `${value} palabras` }))} value={memory} onChange={setMemory} />
      <Samples list={list} />
      <Stats items={[{ label: "Frases copiadas tal cual, de 200", value: many.filter(isCopy).length, className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={memory - 1}
        steps={[
          { title: "Con una, pierde el hilo", note: "Cada pareja de palabras suena bien, pero la frase se va por las ramas." },
          { title: "Con dos, casi tiene sentido", note: "Y a veces inventa alguna que no había leído." },
          { title: "Con tres, se la sabe de memoria", note: "Hay tan pocas frases que cada trío sale una vez. Para recordar más sin copiar hace falta leer muchísimo más, y no contar tal cual." },
        ]}
      />
    </AnimationFrame>
  )
}
