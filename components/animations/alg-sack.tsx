"use client"

import { Fragment, useState } from "react"
import { bestSack, exploreSack, greedySack, MINERALS, SACK, TREE_ORDER, wayBack, type CutMode, type GreedyId } from "@/lib/animations/algorithms"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, ease, format, Plot, Readout, Slider, TimeControl, useClock } from "./plot"

const euros = (value: number) => `${format(value, Number.isInteger(value) ? 0 : 1)} €`
const RULES: { value: GreedyId; text: string }[] = [{ value: "valor", text: "Lo más valioso" }, { value: "peso", text: "Lo más ligero" }, { value: "kilo", text: "Más valor por kilo" }]
const WEIGHTS = MINERALS.map((item) => item.weight)
const TALLEST = 22
const starts = WEIGHTS.map((_, i) => WEIGHTS.slice(0, i).reduce((sum, weight) => sum + weight, 0))

// La mochila de los apuntes con tres reglas voraces. Ancho, los kilos; alto, lo que vale cada kilo.
export function GreedySack() {
  const [rule, setRule] = useState<GreedyId>("valor")
  const [cut, setCut] = useState<"si" | "no">("si")
  const [capacity, setCapacity] = useState(SACK)
  const steps = greedySack(rule, capacity, cut === "si")
  const clock = useClock(steps.length, 6, steps.length)
  const now = Math.min(Math.floor(clock.t + 1e-9), steps.length)
  const part = ease(Math.min((clock.t - now) * 1.3, 1))
  const done = steps.slice(0, now)
  const end = steps[steps.length - 1].total
  const best = cut === "si" ? greedySack("kilo", capacity, true)[steps.length - 1].total : bestSack(capacity).best
  const good = Math.abs(end - best) < 1e-9
  const rows = [
    { id: "peso", name: "Peso", cells: MINERALS.map(({ weight }) => `${weight} kg`) },
    { id: "valor", name: "Valor", cells: MINERALS.map(({ value }) => `${value} €`) },
    { id: "kilo", name: "Por kilo", cells: MINERALS.map(({ value, weight }) => `${value / weight} €`) },
  ]
  return (
    <AnimationFrame title="Elegir y no mirar atrás">
      <Choices<GreedyId> label="Regla" options={RULES} value={rule} onChange={setRule} />
      <Choices<"si" | "no"> label="Cortar minerales" options={[{ value: "si", text: "Se pueden cortar" }, { value: "no", text: "Solo enteros" }]} value={cut} onChange={setCut} />
      <div className="grid grid-cols-[auto_repeat(5,1fr)] gap-x-2 text-center text-sm tabular-nums">
        <span className="text-left text-muted-foreground">Mineral</span>
        {MINERALS.map((_, i) => <span key={i} className={cn("rounded-t", steps[now]?.item === i && "bg-orange-500/25")}>{i + 1}</span>)}
        {rows.map((row) => (
          <Fragment key={row.id}>
            <span className={cn("text-left", row.id === rule ? "font-semibold" : "text-muted-foreground")}>{row.name}</span>
            {row.cells.map((cell, i) => <span key={i} className={cn(row.id === rule && "font-semibold", steps[now]?.item === i && "bg-orange-500/25")}>{cell}</span>)}
          </Fragment>
        ))}
      </div>
      <Plot x={[0, 1]} y={[0, 1]} axes={false} ratio={0.48} min={236} max={300} label={`Dentro: ${done.filter((step) => step.kilos).map((step) => `${format(step.kilos, 0)} kg del ${step.item + 1}`).join(", ") || "nada"}`}>
        {({ width, height }) => {
          const unit = (width - 48) / 15
          const tall = (height / 2 - 20) / TALLEST
          const floors = { shelf: height / 2 - 14, sack: height - 8 }
          const left = (width - capacity * unit) / 2
          const block = (i: number, x: number, floor: number, kilos: number, className: string) => {
            const high = (MINERALS[i].value / MINERALS[i].weight) * tall
            return (
              <g key={`${className}${i}`}>
                <rect x={x + 0.75} y={floor - high} width={Math.max(kilos * unit - 1.5, 0)} height={high} rx={3} className={className} />
                <text x={x + (kilos * unit) / 2} y={floor - high / 2 + 5} textAnchor="middle" fontSize={14} className="fill-foreground font-semibold">{i + 1}</text>
              </g>
            )
          }
          const shelf = (i: number) => 8 + starts[i] * unit + i * 8
          return (
            <>
              <line x1={4} x2={width - 4} y1={floors.shelf + 1} y2={floors.shelf + 1} className="stroke-foreground/30" />
              <path d={`M${left - 2} ${floors.sack - TALLEST * tall - 4}V${floors.sack + 2}H${left + capacity * unit + 2}V${floors.sack - TALLEST * tall - 4}`} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
              {steps.map(({ item, kilos, start }, i) => {
                const { weight } = MINERALS[item]
                const missed = i < now && kilos < weight
                const rest = i < now ? weight - kilos : weight - (i === now ? kilos : 0)
                return (
                  <Fragment key={item}>
                    {rest > 0 && block(item, shelf(item) + (weight - rest) * unit, floors.shelf, rest, missed ? "fill-foreground/10" : i === now ? "fill-red-500/40" : "fill-blue-500/35")}
                    {i <= now && kilos > 0 && block(item, i < now ? left + start * unit : shelf(item) + (left + start * unit - shelf(item)) * part, i < now ? floors.sack : floors.shelf + (floors.sack - floors.shelf) * part, kilos, "fill-orange-500/65")}
                  </Fragment>
                )
              })}
            </>
          )
        }}
      </Plot>
      <TimeControl clock={clock} play="Llenar" label={() => (now < steps.length ? `Mira el mineral ${steps[now].item + 1}` : "Ya los ha mirado todos")} />
      <Slider label={`En la mochila caben ${capacity} kg`} value={capacity} range={[6, 12]} step={1} onChange={setCapacity} />
      <Readout items={[{ label: "Dentro:", value: euros(done[now - 1]?.total ?? 0), tone: "moving" }, { label: "Lo mejor posible:", value: euros(best), tone: "exact" }]} />
      <StepNotes
        index={cut === "si" ? (good ? 0 : 1) : good ? 2 : 3}
        steps={[
          { title: "No se puede hacer mejor", note: "El área de cada bloque es su valor. Con los más altos primero, no queda ningún kilo que mejorar." },
          { title: "Con esta regla se pierde dinero", note: "El área de cada bloque es su valor. Mira qué bloques altos se han quedado fuera." },
          { title: "Aquí acierta, pero no siempre", note: "Cambia los kilos que caben. Con minerales enteros, las tres reglas fallan en algún caso." },
          { title: "Aquí falla", note: "Cada elección parecía buena, pero el hueco que queda no sirve. Y ya no puede cambiar de idea." },
        ]}
      />
    </AnimationFrame>
  )
}

const { table } = bestSack(SACK)
const COLUMNS = SACK + 1
const CELLS = MINERALS.length * COLUMNS
const BACK = wayBack(table, WEIGHTS)
const PER_BACK = 4
// La tabla de la programación dinámica: se llena mirando dos casillas de la fila de arriba, y se deshace el camino.
export function SackTable() {
  const clock = useClock(CELLS + BACK.length * PER_BACK, 20, 28)
  const filled = Math.min(Math.floor(clock.t + 1e-9), CELLS)
  const filling = filled < CELLS
  const back = Math.min(Math.floor((clock.t - CELLS + 1e-9) / PER_BACK), BACK.length)
  const step = filling ? null : BACK[Math.min(back, BACK.length - 1)]
  const [row, column] = filling ? [1 + Math.floor(filled / COLUMNS), filled % COLUMNS] : [step!.row, step!.column]
  const { weight, value } = MINERALS[row - 1]
  const fits = column >= weight
  const inside = BACK.slice(0, Math.max(back, 0) + (back < BACK.length ? 1 : 0)).filter((item) => item.taken).map((item) => item.row)
  return (
    <AnimationFrame title="Una tabla que recuerda">
      <Plot x={[0, 1]} y={[0, 1]} axes={false} ratio={0.42} min={232} max={300} label={filling ? `Con los minerales del 1 al ${row} y ${column} kilos` : `Dentro están los minerales ${inside.join(", ") || "por ver"}`}>
        {({ width, height }) => {
          const [left, top] = [46, 38]
          const [w, h] = [(width - left - 4) / COLUMNS, (height - top - 4) / (MINERALS.length + 1)]
          const x = (j: number) => left + j * w
          const y = (i: number) => top + i * h
          const known = (i: number, j: number) => i === 0 || (i - 1) * COLUMNS + j < filled
          const mark = (i: number, j: number, className: string) => <rect x={x(j) + 1.5} y={y(i) + 1.5} width={w - 3} height={h - 3} rx={3} strokeWidth={2.5} className={className} />
          return (
            <>
              <text x={left + (width - left) / 2} y={14} textAnchor="middle" fontSize={12} className="fill-muted-foreground">Kilos que caben</text>
              {Array.from({ length: COLUMNS }, (_, j) => <text key={j} x={x(j) + w / 2} y={top - 6} textAnchor="middle" fontSize={12} className="fill-muted-foreground">{j}</text>)}
              {table.map((line, i) => (
                <g key={i}>
                  <text x={4} y={y(i) + h / 2 + 4} fontSize={12} className="fill-muted-foreground">{i ? `+ el ${i}` : "nada"}</text>
                  {line.map((_, j) => <rect key={j} x={x(j)} y={y(i)} width={w} height={h} className={`stroke-border ${known(i, j) ? "fill-blue-500/10" : "fill-transparent"}`} />)}
                </g>
              ))}
              {filling && mark(row - 1, column, "fill-blue-500/20 stroke-blue-600 dark:stroke-blue-400")}
              {filling && fits && mark(row - 1, column - weight, "fill-emerald-500/20 stroke-emerald-600 dark:stroke-emerald-400")}
              {filling && mark(row, column, "fill-orange-500/30 stroke-orange-500")}
              {!filling && BACK.slice(0, back + 1).map((item) => (
                <Fragment key={item.row}>
                  {item.taken && <path d={`M${x(item.column) + w / 2} ${y(item.row)}H${x(item.column - WEIGHTS[item.row - 1]) + w / 2}`} fill="none" strokeWidth={3} className="stroke-emerald-600 dark:stroke-emerald-400" />}
                  {mark(item.row, item.column, item.taken ? "fill-emerald-500/35 stroke-emerald-600 dark:stroke-emerald-400" : "fill-foreground/10 stroke-foreground/40")}
                </Fragment>
              ))}
              {table.flatMap((line, i) =>
                line.map((cell, j) => (
                  <g key={`${i}-${j}`} className={i ? "cursor-pointer" : ""} onClick={() => i && clock.set((i - 1) * COLUMNS + j)}>
                    <rect x={x(j)} y={y(i)} width={w} height={h} className="fill-transparent" />
                    {(known(i, j) || (filling && i === row && j === column)) && <text x={x(j) + w / 2} y={y(i) + h / 2 + 4} textAnchor="middle" fontSize={Math.min(13, w * 0.46)} className="fill-foreground tabular-nums">{cell}</text>}
                  </g>
                )),
              )}
            </>
          )
        }}
      </Plot>
      <TimeControl clock={clock} play="Rellenar" label={() => (filling ? `Hasta el mineral ${row}, con ${column} kg` : "De vuelta hacia arriba")} />
      <Readout items={[{ label: filling ? `Sin el ${row}:` : "La de encima:", value: euros(table[row - 1][column]), tone: "exact" }]} />
      <Readout items={[filling ? { label: `Con el ${row}:`, value: fits ? `${table[row - 1][column - weight]} + ${value} = ${table[row - 1][column - weight] + value} €` : "no cabe", tone: fits ? "ok" : "bad" } : { label: "Están dentro:", value: inside.join(", ") || "—", tone: "ok" }]} />
      <StepNotes
        index={filling ? 0 : 1}
        steps={[
          { title: "Cada casilla mira solo dos de la fila de arriba", note: "Azul, no meterlo. Verde, meterlo: tantos kilos a la izquierda como pesa, más su valor. Se queda la mayor." },
          { title: "El camino de vuelta dice qué hay dentro", note: "Si la de encima vale lo mismo, ese mineral sobra. Si no, está dentro: se restan sus kilos y se sigue subiendo." },
        ]}
      />
    </AnimationFrame>
  )
}

const DEPTH = TREE_ORDER.length
const CUTS: Record<CutMode, { text: string; title: string; note: string }> = {
  nada: { text: "Probarlo todo", title: "Las 32 mochilas posibles, una por una", note: "A la izquierda se mete el mineral y a la derecha no. Solo al llegar abajo se ve si cabía." },
  peso: { text: "Parar si no cabe", title: "Si ya pesa demasiado, no se sigue", note: "Todo lo que cuelga de un nodo rojo pesaría aún más. Ahorra algo, pero poco." },
  cota: { text: "Y si no puede ganar", title: "Si ni metiendo todo lo que falta gana, tampoco", note: "Es la poda. En gris, lo que se ha descartado sin mirar lo que tiene debajo." },
}
// El árbol de decisiones de la vuelta atrás, con y sin poda.
export function SackTree() {
  const [mode, setMode] = useState<CutMode>("nada")
  const visits = exploreSack(mode)
  const clock = useClock(1, visits.length * 0.2, 0.35)
  const now = Math.min(Math.floor(clock.t * visits.length + 1e-9), visits.length - 1)
  const over = clock.t >= 1
  const here = visits[now]
  const seen = new Map(visits.slice(0, now + 1).map((visit) => [`${visit.depth}-${visit.slot}`, visit]))
  const above = (depth: number, slot: number) => (over ? here.bestSlot !== null && here.bestSlot >> (DEPTH - depth) === slot : depth <= here.depth && here.slot >> (here.depth - depth) === slot)
  return (
    <AnimationFrame title="Probar, volver y podar">
      <Choices<CutMode> label="Cuándo parar" options={(Object.keys(CUTS) as CutMode[]).map((value) => ({ value, text: CUTS[value].text }))} value={mode} onChange={setMode} />
      <Plot x={[0, 1]} y={[0, 1]} axes={false} ratio={0.5} min={250} max={320} label={`${now + 1} nodos mirados; lo mejor hasta ahora, ${here.best} euros`}>
        {({ width, height }) => {
          const left = 34
          const x = (depth: number, slot: number) => left + ((slot + 0.5) / 2 ** depth) * (width - left - 4)
          const y = (depth: number) => 16 + (depth * (height - 30)) / DEPTH
          const radius = (depth: number) => Math.min(8, ((width - left) / 2 ** depth) * 0.4)
          return (
            <>
              {TREE_ORDER.map((item, depth) => <text key={item} x={6} y={(y(depth) + y(depth + 1)) / 2 + 4} fontSize={12} className="fill-muted-foreground">¿{item + 1}?</text>)}
              {Array.from({ length: DEPTH + 1 }, (_, depth) =>
                Array.from({ length: 2 ** depth }, (_, slot) => {
                  const visit = seen.get(`${depth}-${slot}`)
                  const hot = above(depth, slot)
                  const line = over ? "stroke-emerald-600 dark:stroke-emerald-400" : "stroke-orange-500"
                  const tone = !visit
                    ? "fill-foreground/10"
                    : hot
                      ? over ? "fill-emerald-500" : visit.state === "peso" ? "fill-red-500" : "fill-orange-500"
                      : { peso: "fill-red-500", cota: "fill-foreground/45", hoja: "fill-blue-500 dark:fill-blue-400", sigue: "fill-blue-500 dark:fill-blue-400" }[visit.state]
                  return (
                    <g key={`${depth}-${slot}`}>
                      {depth > 0 && <line x1={x(depth - 1, slot >> 1)} y1={y(depth - 1)} x2={x(depth, slot)} y2={y(depth)} strokeWidth={hot ? 2.5 : 1} className={hot ? line : visit ? "stroke-blue-500/60" : "stroke-foreground/10"} />}
                      <circle cx={x(depth, slot)} cy={y(depth)} r={radius(depth)} className={`${tone} stroke-background`} strokeWidth={1} />
                    </g>
                  )
                }),
              )}
            </>
          )
        }}
      </Plot>
      <TimeControl clock={clock} play="Buscar" label={() => (over ? "Búsqueda terminada" : `Lleva ${here.weight} kg y ${here.value} €`)} />
      <Readout items={[{ label: "Nodos mirados:", value: `${now + 1} de 63`, tone: "moving" }]} />
      <Readout items={[{ label: "Lo mejor hasta ahora:", value: here.best ? euros(here.best) : "—", tone: "ok" }]} />
      <StepNotes index={(Object.keys(CUTS) as CutMode[]).indexOf(mode)} steps={Object.values(CUTS)} />
    </AnimationFrame>
  )
}
