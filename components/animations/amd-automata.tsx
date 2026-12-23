"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { DOUBLED, ENDS_11, groupsOf, GUESSERS, readWord, ROUNDS, tokens as tokensAfter, type GuesserId } from "@/lib/animations/discrete"
import { cn } from "@/lib/utils"
import { Machine, type Edge, type State } from "./amd-machine"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, ease, mix, Plot, Readout, useAnimation } from "./plot"

const LONGEST = 14
// La cinta: las letras ya leídas, con la última resaltada.
function Tape({ word, last = 1 }: { word: string; last?: number }) {
  return (
    <div className="flex h-9 items-center gap-1 overflow-hidden text-sm">
      <span className="mr-1 text-muted-foreground">Leído:</span>
      {word ? [...word].map((letter, i) => <span key={i} className={cn("grid size-6 shrink-0 place-items-center rounded border font-mono", i >= word.length - last ? "border-orange-500 bg-orange-500/20 font-bold" : "text-muted-foreground")}>{letter}</span>) : <span className="text-muted-foreground">nada todavía</span>}
    </div>
  )
}

// Las letras se leen pulsando un botón; `progress` va de 0 a 1 mientras las fichas viajan.
function useWord() {
  const [word, setWord] = useState("")
  const [progress, setProgress] = useState(1)
  const { run, stop } = useAnimation()
  return {
    word,
    progress,
    read: (letter: string) => {
      setWord(word.length >= LONGEST ? letter : word + letter)
      setProgress(0)
      run(650, (value) => setProgress(value < 1 ? ease(value) * 0.999 : 1))
    },
    clear: () => {
      stop()
      setWord("")
      setProgress(1)
    },
  }
}
function Letters({ letters, reader }: { letters: string[]; reader: ReturnType<typeof useWord> }) {
  return (
    <div className="flex flex-wrap gap-2">
      {letters.map((letter) => <Button key={letter} type="button" size="sm" className="cursor-pointer" onClick={() => reader.read(letter)}>Leer {letter}</Button>)}
      <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={!reader.word} onClick={reader.clear}>Empezar otra vez</Button>
    </div>
  )
}

const LINE: State[] = [{ name: "q0", at: [0.16, 0.5] }, { name: "q1", at: [0.52, 0.5] }, { name: "q2", at: [0.86, 0.5], accepts: true }]
const LINE_EDGES: Edge[] = [
  { from: "q0", to: "q0", label: "0" },
  { from: "q0", to: "q1", label: "1", bend: 14 },
  { from: "q1", to: "q0", label: "0", bend: 14 },
  { from: "q1", to: "q2", label: "1", bend: 14 },
  { from: "q2", to: "q2", label: "1" },
  { from: "q2", to: "q0", label: "0", bend: 62 },
]
// El autómata de los apuntes: se le dan ceros y unos y la ficha salta de estado.
export function TokenReader() {
  const reader = useWord()
  const { word, progress } = reader
  const before = readWord(ENDS_11, "q0", word.slice(0, -1))
  const now = readWord(ENDS_11, "q0", word)
  const edge = LINE_EDGES.find((item) => item.from === before && item.label === word.at(-1))
  return (
    <AnimationFrame title="Dale ceros y unos">
      <Tape word={word} last={2} />
      <Plot x={[0, 1]} y={[0, 1]} axes={false} ratio={0.42} min={220} max={260} label={`El autómata está en ${now}`}>
        {(scale) => <Machine scale={scale} states={LINE} edges={LINE_EDGES} start="q0" tokens={[{ edge: word ? edge : undefined, at: now, progress: word ? progress : 1 }]} />}
      </Plot>
      <Letters letters={["0", "1"]} reader={reader} />
      <Readout items={[{ label: "Si la palabra acaba aquí:", value: now === "q2" ? "sí" : "no", tone: now === "q2" ? "ok" : "bad" }]} />
      <StepNotes
        index={["q0", "q1", "q2"].indexOf(now)}
        steps={[
          { title: "Estar en q₀ quiere decir «no acaba en 1»", note: "La máquina no sabe cuántas letras ha leído ni cuáles. Solo sabe eso, y le basta." },
          { title: "Estar en q₁ quiere decir «acaba en un 1, pero solo uno»", note: "Si ahora llega otro 1, ya son dos. Si llega un 0, hay que volver a empezar." },
          { title: "Estar en q₂ quiere decir «acaba en 11»", note: "El doble círculo es un estado de aceptación: si la palabra termina con la ficha ahí, la respuesta es sí." },
        ]}
      />
    </AnimationFrame>
  )
}

const GUESS_VIEW: Record<GuesserId, { text: string; states: State[]; edges: Edge[]; notes: { title: string; note: string } }> = {
  aa: {
    text: "Acaba en aa",
    states: [{ name: "q0", at: [0.18, 0.36] }, { name: "q1", at: [0.52, 0.36] }, { name: "q2", at: [0.86, 0.36], accepts: true }],
    edges: [{ from: "q0", to: "q0", label: "a, b" }, { from: "q0", to: "q1", label: "a" }, { from: "q1", to: "q2", label: "a" }],
    notes: { title: "Ante la duda, dos fichas", note: "En q₀, con una a, caben dos caminos: quedarse o apostar por que empieza el final. Se siguen los dos. Una ficha que no tiene por dónde seguir desaparece." },
  },
  tercera: {
    text: "La tercera por el final es a",
    states: [{ name: "q0", at: [0.14, 0.36] }, { name: "q1", at: [0.39, 0.36] }, { name: "q2", at: [0.64, 0.36] }, { name: "q3", at: [0.89, 0.36], accepts: true }],
    edges: [{ from: "q0", to: "q0", label: "a, b" }, { from: "q0", to: "q1", label: "a" }, { from: "q1", to: "q2", label: "a, b" }, { from: "q2", to: "q3", label: "a, b" }],
    notes: { title: "Cuatro estados que equivalen a ocho", note: "Cada a suelta una ficha que avanza sola. Para hacerlo con una única ficha hay que recordar las tres últimas letras, y hay ocho posibilidades." },
  },
}
const GROUPS: Record<GuesserId, string[][]> = { aa: groupsOf("aa"), tercera: groupsOf("tercera") }
const key = (states: string[]) => [...states].sort().join()
// Un autómata no determinista con todas sus fichas a la vez, y los grupos que forman.
export function ManyTokens() {
  const [id, setId] = useState<GuesserId>("aa")
  const reader = useWord()
  const { word, progress } = reader
  const { states, edges } = GUESS_VIEW[id]
  const before = tokensAfter(id, word.slice(0, -1))
  const now = tokensAfter(id, word)
  const moving = edges.filter((edge) => word && before.includes(edge.from) && edge.label.includes(word.at(-1)!))
  const lost = word ? before.filter((state) => !moving.some((edge) => edge.from === state)) : []
  const seen = new Set(Array.from({ length: word.length + 1 }, (_, i) => key(tokensAfter(id, word.slice(0, i)))))
  const accepts = now.some((state) => GUESSERS[id].accepting.includes(state))
  return (
    <AnimationFrame title="Varias fichas a la vez">
      <Choices<GuesserId> label="Lenguaje" options={(["aa", "tercera"] as const).map((value) => ({ value, text: GUESS_VIEW[value].text }))} value={id} onChange={(value) => { setId(value); reader.clear() }} />
      <Tape word={word} last={id === "aa" ? 2 : 3} />
      <Plot x={[0, 1]} y={[0, 1]} axes={false} ratio={0.3} min={150} max={180} label={`Hay fichas en ${now.join(", ")}`}>
        {(scale) => (
          <Machine
            scale={scale}
            states={states}
            edges={edges}
            start="q0"
            tokens={word ? [...moving.map((edge) => ({ edge, at: edge.to, progress })), ...(progress < 1 ? lost.map((at) => ({ at, progress: 0, className: "fill-red-500" })) : [])] : [{ at: "q0", progress: 1 }]}
          />
        )}
      </Plot>
      <Letters letters={["a", "b"]} reader={reader} />
      <div className="space-y-1.5 text-sm">
        <p>Grupos de fichas posibles:</p>
        <div className="grid min-h-[4.25rem] grid-cols-4 content-start gap-1.5">
          {GROUPS[id].map((group) => (
            <span key={key(group)} className={cn("rounded-md border py-1 text-center text-xs whitespace-nowrap tabular-nums", key(group) === key(now) ? "border-orange-500 bg-orange-500/25 font-bold" : seen.has(key(group)) ? "border-foreground/50" : "border-dashed text-muted-foreground")}>
              {"{"}{group.map((state) => state.replace("q", "")).join(",")}{"}"}
            </span>
          ))}
        </div>
      </div>
      <Readout items={[{ label: "¿Hay alguna ficha en el doble círculo?", value: accepts ? "sí" : "no", tone: accepts ? "ok" : "bad" }]} />
      <StepNotes index={id === "aa" ? 0 : 1} steps={[GUESS_VIEW.aa.notes, GUESS_VIEW.tercera.notes]} />
    </AnimationFrame>
  )
}

const TWIN_AT: Record<string, [number, number]> = { A: [0.14, 0.73], F: [0.5, 0.73], E: [0.86, 0.73], B: [0.14, 0.27], C: [0.5, 0.27], D: [0.86, 0.27] }
const TWIN_EDGES: Edge[] = [
  { from: "A", to: "B", label: "0", bend: 10 }, { from: "B", to: "A", label: "0", bend: 10 },
  { from: "A", to: "F", label: "1", bend: -9 }, { from: "F", to: "A", label: "0", bend: -9 },
  { from: "B", to: "C", label: "1", bend: 9 }, { from: "C", to: "B", label: "0", bend: 9 },
  { from: "F", to: "E", label: "1" }, { from: "C", to: "D", label: "1" },
  { from: "E", to: "D", label: "1", bend: 10 }, { from: "D", to: "E", label: "1", bend: 10 },
  { from: "E", to: "A", label: "0", bend: -44 }, { from: "D", to: "B", label: "0", bend: 44 },
]
const PAIRS = [{ value: "AF", text: "A y F" }, { value: "FE", text: "F y E" }, { value: "AB", text: "A y B" }, { value: "FC", text: "F y C" }]
// Dos fichas que leen lo mismo desde dos estados. Si una acaba en sí y la otra en no, se distinguen.
export function TellApart() {
  const [pair, setPair] = useState("AF")
  const reader = useWord()
  const { word, progress } = reader
  const places = [...pair].map((from) => ({ before: readWord(DOUBLED, from, word.slice(0, -1)), now: readWord(DOUBLED, from, word) }))
  const answers = places.map(({ now }) => DOUBLED.accepting.includes(now))
  const twins = pair === "AB" || pair === "FC"
  const apart = answers[0] !== answers[1]
  return (
    <AnimationFrame title="¿Hace falta que sean dos estados?">
      <Choices<string> label="Pareja de estados" options={PAIRS} value={pair} onChange={(value) => { setPair(value); reader.clear() }} />
      <Tape word={word} />
      <Plot x={[0, 1]} y={[0, 1]} axes={false} ratio={0.52} min={270} max={310} label={`Las fichas están en ${places.map(({ now }) => now).join(" y ")}`}>
        {(scale) => (
          <Machine
            scale={scale}
            states={Object.entries(TWIN_AT).map(([name, at]) => ({ name, at, accepts: DOUBLED.accepting.includes(name) }))}
            edges={TWIN_EDGES}
            tokens={places.map(({ before, now }, i) => ({ edge: word ? TWIN_EDGES.find((edge) => edge.from === before && edge.label === word.at(-1)) : undefined, at: now, progress: word ? progress : 1, className: i ? "fill-violet-500" : undefined }))}
          />
        )}
      </Plot>
      <Letters letters={["0", "1"]} reader={reader} />
      <Readout items={places.map(({ now }, i) => ({ label: `Desde ${pair[i]} se acaba en ${now}:`, value: answers[i] ? "sí" : "no", tone: answers[i] ? "ok" : "bad" }))} />
      <StepNotes
        index={apart ? 0 : twins ? 2 : 1}
        steps={[
          { title: "Se distinguen", note: "Con lo mismo por leer, una ficha dice sí y la otra no. Estos dos estados no se pueden juntar." },
          { title: "Busca una palabra que los separe", note: "Las dos fichas leen las mismas letras. Quieres que una acabe en un doble círculo y la otra no." },
          { title: "Por mucho que leas, contestan lo mismo", note: "Prueba lo que quieras: nadie que mire solo las respuestas puede saber en cuál de los dos estás. Sobra uno." },
        ]}
      />
    </AnimationFrame>
  )
}

const HUES = ["fill-blue-500/25 stroke-blue-600 dark:stroke-blue-400", "fill-emerald-500/25 stroke-emerald-600 dark:stroke-emerald-400", "fill-violet-500/25 stroke-violet-600 dark:stroke-violet-400"]
// Colores por pasos: dice sí / dice no, y se separa a quien se comporta distinto. Al final se funden.
export function MergeStates() {
  const [step, setStep] = useState(0)
  const [fold, setFold] = useState(0)
  const { run, stop } = useAnimation()
  const round = ROUNDS[Math.min(step, 1)]
  const hue = (name: string) => HUES[round.findIndex((block) => block.includes(name)) === round.length - 1 ? 1 : round[0].includes(name) ? 0 : 2]
  const go = (next: number) => {
    setStep(next)
    if (next === 2) run(1400, (value) => setFold(ease(value)))
    else {
      stop()
      setFold(0)
    }
  }
  const done = fold >= 1
  const states: State[] = done
    ? LINE.map((state, i) => ({ ...state, name: ["AB", "FC", "ED"][i], className: HUES[[0, 2, 1][i]] }))
    : Object.entries(TWIN_AT).map(([name, [x, y]]) => ({ name, at: mix([x, y], [LINE["AFE".includes(name) ? "AFE".indexOf(name) : "BCD".indexOf(name)].at[0], 0.5], fold) as [number, number], accepts: DOUBLED.accepting.includes(name), className: hue(name) }))
  const names: Record<string, string> = { q0: "AB", q1: "FC", q2: "ED" }
  return (
    <AnimationFrame title="De seis estados a tres">
      <Plot x={[0, 1]} y={[0, 1]} axes={false} ratio={0.52} min={270} max={310} label={done ? "Quedan tres estados" : `Seis estados en ${round.length} grupos`}>
        {(scale) => <Machine scale={scale} states={states} edges={done ? LINE_EDGES.map((edge) => ({ ...edge, from: names[edge.from], to: names[edge.to] })) : TWIN_EDGES} faded={fold > 0 && !done} />}
      </Plot>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={step === 2} onClick={() => go(step + 1)}>Paso siguiente</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={step === 0} onClick={() => go(0)}>Volver al principio</Button>
      </div>
      <Readout items={[{ label: "Grupos:", value: round.length, tone: "exact" }, { label: "Estados:", value: done ? 3 : 6, tone: "moving" }]} />
      <StepNotes
        index={step}
        steps={[
          { title: "Primero, dos colores", note: "Los que dicen sí (D y E) y los que dicen no. Entre un color y otro ya hay diferencia sin leer nada." },
          { title: "Dentro del mismo color, ¿van al mismo sitio?", note: "Con un 1, F y C llegan a los que dicen sí. A y B, no. Se separan. Si se repite la pregunta ya no cambia nada." },
          { title: "Los que comparten color se funden", note: "Sale el autómata de tres estados del principio. No hay otro más pequeño que haga lo mismo." },
        ]}
      />
    </AnimationFrame>
  )
}
