"use client"

import { useState } from "react"
import { confused, countWithStack, EXPRESSIONS, grammarMoves, landing, layTree, type TreeNode } from "@/lib/animations/discrete"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Arrow, Choices, pathOf, Plot, Readout, Slider, TimeControl, useClock, type Scale } from "./plot"

const LETTERS = 12
const power = (n: number) => (n === 1 ? "" : [...String(n)].map((digit) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(digit)]).join(""))
// Un autómata que solo lee aes acaba dando vueltas: dos cantidades distintas caen en el mismo estado.
export function FiniteForgets() {
  const [states, setStates] = useState(5)
  const clock = useClock(LETTERS, 7)
  const read = Math.floor(clock.t + 1e-9)
  const loop = states - 1
  const spot = (state: number): [number, number] => {
    if (state === 0) return [-1.75, 0]
    const angle = Math.PI - (2 * Math.PI * (state - 1)) / loop
    return [0.35 + 0.72 * Math.cos(angle), 0.72 * Math.sin(angle)]
  }
  const [from, to] = [spot(landing(states, read)), spot(landing(states, Math.min(read + 1, LETTERS)))]
  const part = clock.t - read
  const [i, j] = confused(states)
  return (
    <AnimationFrame title="Una máquina que solo lee aes">
      <Plot x={[-2.2, 1.9]} y={[-1.2, 1.2]} axes={false} ratio={0.56} min={220} max={320} label={`Tras ${read} aes está en el estado ${landing(states, read) + 1} de ${states}`}>
        {(scale) => {
          const at = (state: number) => ({ x: spot(state)[0], y: spot(state)[1] })
          const link = (a: number, b: number) => {
            const [[x1, y1], [x2, y2]] = [spot(a), spot(b)]
            const cut = 17 / Math.hypot(scale.px(x2) - scale.px(x1), scale.py(y2) - scale.py(y1))
            return <Arrow key={a} scale={scale} from={[x1 + (x2 - x1) * cut, y1 + (y2 - y1) * cut]} to={[x2 - (x2 - x1) * cut, y2 - (y2 - y1) * cut]} width={2} className="stroke-foreground/45" />
          }
          return (
            <>
              {Array.from({ length: states }, (_, state) => link(state, state === loop ? 1 : state + 1))}
              {Array.from({ length: states }, (_, state) => {
                const visits = Array.from({ length: read + 1 }, (_, n) => n).filter((n) => landing(states, n) === state)
                const { x, y } = at(state)
                const [cx, cy] = [scale.px(x), scale.py(y)]
                const away = state === 0 ? [0, -1] : [Math.cos(Math.PI - (2 * Math.PI * (state - 1)) / loop), -Math.sin(Math.PI - (2 * Math.PI * (state - 1)) / loop)]
                const twice = visits.length > 1
                return (
                  <g key={state}>
                    <circle cx={cx} cy={cy} r={13} className="fill-background" />
                    <circle cx={cx} cy={cy} r={13} strokeWidth={2} className={twice ? "fill-red-500/25 stroke-red-500" : "fill-blue-500/10 stroke-blue-600 dark:stroke-blue-400"} />
                    <text x={cx + (state === 1 ? -4 : away[0] * 20)} y={state === 1 ? cy + 30 : cy + 5 + away[1] * 25} textAnchor={state === 1 ? "end" : away[0] > 0.3 ? "start" : away[0] < -0.3 ? "end" : "middle"} fontSize={13} className={twice ? "fill-red-600 font-bold dark:fill-red-400" : "fill-muted-foreground"}>{visits.join(", ")}</text>
                  </g>
                )
              })}
              <circle cx={scale.px(from[0] + (to[0] - from[0]) * part)} cy={scale.py(from[1] + (to[1] - from[1]) * part)} r={7.5} strokeWidth={2} className="fill-orange-500 stroke-background" />
            </>
          )
        }}
      </Plot>
      <TimeControl clock={clock} play="Leer aes" label={() => `${read} aes leídas`} />
      <Slider label={`Una máquina de ${states} estados`} value={states} range={[4, 7]} step={1} onChange={(value) => { setStates(value); clock.set(0) }} />
      <StepNotes
        index={read >= j ? 1 : 0}
        steps={[
          { title: "Junto a cada estado, cuántas aes llevaba al pasar", note: "Hay un número finito de estados y las aes no se acaban. Tarde o temprano tiene que repetir." },
          { title: `Ya confunde ${i} a con ${j} aes`, note: `Las dos veces está en el mismo estado, así que lo que lea después recibe la misma respuesta: contesta igual a ab que a a${power(j)}b. Una de las dos está mal.` },
        ]}
      />
    </AnimationFrame>
  )
}

const WORDS = ["aaabbb", "aaabb", "aabbb", "abab"].map((value) => ({ value, text: value }))
const VERDICTS = {
  sí: { title: "Se vacía justo al acabar: sí", note: "Cada b ha quitado la ficha de una a. No sobra ni falta ninguna." },
  "sobran a": { title: "La palabra se acaba y quedan fichas: no", note: "Hay aes sin su b." },
  "sobran b": { title: "Llega una b y no hay nada que quitar: no", note: "Hay más bes que aes. La máquina se para sin terminar de leer." },
  desorden: { title: "Llega una a cuando ya se estaban quitando fichas: no", note: "Las cantidades cuadran, pero el orden no. La máquina está en otro estado, donde solo admite bes." },
}
// Una ficha por cada a y una menos por cada b.
export function StackCounter() {
  const [word, setWord] = useState("aaabbb")
  const clock = useClock(1, 4)
  const { heights, verdict } = countWithStack(word)
  const steps = heights.length - 1
  const time = clock.t * steps
  const read = Math.floor(time + 1e-9)
  const height = heights[read]
  const over = clock.t >= 1
  return (
    <AnimationFrame title="Contar con una pila">
      <Choices<string> label="Palabra" options={WORDS} value={word} onChange={(value) => { setWord(value); clock.set(0) }} />
      <div className="flex gap-1.5">
        {[...word].map((letter, i) => <span key={i} className={cn("grid size-8 place-items-center rounded border font-mono text-sm", i < read ? "text-muted-foreground opacity-50" : i === read ? (over ? "border-red-500 bg-red-500/20 font-bold" : "border-orange-500 bg-orange-500/20 font-bold") : "")}>{letter}</span>)}
      </div>
      <Plot x={[-2.6, 6.4]} y={[-0.75, 3.6]} axes={false} ratio={0.46} min={200} max={290} label={`Tras ${read} letras hay ${height} fichas en la pila`}>
        {(scale) => (
          <>
            <path d={pathOf([{ x: -2.25, y: 3.3 }, { x: -2.25, y: 0 }, { x: -0.95, y: 0 }, { x: -0.95, y: 3.3 }], scale)} fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-foreground/60" />
            {Array.from({ length: height }, (_, k) => (
              <g key={k}>
                <rect x={scale.px(-2.12)} width={scale.px(-1.08) - scale.px(-2.12)} y={scale.py(k + 0.95)} height={scale.py(0) - scale.py(0.85)} rx={4} className="fill-orange-500/70" />
                <text x={scale.px(-1.6)} y={scale.py(k + 0.52) + 5} textAnchor="middle" fontSize={14} className="fill-foreground font-medium">A</text>
              </g>
            ))}
            {[0, 1, 2, 3].map((mark) => <line key={mark} x1={scale.px(0)} x2={scale.px(6.2)} y1={scale.py(mark)} y2={scale.py(mark)} className={mark ? "stroke-border" : "stroke-foreground/50"} />)}
            {[...word].map((letter, k) => <text key={k} x={scale.px(k + 0.5)} y={scale.height - 7} textAnchor="middle" fontSize={13} className={k < read ? "fill-foreground font-medium" : "fill-muted-foreground"}>{letter}</text>)}
            <path d={pathOf([...heights.slice(0, read + 1).map((y, x) => ({ x, y })), ...(read < steps ? [{ x: time, y: height + (heights[read + 1] - height) * (time - read) }] : [])], scale)} fill="none" strokeWidth={3} strokeLinejoin="round" className="stroke-orange-500" />
            <circle cx={scale.px(time)} cy={scale.py(read < steps ? height + (heights[read + 1] - height) * (time - read) : height)} r={5.5} className={over ? (verdict === "sí" ? "fill-emerald-500" : "fill-red-500") : "fill-orange-500"} />
          </>
        )}
      </Plot>
      <TimeControl clock={clock} play="Leer" label={() => `${read} de ${word.length} letras`} />
      <StepNotes
        index={over ? 1 + Object.keys(VERDICTS).indexOf(verdict) : 0}
        steps={[{ title: "Cada a pone una ficha, cada b quita una", note: "A la izquierda, la pila. A la derecha, su altura según avanza la palabra." }, ...Object.values(VERDICTS)]}
      />
    </AnimationFrame>
  )
}

const DEPTH = 4
// La pila que sale de la gramática S → ab | aSb, y el árbol de derivación que va creciendo.
export function GrowingTree() {
  const [n, setN] = useState(3)
  const clock = useClock(1, 6)
  const moves = grammarMoves(n)
  const { stack, read, rows, note, rule } = moves[Math.min(Math.floor(clock.t * (moves.length - 1) + 1e-9), moves.length - 1)]
  const word = "a".repeat(n) + "b".repeat(n)
  const matched = (row: number, letter: "a" | "b") => (letter === "a" ? row < read : 2 * n - 1 - row < read)
  return (
    <AnimationFrame title="La gramática mueve la pila">
      <div className="flex min-h-8 gap-1.5">
        {[...word].map((letter, i) => <span key={i} className={cn("grid size-8 place-items-center rounded border font-mono text-sm", i < read ? "border-emerald-500 bg-emerald-500/15" : i === read ? "border-orange-500 bg-orange-500/20 font-bold" : "")}>{letter}</span>)}
      </div>
      <Plot x={[-3.6, 2.2]} y={[-DEPTH - 0.4, 0.5]} axes={false} ratio={0.62} min={250} max={340} label={`Pila: ${stack || "vacía"}. Letras leídas: ${read}`}>
        {(scale) => {
          const unit = (scale.py(-DEPTH) - scale.py(0)) / 6
          const floor = scale.py(-DEPTH - 0.15)
          const letter = (text: string, x: number, y: number, lit: boolean, strong = false) => (
            <g key={`${text}${x}${y}`}>
              <circle cx={scale.px(x)} cy={scale.py(y)} r={13} className="fill-background" />
              <circle cx={scale.px(x)} cy={scale.py(y)} r={13} strokeWidth={1.75} className={strong ? "fill-blue-500/15 stroke-blue-600 dark:stroke-blue-400" : lit ? "fill-emerald-500/25 stroke-emerald-600 dark:stroke-emerald-400" : "fill-transparent stroke-foreground/40"} />
              <text x={scale.px(x)} y={scale.py(y) + 5} textAnchor="middle" fontSize={14} className="fill-foreground font-medium">{text}</text>
            </g>
          )
          const line = (x1: number, y1: number, x2: number, y2: number) => <line key={`${x1}${y1}${x2}${y2}`} x1={scale.px(x1)} y1={scale.py(y1)} x2={scale.px(x2)} y2={scale.py(y2)} strokeWidth={1.75} className="stroke-foreground/40" />
          return (
            <>
              <path d={`M${scale.px(-3.2)} ${scale.py(0.2)}V${floor}H${scale.px(-2.1)}V${scale.py(0.2)}`} fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-foreground/60" />
              {[...stack].reverse().map((symbol, k, all) => (
                <g key={k}>
                  <rect x={scale.px(-3.1)} width={scale.px(-2.2) - scale.px(-3.1)} y={floor - (k + 1) * unit - 1} height={unit - 3} rx={4} className={symbol === "S" ? "fill-blue-500/60" : k === all.length - 1 ? "fill-orange-500/80" : "fill-orange-500/40"} />
                  <text x={scale.px(-2.65)} y={floor - (k + 0.5) * unit + 3} textAnchor="middle" fontSize={14} className="fill-foreground font-medium">{symbol}</text>
                </g>
              ))}
              {Array.from({ length: rows }, (_, row) => [line(0, -row, -1, -row - 1), line(0, -row, 1, -row - 1), row < n - 1 && line(0, -row, 0, -row - 1)])}
              {letter("S", 0, 0, false, true)}
              {Array.from({ length: rows }, (_, row) => [letter("a", -1, -row - 1, matched(row, "a")), letter("b", 1, -row - 1, matched(row, "b")), row < n - 1 && letter("S", 0, -row - 1, false, true)])}
            </>
          )
        }}
      </Plot>
      <TimeControl clock={clock} play="Leer" label={() => `Paso ${moves.findIndex((move) => move.read === read && move.rows === rows)} de ${moves.length - 1}`} />
      <Slider label={`Palabra con ${n} a y ${n} b`} value={n} range={[1, DEPTH]} step={1} onChange={(value) => { setN(value); clock.set(0) }} />
      <StepNotes
        index={!stack ? 4 : note === "inicio" ? 0 : note === "regla" ? (rule === "S → ab" ? 2 : 1) : 3}
        steps={[
          { title: "Empieza con una S en la pila", note: "La S es una promesa: «aquí va una palabra del lenguaje». Hay dos reglas para cumplirla, S → ab y S → aSb." },
          { title: "Arriba hay una S: se cambia por aSb", note: "No se lee nada. En el árbol, a esa S le salen tres hijos." },
          { title: "Arriba hay una S: se cambia por ab", note: "Es la regla que termina: ya no quedan más S." },
          { title: "Arriba hay una letra: tiene que ser la que toca leer", note: "Coinciden, así que se quita de la pila y se tacha de la palabra (en verde)." },
          { title: "Pila vacía y palabra leída: sí", note: "Las hojas del árbol, de izquierda a derecha, son la palabra. La pila ha ido guardando las b que faltaban por cerrar." },
        ]}
      />
    </AnimationFrame>
  )
}

function TreePicture({ nodes, level, scale }: { nodes: TreeNode[]; level: number; scale: Scale }) {
  return (
    <>
      {nodes.flatMap(({ at, children }, i) => children.map(([x, y], k) => <line key={`${i}-${k}`} x1={scale.px(at[0])} y1={scale.py(-at[1])} x2={scale.px(x)} y2={scale.py(-y)} strokeWidth={1.75} className="stroke-foreground/40" />))}
      {nodes.map(({ text, value, height, at }, i) => {
        const ready = height > 0 && level >= height
        return (
          <g key={i}>
            <circle cx={scale.px(at[0])} cy={scale.py(-at[1])} r={16} className="fill-background" />
            <circle cx={scale.px(at[0])} cy={scale.py(-at[1])} r={16} strokeWidth={2} className={ready ? "fill-orange-500/30 stroke-orange-500" : height ? "fill-blue-500/10 stroke-blue-600 dark:stroke-blue-400" : "fill-transparent stroke-foreground/40"} />
            <text x={scale.px(at[0])} y={scale.py(-at[1]) + (text === "·" && !ready ? 9 : 5)} textAnchor="middle" fontSize={text === "·" && !ready ? 28 : 15} className={ready ? "fill-foreground font-bold" : "fill-foreground"}>{ready ? value : text}</text>
          </g>
        )
      })}
    </>
  )
}
const TREES = EXPRESSIONS.map(({ id, trees }) => ({ id, nodes: trees.map(layTree) }))
// Dos árboles para la misma expresión: al calcular desde las hojas no dan lo mismo.
export function TwoTrees() {
  const [id, setId] = useState("suma")
  const [grammar, setGrammar] = useState<"libre" | "niveles">("libre")
  const clock = useClock(2, 3)
  const level = Math.floor(clock.t + 1e-9)
  const { nodes } = TREES.find((item) => item.id === id)!
  const results = nodes.map((tree) => tree[tree.length - 1].value)
  const strict = grammar === "niveles"
  return (
    <AnimationFrame title="La misma expresión, dos árboles">
      <Choices<string> label="Expresión" options={EXPRESSIONS.map((item) => ({ value: item.id, text: item.text }))} value={id} onChange={(value) => { setId(value); clock.set(0) }} />
      <div className="grid grid-cols-2 gap-3">
        {nodes.map((tree, i) => (
          <div key={i} className={cn("min-w-0 space-y-1.5 text-center text-sm transition-opacity", strict && i === 1 && "opacity-25")}>
            <Plot x={[-0.85, 4.85]} y={[-2.5, 0.5]} axes={false} ratio={0.75} min={150} max={230} label={`Árbol ${i + 1}: da ${results[i]}`}>
              {(scale) => <TreePicture nodes={tree} level={level} scale={scale} />}
            </Plot>
            <p>Da <strong className={level === 2 ? (i ? "text-red-600 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400") : "text-muted-foreground"}>{level === 2 ? results[i] : "?"}</strong></p>
          </div>
        ))}
      </div>
      <TimeControl clock={clock} play="Calcular" label={() => "De las hojas a la raíz"} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
        <span>Reglas:</span>
        <Choices<"libre" | "niveles"> label="Gramática" options={[{ value: "libre", text: "Una sola variable" }, { value: "niveles", text: "Con niveles" }]} value={grammar} onChange={setGrammar} />
      </div>
      <Readout items={[{ label: "Árboles posibles:", value: strict ? 1 : 2, tone: strict ? "ok" : "bad" }]} />
      <StepNotes
        index={strict ? 1 : 0}
        steps={[
          { title: "E → E + E | E − E | E · E | número", note: "La regla no dice qué operación va arriba. Salen dos árboles con las mismas hojas, y la gramática es ambigua." },
          { title: "Expresión, término y factor", note: "Una expresión suma o resta términos, y un término multiplica factores. Así el producto queda siempre más abajo, y las restas se agrupan por la izquierda. Solo queda un árbol." },
        ]}
      />
    </AnimationFrame>
  )
}
