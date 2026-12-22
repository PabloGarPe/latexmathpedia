"use client"

import { useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { Button } from "@/components/ui/button"
import { CACHE_LINES, conflict, PER_LINE, SIZE, visit, walk, type Order } from "@/lib/animations/architecture"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices } from "./plot"

const LINES = [{ value: 4, text: "Caché de 4 líneas" }, { value: 8, text: "Caché de 8 líneas" }]
const CELLS = SIZE * SIZE
function Matrix({ order, lines, step }: { order: Order; lines: number; step: number }) {
  const { current, hit, hits, cached } = walk(order, lines, step)
  const seen = new Set(Array.from({ length: step + 1 }, (_, i) => visit(order, i)))
  return (
    <div className="min-w-0 space-y-1.5 text-center text-sm">
      <div className="font-medium">Por {order}</div>
      {/* Una columna estrecha en medio separa las dos líneas de caché de cada fila. */}
      <div style={{ gridTemplateColumns: `repeat(${PER_LINE}, minmax(0, 1fr)) 2px repeat(${PER_LINE}, minmax(0, 1fr))` }} className="grid gap-0.5" role="img" aria-label={`Por ${order}: ${hits} aciertos en ${step + 1} accesos`}>
        {Array.from({ length: CELLS }, (_, i) => (
          <span
            key={i}
            style={{ gridColumnStart: (i % SIZE) + (i % SIZE < PER_LINE ? 1 : 2) }}
            className={cn(
              "aspect-square rounded-[3px] border",
              i === current ? (hit ? "border-emerald-700 bg-emerald-500" : "border-red-700 bg-red-500") : cached.has(Math.floor(i / PER_LINE)) ? "border-sky-600 bg-sky-500/40" : seen.has(i) ? "border-transparent bg-muted-foreground/25" : "border-border",
            )}
          />
        ))}
      </div>
      <div className="tabular-nums">Aciertos: <strong>{hits}</strong> de {step + 1}</div>
      <div className="tabular-nums text-muted-foreground">{Math.round((100 * hits) / (step + 1))} %</div>
    </div>
  )
}
// La misma matriz recorrida por filas y por columnas, con lo que hay en la caché en cada momento.
export function MatrixWalk() {
  const [lines, setLines] = useState(4)
  const [step, setStep] = useState(20)
  const last = step === CELLS - 1
  return (
    <AnimationFrame title="La misma matriz, dos recorridos">
      <Choices label="Tamaño" options={LINES} value={lines} onChange={setLines} />
      <div className="mx-auto grid max-w-lg grid-cols-2 gap-4 sm:gap-6">
        <Matrix order="filas" lines={lines} step={step} />
        <Matrix order="columnas" lines={lines} step={step} />
      </div>
      <Stepper count={CELLS} index={step} onChange={setStep} intervalMs={170} label="Acceso" firstNumber={1} />
      <StepNotes
        index={!last ? 0 : lines === 4 ? 1 : 2}
        steps={[
          { title: "Azul: lo que hay ahora en la caché", note: "En rojo, un fallo: se trae de la memoria la línea entera, con 4 números seguidos. En verde, un acierto: ya estaba." },
          { title: "75 % contra 0 %", note: "Por filas, cada viaje trae tres números que se usan justo después. Por columnas, cuando vuelves a por ellos ya los has echado." },
          { title: "Empatan: 75 % los dos", note: "Con 8 líneas cabe una columna entera con sus vecinos, y siguen ahí al volver. El orden solo importa cuando no cabe todo, que es lo normal." },
        ]}
      />
    </AnimationFrame>
  )
}

const BLOCKS = [3, 11, 19, 4]
const BLOCK_COLORS: Record<number, string> = { 3: "bg-sky-600 hover:bg-sky-600", 11: "bg-orange-600 hover:bg-orange-600", 19: "bg-violet-600 hover:bg-violet-600", 4: "bg-emerald-600 hover:bg-emerald-600" }
const SHOWN = 12
const START = [3, 11, 3, 11]
// Los mismos accesos en una caché directa y en una de dos vías.
export function ConflictWays() {
  const [blocks, setBlocks] = useState(START)
  const panels = [{ name: "Directa", place: "Línea", ways: 1 }, { name: "2 vías", place: "Conj.", ways: 2 }].map((panel) => ({ ...panel, ...conflict(blocks, panel.ways) }))
  const [direct, sets] = panels.map(({ hits }) => hits[hits.length - 1])
  const recent = new Set(blocks.slice(-3)).size
  return (
    <AnimationFrame title="Dos bloques que quieren el mismo sitio">
      <div className="flex flex-wrap gap-2">
        {BLOCKS.map((block) => <Button key={block} type="button" size="sm" className={cn("cursor-pointer text-white hover:opacity-90", BLOCK_COLORS[block])} onClick={() => setBlocks([...blocks, block])}>Pedir el {block}</Button>)}
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setBlocks([])}>Vaciar</Button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {panels.map(({ name, place, ways, hits, sets: content }) => (
          <div key={name} className="min-w-0 space-y-1 text-sm">
            <div className="flex flex-wrap justify-between gap-x-2"><span className="font-medium">{name}</span><span className="tabular-nums text-muted-foreground">Aciertos: <strong className="text-foreground">{hits.filter(Boolean).length}</strong></span></div>
            <div style={{ gridTemplateRows: `repeat(${CACHE_LINES / ways}, minmax(0, 1fr))` }} className="grid h-60 gap-1">
              {content.map((slots, set) => (
                <div key={set} className="flex items-center gap-1.5 rounded border px-1.5 text-xs text-muted-foreground">
                  <span className="w-12 shrink-0 tabular-nums">{place} {set}</span>
                  <span className={cn("grid h-full flex-1 gap-1 py-0.5", ways === 2 && "grid-rows-2")}>
                    {slots.map((block, way) => <span key={way} className={cn("flex items-center justify-center rounded text-xs font-semibold", block === null ? "border border-dashed" : cn("text-white", BLOCK_COLORS[block]))}>{block}</span>)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex h-3 gap-0.5 sm:gap-1" role="img" aria-label={`Últimos accesos: ${hits.slice(-SHOWN).map((hit) => (hit ? "acierto" : "fallo")).join(", ")}`}>
              {hits.slice(-SHOWN).map((hit, i) => <span key={i} className={cn("h-3 w-full max-w-4 rounded-sm", hit ? "bg-emerald-500" : "bg-red-500")} />)}
            </div>
          </div>
        ))}
      </div>
      <StepNotes
        index={blocks.length === 0 ? 0 : direct ? 4 : sets ? 1 : recent === 3 && blocks.length > 3 ? 2 : 3}
        steps={[
          { title: "Caché vacía", note: "Los dos tienen 8 líneas. En la directa, el bloque b solo puede ir a la línea b mód 8. Con 2 vías, al conjunto b mód 4, en cualquiera de sus dos huecos." },
          { title: "En la directa se echan; con 2 vías conviven", note: "Al 3 y al 11 les toca la línea 3. Se pelean por ella mientras las otras siete están vacías. Con dos huecos caben los dos." },
          { title: "Tres para dos huecos", note: "Si pides 3, 11 y 19 en ciclo, con 2 vías también se echan. Más vías retrasan el problema, no lo quitan." },
          { title: "Fallo en las dos", note: "El bloque no estaba, o ya lo han echado. Pide otra vez uno de los anteriores." },
          { title: "Acierto en la directa", note: "Nadie ha pedido entretanto otro bloque que vaya a su misma línea. El 4, por ejemplo, no molesta a nadie." },
        ]}
      />
    </AnimationFrame>
  )
}
