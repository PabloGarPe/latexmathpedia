"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { BOARD, CARD_RULES, cardMistakes, CELLS, isDark, MISSING, mostDominoes, MUST_TURN, touching, type CardStory, type Domino } from "@/lib/animations/classics"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Plot, Slider, TimeControl, useClock } from "./plot"
import { Stats } from "./tec-diode"

const pct = (cells: number) => `${(100 * cells) / BOARD}%`
// Un tablero sin dos esquinas opuestas para rellenar con fichas de dominó. Los colores, al final, dan la respuesta.
export function DominoBoard() {
  const [dominoes, setDominoes] = useState<Domino[]>([])
  const [first, setFirst] = useState<number | null>(null)
  const [painted, setPainted] = useState(false)
  const covered = new Set(dominoes.flat())
  const free = CELLS.filter((cell) => !covered.has(cell))
  const [dark, light] = [free.filter(isDark).length, free.filter((cell) => !isDark(cell)).length]
  const stuck = dominoes.length > 0 && !free.some((a) => free.some((b) => touching(a, b)))

  const press = (cell: number) => {
    if (covered.has(cell)) {
      setDominoes(dominoes.filter((domino) => !domino.includes(cell)))
      return setFirst(null)
    }
    if (first !== null && touching(first, cell)) {
      setDominoes([...dominoes, [Math.min(first, cell), Math.max(first, cell)]])
      return setFirst(null)
    }
    setFirst(first === cell ? null : cell)
  }
  return (
    <AnimationFrame title="Tapa el tablero con fichas de dominó">
      <div className="relative mx-auto aspect-square w-full max-w-sm">
        <div className="grid size-full grid-cols-8 grid-rows-8">
          {Array.from({ length: BOARD * BOARD }, (_, cell) =>
            MISSING.includes(cell) ? (
              <span key={cell} />
            ) : (
              <button
                key={cell}
                type="button"
                aria-label={`Fila ${Math.floor(cell / BOARD) + 1}, columna ${(cell % BOARD) + 1}${covered.has(cell) ? ", tapada" : ""}`}
                aria-pressed={first === cell}
                onClick={() => press(cell)}
                className={cn("cursor-pointer border border-foreground/25 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", painted && isDark(cell) ? "bg-foreground/45" : "bg-background", first === cell && "bg-orange-500/50")}
              />
            ),
          )}
        </div>
        {dominoes.map(([a, b]) => {
          const [row, column] = [Math.floor(a / BOARD), a % BOARD]
          const wide = b === a + 1
          return (
            <span key={a} aria-hidden="true" className="pointer-events-none absolute p-[3px]" style={{ top: pct(row), left: pct(column), width: pct(wide ? 2 : 1), height: pct(wide ? 1 : 2) }}>
              <span className={cn("grid size-full rounded-md border-2 border-blue-600 dark:border-blue-400", painted ? "bg-blue-500/25" : "bg-blue-500/50")} />
            </span>
          )
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant={painted ? "default" : "outline"} aria-pressed={painted} className="cursor-pointer" onClick={() => setPainted(!painted)}>Pintar como un ajedrez</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => { setDominoes(mostDominoes()); setFirst(null) }}>Poner todas las que caben</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => { setDominoes([]); setFirst(null) }}>Vaciar</Button>
      </div>
      <Stats items={[{ label: "Fichas", value: `${dominoes.length} de 31` }, { label: "Libres", value: free.length }, { label: "Oscuras y claras", value: painted ? `${dark} y ${light}` : "—", className: painted ? "text-orange-700 dark:text-orange-400" : undefined }]} />
      <StepNotes
        index={painted ? 2 : stuck ? 1 : 0}
        steps={[
          { title: "62 casillas y 31 fichas: salen las cuentas", note: "Pulsa una casilla y luego la de al lado para poner una ficha. Pulsa una ficha para quitarla." },
          { title: "No caben más, y quedan huecos", note: "¿Es mala suerte o no se puede? Probar todas las maneras llevaría muchísimo. Pinta el tablero." },
          { title: "Cada ficha tapa una oscura y una clara", note: "Al quitar dos esquinas opuestas se han ido dos del mismo color: hay 30 de uno y 32 del otro. Pongas como pongas las fichas, siempre sobran dos iguales." },
        ]}
      />
    </AnimationFrame>
  )
}

const WHY: Record<CardStory, string> = {
  letras: "La E, por si detrás hay un impar, y el 7, por si detrás hay una vocal. De la K la regla no dice nada, y detrás del 4 puede haber cualquier letra: la regla no pide que los pares lleven vocal.",
  bar: "La cerveza, para ver la edad, y los 16 años, para ver qué bebe. A quien bebe zumo o tiene 25 años no hay nada que mirarle.",
}
const INTRO: Record<CardStory, string> = { letras: "una letra por un lado y un número por el otro", bar: "lo que bebe alguien por un lado y su edad por el otro" }
const BACKS: Record<CardStory, string[]> = { letras: ["4", "7", "B", "A"], bar: ["30 años", "12 años", "agua", "zumo"] }
// La prueba de Wason: la misma pregunta con letras y en un bar.
export function FourCards() {
  const [story, setStory] = useState<CardStory>("letras")
  const [picked, setPicked] = useState([false, false, false, false])
  const [checked, setChecked] = useState(false)
  const { missing, extra } = cardMistakes(picked)
  const right = missing.length + extra.length === 0
  const { cards } = CARD_RULES[story]
  const reset = (next: CardStory) => {
    setStory(next)
    setPicked([false, false, false, false])
    setChecked(false)
  }
  return (
    <AnimationFrame title="¿A cuáles hay que darles la vuelta?">
      <Choices label="Historia" options={[{ id: "letras", text: "Con letras" }, { id: "bar", text: "En un bar" }]} value={story} onChange={reset} />
      {/* Los dos enunciados ocupan el mismo hueco, para que al cambiar de historia no salte lo de debajo. */}
      <div className="grid text-sm">
        {(Object.keys(CARD_RULES) as CardStory[]).map((key) => (
          <p key={key} aria-hidden={key !== story} className={cn("col-start-1 row-start-1", key !== story && "invisible")}>
            Cada carta tiene {INTRO[key]}. Regla: <strong>{CARD_RULES[key].rule}</strong>
          </p>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {cards.map((card, i) => {
          const turned = checked && MUST_TURN[i]
          return (
            <button
              key={card}
              type="button"
              aria-pressed={picked[i]}
              disabled={checked}
              onClick={() => setPicked(picked.map((value, k) => (k === i ? !value : value)))}
              className={cn(
                "flex h-28 min-w-0 flex-col items-center justify-center gap-1 rounded-lg border-2 px-0.5 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                !checked && "cursor-pointer",
                checked ? (MUST_TURN[i] ? "border-emerald-500 bg-emerald-500/15" : picked[i] ? "border-red-500 bg-red-500/10" : "border-border") : picked[i] ? "border-orange-500 bg-orange-500/15" : "border-border bg-background",
              )}
            >
              <span className={cn("font-semibold", story === "letras" ? "text-3xl" : "text-sm")}>{card}</span>
              <span className={cn("text-xs text-muted-foreground", !turned && "invisible")}>detrás: {BACKS[story][i]}</span>
            </button>
          )
        })}
      </div>
      <Button type="button" size="sm" className="cursor-pointer" disabled={!checked && !picked.includes(true)} onClick={() => (checked ? reset(story) : setChecked(true))}>
        {checked ? "Otra vez" : "Comprobar"}
      </Button>
      <StepNotes
        index={!checked ? 0 : (right ? 1 : 2) + (story === "bar" ? 2 : 0)}
        steps={[
          { title: "Marca solo las imprescindibles", note: "Las que hay que girar sí o sí para saber si la regla se cumple." },
          { title: "✓ Esas dos, y solo esas", note: WHY.letras },
          { title: missing.includes(3) && !missing.includes(0) ? "Te falta la última" : "No son esas", note: WHY.letras },
          { title: "✓ Esas dos, y solo esas", note: WHY.bar },
          { title: "No son esas", note: WHY.bar },
        ]}
      />
    </AnimationFrame>
  )
}

const CELL_GAP = 1.5
// La escalera 1 + 2 + … + n y su copia girada, que encajan en un rectángulo.
export function StairsSum() {
  const [n, setN] = useState(6)
  const clock = useClock(1, 2.5)
  const joined = clock.t > 0.999
  const k = clock.t < 0.5 ? 2 * clock.t ** 2 : 1 - (2 - 2 * clock.t) ** 2 / 2
  const steps = Array.from({ length: n }, (_, i) => Array.from({ length: i + 1 }, (_, j) => [i, j])).flat()
  return (
    <AnimationFrame title="Sumar una escalera">
      <div className="mx-auto w-full max-w-sm">
        <Plot x={[-1, n + 1]} y={[-0.5, n + 1.5]} ratio={1} min={0} max={420} axes={false} label={`Escalera de ${n} columnas y su copia girada`}>
          {({ px, py }) => {
            const size = px(1) - px(0) - CELL_GAP
            const square = (x: number, y: number, key: string, className: string) => <rect key={key} x={px(x)} y={py(y + 1)} width={size} height={size} rx={2} className={className} />
            return (
              <>
                {steps.map(([i, j]) => square(i, j, `${i}-${j}`, "fill-blue-500"))}
                {/* La copia: girada media vuelta, baja hasta encajar. */}
                {steps.map(([i, j]) => square(n - 1 - i, n - j + (1 - k) * (n + 1.5), `c${i}-${j}`, "fill-orange-500"))}
              </>
            )
          }}
        </Plot>
      </div>
      <Slider label={<>Hasta dónde sumas: <strong>{n}</strong></>} value={n} range={[2, 12]} step={1} onChange={setN} />
      <TimeControl clock={clock} play="Traer la copia" label={() => "Encajar la copia"} />
      <Stats items={[{ label: `1 + 2 + … + ${n}`, value: (n * (n + 1)) / 2, className: "text-blue-700 dark:text-blue-400" }, { label: "Rectángulo entero", value: joined ? `${n} × ${n + 1} = ${n * (n + 1)}` : "—", className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={joined ? 1 : 0}
        steps={[
          { title: "Cada columna tiene un cuadrado más", note: "Se puede contar uno a uno. Pero si llega hasta 100, mejor pensar un poco." },
          { title: "✓ Dos escaleras son un rectángulo", note: "Contar un rectángulo es multiplicar, y la escalera es la mitad. Con 100 columnas: 100 × 101 / 2 = 5050, sin sumar nada." },
        ]}
      />
    </AnimationFrame>
  )
}
