"use client"

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Minus, Plus } from "lucide-react"
import { Stepper } from "@/components/tools/stepper"
import { Button } from "@/components/ui/button"
import { BUYERS, CONDITIONS, earnedSum, fanOut, filterInOn, filterInWhere, JOIN_KINDS, joinSteps, SELLERS, type ConditionId, type FilteredRow, type JoinKind, type JoinStep } from "@/lib/animations/sql"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Caption, Head, Row, Sql, type Tone } from "./bd-parts"
import { Choices, Readout, Slider } from "./plot"

// Todas las parejas posibles en una cuadrícula: la condición del JOIN enciende unas cuantas.
export function PairGrid() {
  const [id, setId] = useState<ConditionId>("id")
  const [[row, column], setPair] = useState([1, 0])
  const condition = CONDITIONS.find((option) => option.value === id)!
  const lit = SELLERS.flatMap((v) => BUYERS.filter((c) => condition.fits(v, c))).length
  const [seller, buyer] = [SELLERS[row], BUYERS[column]]
  const fits = condition.fits(seller, buyer)
  return (
    <AnimationFrame title="Todas las parejas, y las que se quedan">
      <Choices label="Condición del JOIN" options={CONDITIONS.map(({ value, text }) => ({ value, text }))} value={id} onChange={setId} />
      <Sql lines={["SELECT * FROM vendedores v", ...condition.sql.split(/ (?=ON)/), "\u00a0"].slice(0, 3)} />
      <div className="grid grid-cols-[4.75rem_repeat(3,minmax(0,1fr))] gap-1.5 text-center text-xs tabular-nums sm:grid-cols-[8rem_repeat(3,minmax(0,1fr))] sm:text-sm">
        <span className="flex items-end justify-center pb-1 text-xs text-muted-foreground">v ↓ · c →</span>
        {BUYERS.map((c) => (
          <span key={c.id} className="rounded border bg-muted/40 p-1 leading-tight"><strong>{c.id}</strong><span className="block text-xs text-muted-foreground">gasta {c.spent}</span></span>
        ))}
        {SELLERS.map((v, i) => [
          <span key={v.id} className="rounded border bg-muted/40 p-1 leading-tight"><strong>{v.name} {v.id}</strong><span className="block text-xs text-muted-foreground">obtiene {v.earned}</span></span>,
          ...BUYERS.map((c, j) => {
            const ok = condition.fits(v, c)
            const chosen = i === row && j === column
            return (
              <button
                key={`${v.id}-${c.id}`}
                type="button"
                aria-pressed={chosen}
                aria-label={`${v.name} con ${c.id}: ${ok ? "entra en el resultado" : "se descarta"}`}
                onClick={() => setPair([i, j])}
                className={cn("cursor-pointer rounded border-2 px-0.5 transition-colors duration-300 motion-reduce:transition-none", ok ? "border-emerald-500/60 bg-emerald-500/20 font-semibold" : "border-dashed bg-background text-muted-foreground", chosen && "ring-2 ring-orange-500")}
              >
                {condition.check(v, c)}
              </button>
            )
          }),
        ])}
      </div>
      <Readout items={[{ label: "Filas del resultado:", value: `${lit} de ${SELLERS.length * BUYERS.length} parejas`, tone: "ok" }]} />
      <div aria-live="polite" className="space-y-1">
        <Caption>{fits ? "✓ Esta pareja es una fila del resultado" : "✗ Esta pareja se descarta"}</Caption>
        <div className="grid grid-cols-[3fr_2fr] gap-1">
          <Row cells={[seller.name, seller.earned, seller.id]} tone={fits ? "exact" : "off"} />
          <Row cells={[buyer.id, buyer.spent]} tone={fits ? "moving" : "off"} />
        </div>
      </div>
    </AnimationFrame>
  )
}

// Lleva su contenido desde la fila de la que sale hasta su sitio en el resultado.
function Fly({ from, enabled, children }: { from: string; enabled: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    const source = el?.closest("[data-join]")?.querySelector(`[data-row="${from}"]`)
    if (!el || !source || !enabled || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const [a, b] = [source.getBoundingClientRect(), el.getBoundingClientRect()]
    const animation = el.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: "none" }], { duration: 650, easing: "ease-in-out" })
    return () => animation.cancel()
    // Solo al aparecer: una fila que ya está en su sitio no vuelve a volar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <div ref={ref} className="relative z-10">{children}</div>
}

const sellerCells = ({ name, id }: (typeof SELLERS)[number]) => [name, id]
const buyerCells = ({ id, spent }: (typeof BUYERS)[number]) => [id, spent]

function noteOf(step: JoinStep, kind: JoinKind) {
  if (step.right === null) {
    const { name } = SELLERS[step.left!]
    return step.added
      ? { title: `${name} se ha quedado solo, y se queda`, note: `Ha mirado a todos y no encaja con ninguno. ${kind} JOIN conserva las filas de la izquierda: rellena con NULL lo que falta.` }
      : { title: `${name} se ha quedado solo, y desaparece`, note: `Ha mirado a todos y no encaja con ninguno. ${kind} JOIN no dice nada de él: en el resultado es como si no existiera.` }
  }
  if (step.left === null) {
    const { id } = BUYERS[step.right]
    return step.added
      ? { title: `A ${id} no lo ha elegido nadie, y se queda`, note: `${kind} JOIN conserva las filas de la derecha: esta vez los NULL aparecen en el lado de vendedores.` }
      : { title: `A ${id} no lo ha elegido nadie, y desaparece`, note: `Es una fila de la derecha, y ${kind} JOIN no promete conservarlas.` }
  }
  const [v, c] = [SELLERS[step.left], BUYERS[step.right]]
  return step.fits ? { title: `¿${v.id} = ${c.id}? Sí`, note: "Encajan: las dos mitades se juntan en una sola fila del resultado." } : { title: `¿${v.id} = ${c.id}? No`, note: "No encajan. Se pasa a la siguiente." }
}

// El JOIN como dos bucles: cada fila de la izquierda pregunta a todas las de la derecha.
export function JoinRows() {
  const [kind, setKind] = useState<JoinKind>("INNER")
  const [index, setIndex] = useState(2)
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  const steps = joinSteps(kind)
  const step = steps[index]
  const added = steps.filter((other, i) => other.added && i <= index)
  const tone = (side: "left" | "right", i: number): Tone => {
    if (step[side] === i) return step.fits ? "ok" : step.left === null || step.right === null ? (step.added ? "ok" : "bad") : "moving"
    return "idle"
  }
  return (
    <AnimationFrame title="Cada fila busca pareja">
      <Choices label="Tipo de JOIN" options={JOIN_KINDS.map((value) => ({ value, text: `${value} JOIN` }))} value={kind} onChange={setKind} />
      <Sql lines={["SELECT v.nombre, v.id, c.id, c.gastado", "FROM vendedores v", `  ${kind} JOIN compradores c`, "  ON v.id = c.id"]} />
      <div data-join="" className="space-y-3 overflow-hidden">
        <div className="grid grid-cols-2 gap-1">
          <div className="space-y-1">
            <Caption>vendedores v</Caption>
            <Head columns={["nombre", "id"]} />
            {SELLERS.map((v, i) => <div key={v.id} data-row={`v${i}`}><Row cells={sellerCells(v)} tone={tone("left", i)} /></div>)}
          </div>
          <div className="space-y-1">
            <Caption>compradores c</Caption>
            <Head columns={["id", "gastado"]} />
            {BUYERS.map((c, i) => <div key={c.id} data-row={`c${i}`}><Row cells={buyerCells(c)} tone={tone("right", i)} /></div>)}
          </div>
        </div>
        <div className="space-y-1">
          <Caption>Resultado: {added.length} {added.length === 1 ? "fila" : "filas"}</Caption>
          {/* Siempre el hueco de las cuatro filas de FULL JOIN. */}
          <div className="h-[8.5rem] space-y-1 rounded-lg border border-dashed p-1">
            {added.map(({ left, right }) => (
              <div key={`${left}-${right}`} className="grid grid-cols-2 gap-1">
                {left === null ? <Row cells={[null, null]} /> : <Fly from={`v${left}`} enabled={ready}><Row cells={sellerCells(SELLERS[left])} tone="exact" /></Fly>}
                {right === null ? <Row cells={[null, null]} /> : <Fly from={`c${right}`} enabled={ready}><Row cells={buyerCells(BUYERS[right])} tone="exact" /></Fly>}
              </div>
            ))}
          </div>
        </div>
      </div>
      <Stepper count={steps.length} index={index} onChange={setIndex} intervalMs={1300} firstNumber={1} />
      <StepNotes steps={steps.map((other) => noteOf(other, kind))} index={index} />
    </AnimationFrame>
  )
}

const PAIR = SELLERS.slice(0, 2)
const REAL = earnedSum([{ seller: 0 }, { seller: 1 }])
const FAN_KINDS = [{ value: "INNER" as const, text: "INNER JOIN" }, { value: "LEFT" as const, text: "LEFT JOIN" }]
// Una fila sale tantas veces como parejas encuentra, y al sumar se nota.
export function FanOut() {
  const [counts, setCounts] = useState([3, 1])
  const [kind, setKind] = useState<"INNER" | "LEFT">("INNER")
  const rows = fanOut(counts, kind)
  const total = earnedSum(rows)
  const repeated = rows.some((row) => row.repeated)
  const lost = PAIR.some((_, i) => !rows.some((row) => row.seller === i))
  return (
    <AnimationFrame title="Una fila sale una vez por cada pareja">
      <Choices label="Tipo de JOIN" options={FAN_KINDS} value={kind} onChange={setKind} />
      <Sql lines={["SELECT v.nombre, v.obtenido, c.gastado", "FROM vendedores v", `  ${kind} JOIN compras c ON v.id = c.id`]} />
      <div className="grid grid-cols-2 gap-2">
        {PAIR.map((seller, i) => (
          <div key={seller.id} className="space-y-1.5 rounded-lg border p-2 text-center text-xs sm:text-sm">
            <div><strong>{seller.name}</strong> obtiene {seller.earned}</div>
            <div className="flex items-center justify-center gap-2">
              <Button type="button" size="icon" variant="outline" className="size-8 cursor-pointer" aria-label={`Quitar una compra de ${seller.name}`} disabled={counts[i] === 0} onClick={() => setCounts(counts.map((count, j) => (j === i ? count - 1 : count)))}><Minus aria-hidden="true" /></Button>
              <span className="w-20 tabular-nums" aria-live="polite">{counts[i]} {counts[i] === 1 ? "compra" : "compras"}</span>
              <Button type="button" size="icon" variant="outline" className="size-8 cursor-pointer" aria-label={`Añadir una compra a ${seller.name}`} disabled={counts[i] === 3} onClick={() => setCounts(counts.map((count, j) => (j === i ? count + 1 : count)))}><Plus aria-hidden="true" /></Button>
            </div>
          </div>
        ))}
      </div>
      <div className="space-y-1">
        <Head columns={["nombre", "obtenido", "gastado"]} />
        <div className="h-[12.5rem] space-y-1 rounded-lg border border-dashed p-1">
          {rows.map((row, i) => (
            <div key={i} className="grid grid-cols-[2fr_1fr] gap-1">
              <Row cells={[PAIR[row.seller].name, PAIR[row.seller].earned]} tone={row.repeated ? "moving" : "exact"} />
              <Row cells={[row.spent]} />
            </div>
          ))}
        </div>
      </div>
      <Readout items={[{ label: "SUM(v.obtenido) =", value: total, tone: total === REAL ? "ok" : "bad" }, { label: "Lo que obtienen de verdad:", value: REAL }]} />
      <StepNotes
        index={repeated && lost ? 3 : lost ? 2 : repeated ? 1 : 0}
        steps={[
          { title: "✓ La suma cuadra", note: "Cada vendedor sale exactamente una vez. Añade una compra y mira qué pasa con su fila." },
          { title: "✗ Hay filas repetidas", note: "En naranja, copias de una fila que ya estaba. No es un error del JOIN: hay una fila por pareja. El error es sumar después una columna repetida." },
          { title: "✗ Falta alguien", note: "Quien no tiene compras no tiene pareja, y con INNER JOIN no sale. Prueba con LEFT JOIN." },
          { title: "✗ Las dos cosas a la vez", note: "Uno se repite y otro ha desaparecido. La suma falla por los dos lados." },
        ]}
      />
    </AnimationFrame>
  )
}

function FilteredTable({ title, lines, rows }: { title: string; lines: string[]; rows: FilteredRow[] }) {
  return (
    <div className="min-w-0 space-y-2">
      <Caption>{title}</Caption>
      <Sql lines={lines} />
      <Head columns={["v.nombre", "c.gastado"]} />
      <div className="space-y-1">
        {rows.map(({ seller, spent, kept }) => (
          <div key={seller} className={cn("transition-opacity duration-300 motion-reduce:transition-none", !kept && "opacity-60")}>
            <Row cells={[SELLERS[seller].name, spent]} tone={kept ? "ok" : "bad"} />
          </div>
        ))}
      </div>
      <div className="text-xs text-muted-foreground tabular-nums">Quedan {rows.filter((row) => row.kept).length} de {rows.length}</div>
    </div>
  )
}

// El mismo filtro en dos sitios: antes de rellenar con NULL o después.
export function FilterPlace() {
  const [limit, setLimit] = useState(200)
  const inWhere = filterInWhere(limit)
  return (
    <AnimationFrame title="El mismo filtro, en dos sitios">
      <Slider label={`Quédate con las compras de más de ${limit}`} value={limit} range={[0, 1200]} step={100} onChange={setLimit} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FilteredTable title="Dentro del ON" lines={["FROM vendedores v", "LEFT JOIN compradores c", "  ON v.id = c.id", `  AND c.gastado > ${limit}`]} rows={filterInOn(limit)} />
        <FilteredTable title="En el WHERE" lines={["FROM vendedores v", "LEFT JOIN compradores c", "  ON v.id = c.id", `WHERE c.gastado > ${limit}`]} rows={inWhere} />
      </div>
      <StepNotes
        index={limit === 0 ? 0 : inWhere.some((row) => row.kept) ? 1 : 2}
        steps={[
          { title: "Todas las compras pasan, y aun así falta Pedro", note: "Su gastado es NULL, y NULL > 0 no es verdadero. El LEFT JOIN lo había conservado y el WHERE lo tira." },
          { title: "A la izquierda están los tres; a la derecha, no", note: "En el ON, el filtro decide quién encaja: quien se queda sin pareja sale con NULL. En el WHERE, el filtro llega después y borra filas enteras." },
          { title: "Ninguna compra pasa", note: "En el ON todos se quedan solos, pero siguen ahí. En el WHERE no queda nadie." },
        ]}
      />
    </AnimationFrame>
  )
}
