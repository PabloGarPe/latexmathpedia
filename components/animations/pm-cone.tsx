"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { amountsFor, COLUMNS, cornersOf, costRange, crossing, fractionText, holding, inCone, mixOf, NEED, pairsOf, plus, PRICED, regionOf, rowsFor, SYSTEMS, type Pair, type Vec } from "@/lib/animations/linear-programs"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Area, Axes, Columns, Cone, Dot, GREEN, Line, NAMES, ORANGE, RED, Segment, squared, Tag } from "./pm-plane"
import { Arrow, Choices, DragPoint, format, Handle, Plot, Readout, Slider, type Range, type Scale } from "./plot"

type SystemId = keyof typeof SYSTEMS
const SYSTEM_NAMES: { value: SystemId; text: string }[] = [{ value: "uno", text: "Sistema 1" }, { value: "dos", text: "Sistema 2" }]
const A = ["a₁", "a₂", "a₃", "a₄"]
const SHADE = "fill-blue-500/15"
const LAND = "fill-blue-500/20 stroke-blue-600 dark:stroke-blue-400"
const B_TEXT = "fill-orange-700 font-semibold dark:fill-orange-400"
const pair = ([x, y]: Vec) => `(${fractionText(x)}, ${fractionText(y)})`

// Las cantidades de cada columna, una flecha detrás de otra.
function Chain({ scale, columns, amounts, className, width = 4 }: { scale: Scale; columns: Vec[]; amounts: number[]; className: (index: number) => string; width?: number }) {
  return columns.map((column, j) => {
    const from = mixOf(columns.slice(0, j), amounts)
    return amounts[j] !== 0 && <Arrow key={j} scale={scale} from={from} to={plus(from, column, amounts[j])} width={width} className={className(j)} />
  })
}

const EMPTY = [0, 0, 0, 0]
const MIX: { x: Range; y: Range } = { x: [-2, 5.4], y: [-1.5, 4.4] }
// Se eligen a mano las cantidades: con cantidades positivas solo se llega a los puntos del cono.
export function MixColumns() {
  const [id, setId] = useState<SystemId>("uno")
  const [amounts, setAmounts] = useState(EMPTY)
  const b = SYSTEMS[id]
  const tip = mixOf(COLUMNS, amounts)
  const done = Math.hypot(tip[0] - b[0], tip[1] - b[1]) < 1e-9
  const some = amounts.some(Boolean)
  return (
    <AnimationFrame title="Llega a b mezclando columnas">
      <Choices<SystemId> label="Requerimiento" options={SYSTEM_NAMES} value={id} onChange={(next) => { setId(next); setAmounts(EMPTY) }} />
      <Plot {...MIX} axes={false} ratio={0.62} min={250} max={360} label={`La mezcla da ${pair(tip)} y b es ${pair(b)}`}>
        {(box) => {
          const scale = squared(box, MIX.x, MIX.y)
          return (
            <>
              <Cone scale={scale} from={COLUMNS[0]} to={COLUMNS[3]} className={SHADE} />
              <Axes scale={scale} names={["", ""]} />
              <Columns scale={scale} columns={COLUMNS} names={A} />
              <Chain scale={scale} columns={COLUMNS} amounts={amounts} className={() => (done ? GREEN : ORANGE)} />
              <circle cx={scale.px(b[0])} cy={scale.py(b[1])} r={9} fill="none" strokeWidth={3} className={done ? GREEN : ORANGE} />
              <Tag scale={scale} at={b} shift={[0, -20]} className={done ? "fill-emerald-700 font-semibold dark:fill-emerald-400" : B_TEXT}>b</Tag>
            </>
          )
        }}
      </Plot>
      <div className="grid grid-cols-2 gap-x-6 gap-y-3">
        {amounts.map((amount, j) => <Slider key={j} label={`${NAMES[j]} = ${format(amount, 1)}`} value={amount} range={[0, 3]} step={0.1} onChange={(value) => setAmounts(amounts.map((old, k) => (k === j ? value : old)))} />)}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={!some} onClick={() => setAmounts(EMPTY)}>Vaciar</Button>
        <Readout items={[{ label: "Llevas:", value: `(${format(tip[0], 1)}; ${format(tip[1], 1)})`, tone: done ? "ok" : "moving" }, { label: "Piden:", value: pair(b) }]} />
      </div>
      <StepNotes
        index={done ? 1 : id === "uno" ? 0 : some ? 3 : 2}
        steps={[
          { title: "Sube los deslizadores hasta llegar a b", note: "Cada columna es una flecha y su x dice cuánto usas de ella. No puedes usar cantidades negativas." },
          { title: "Has encontrado una solución factible", note: "No es la única: vacía y llega con otras columnas. Hay infinitas mezclas que dan b." },
          { title: "Inténtalo ahora", note: "Las columnas son las mismas. Solo ha cambiado lo que te piden, que es (−1, 2)." },
          { title: "No hay manera", note: "Habría que ir hacia la izquierda, y ninguna columna va hacia ese lado. b está fuera del cono." },
        ]}
      />
    </AnimationFrame>
  )
}

const NEEDS: { x: Range; y: Range } = { x: [-2.4, 4.6], y: [-2.3, 4.5] }
const PLANS: { x: Range; y: Range } = { x: [-0.45, 2.6], y: [-0.4, 2.3] }
const EDGES: Vec[] = [COLUMNS[0], COLUMNS[3]]
// Cerca del borde del cono, se queda en él.
function settle(b: Vec): Vec {
  for (const ray of EDGES) {
    const size = (b[0] * ray[0] + b[1] * ray[1]) / (ray[0] ** 2 + ray[1] ** 2)
    if (size > 0.05 && Math.hypot(b[0] - ray[0] * size, b[1] - ray[1] * size) < 0.13) return [ray[0] * size, ray[1] * size]
  }
  return b
}
// El mismo problema en los dos espacios: b se sale del cono justo cuando la región factible desaparece.
export function ReachB() {
  const [raw, setRaw] = useState<Vec>(SYSTEMS.uno)
  const b = settle(raw)
  const reached = inCone(COLUMNS, b)
  const edge = reached && EDGES.some((ray) => Math.abs(ray[0] * b[1] - ray[1] * b[0]) < 1e-7)
  const rows = rowsFor(b)
  const corners = cornersOf(rows)
  const chosen = (Object.keys(SYSTEMS) as SystemId[]).find((id) => SYSTEMS[id].every((value, i) => value === b[i]))
  return (
    <AnimationFrame title="Arrastra b">
      <Choices<string> label="Requerimiento" options={SYSTEM_NAMES} value={chosen ?? ""} onChange={(id) => setRaw(SYSTEMS[id as SystemId])} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Plot {...NEEDS} axes={false} ratio={0.85} min={215} max={330} label={`b = (${format(b[0])}; ${format(b[1])}), ${reached ? "dentro" : "fuera"} del cono`}>
          {(box) => {
            const scale = squared(box, NEEDS.x, NEEDS.y)
            return (
              <>
                <Cone scale={scale} from={COLUMNS[0]} to={COLUMNS[3]} className={SHADE} />
                <Axes scale={scale} names={["", ""]} ticks={false} />
                <Columns scale={scale} columns={COLUMNS} names={A} />
                <Segment scale={scale} from={[0, 0]} to={b} width={3.5} className={reached ? ORANGE : RED} />
                <Tag scale={scale} at={b} shift={[0, -20]} className={reached ? B_TEXT : "fill-red-700 font-semibold dark:fill-red-400"}>b</Tag>
                <DragPoint scale={scale} at={b} within={{ x: [-2, 4], y: [-2, 4] }} label="Requerimiento b" className={reached ? "fill-orange-500" : "fill-red-500"} onMove={setRaw} />
              </>
            )
          }}
        </Plot>
        <Plot {...PLANS} axes={false} ratio={0.85} min={215} max={330} label={reached ? "Región factible en x₁, x₂" : "Región factible vacía"}>
          {(box) => {
            const scale = squared(box, PLANS.x, PLANS.y)
            return (
              <>
                <Area scale={scale} points={regionOf(rows, [9, 9])} className={LAND} />
                <Axes scale={scale} />
                {rows.map((row, i) => <Line key={i} scale={scale} a={row.a} b={row.b} width={1.5} dash="5 5" className={reached ? "stroke-foreground/50" : RED} />)}
                {corners.map(({ at }, i) => <Dot key={i} scale={scale} at={at} r={edge ? 7 : 5} className="fill-blue-600 dark:fill-blue-400" />)}
              </>
            )
          }}
        </Plot>
      </div>
      <Readout items={[{ label: "b:", value: `(${format(b[0], 1)}; ${format(b[1], 1)})`, tone: "moving" }, { label: "Región:", value: reached ? (edge ? "un solo punto" : "con solución") : "vacía", tone: reached ? "ok" : "bad" }]} />
      <StepNotes
        index={!reached ? 2 : edge ? 1 : 0}
        steps={[
          { title: "b está dentro del cono, así que hay región", note: "Al moverlo se mueven las paredes de la otra figura. Llévalo hasta el borde del cono y crúzalo." },
          { title: "Justo en el borde solo queda un punto", note: "En el borde solo sirve una columna, y hay una única cantidad que llega a b." },
          { title: "b se ha salido y la región ha desaparecido", note: "Es la misma noticia contada de dos formas: no hay cantidades positivas que formen b." },
        ]}
      />
    </AnimationFrame>
  )
}

const PAIRS = pairsOf(COLUMNS.length)
const PAIR_OPTIONS = PAIRS.map(([i, j], index) => ({ value: index, text: `${A[i]} ${A[j]}` }))
const ENCLOSING = holding(COLUMNS, SYSTEMS.uno).length
const WIDE: { x: Range; y: Range } = { x: [-6.7, 3.6], y: [-1.7, 6.7] }
const SPOTS: { x: Range; y: Range } = { x: [-3.6, 1.8], y: [-0.9, 2.7] }
const PLAN_ROWS = rowsFor(SYSTEMS.uno)
const PLAN_REGION = regionOf(PLAN_ROWS, [9, 9])
const zerosOf = (chosen: Pair) => COLUMNS.map((_, j) => j).filter((j) => !chosen.includes(j)) as Pair
// Con dos columnas solo hay una mezcla que da b: la solución básica, que en la otra figura es un cruce de dos paredes.
export function CornerPairs() {
  const [index, setIndex] = useState(5)
  const [seen, setSeen] = useState([5])
  const [i, j] = PAIRS[index]
  const b = SYSTEMS.uno
  const amounts = amountsFor(COLUMNS[i], COLUMNS[j], b) as Vec
  const good = amounts.every((value) => value >= 0)
  const found = seen.filter((k) => (amountsFor(COLUMNS[PAIRS[k][0]], COLUMNS[PAIRS[k][1]], b) as Vec).every((value) => value >= 0)).length
  const spot = crossing(PLAN_ROWS, zerosOf([i, j])) as Vec
  return (
    <AnimationFrame title="Solo con dos columnas">
      <Choices label="Pareja de columnas" options={PAIR_OPTIONS} value={index} onChange={(next) => { setIndex(next); if (!seen.includes(next)) setSeen([...seen, next]) }} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Plot {...WIDE} axes={false} ratio={0.85} min={225} max={330} label={`b con ${A[i]} y ${A[j]}: cantidades ${amounts.map(fractionText).join(" y ")}`}>
          {(box) => {
            const scale = squared(box, WIDE.x, WIDE.y)
            return (
              <>
                <Cone scale={scale} from={COLUMNS[i]} to={COLUMNS[j]} className={good ? "fill-emerald-500/20" : "fill-red-500/15"} />
                <Axes scale={scale} names={["", ""]} ticks={false} />
                <Columns scale={scale} columns={COLUMNS} names={A} strong={[i, j]} />
                <Chain scale={scale} columns={[COLUMNS[i], COLUMNS[j]]} amounts={amounts} width={3.5} className={(k) => (amounts[k] < 0 ? RED : GREEN)} />
                <circle cx={scale.px(b[0])} cy={scale.py(b[1])} r={9} fill="none" strokeWidth={3} className={ORANGE} />
                <Tag scale={scale} at={b} shift={[17, -10]} className={B_TEXT}>b</Tag>
              </>
            )
          }}
        </Plot>
        <Plot {...SPOTS} axes={false} ratio={0.85} min={225} max={330} label={`Punto ${pair(spot)}, ${good ? "vértice de la región" : "fuera de la región"}`}>
          {(box) => {
            const scale = squared(box, SPOTS.x, SPOTS.y)
            return (
              <>
                <Area scale={scale} points={PLAN_REGION} className={LAND} />
                <Axes scale={scale} />
                {PLAN_ROWS.map((row, k) => <Line key={k} scale={scale} a={row.a} b={row.b} width={1.5} dash="5 5" className="stroke-foreground/50" />)}
                {PAIRS.map((other, k) => <Dot key={k} scale={scale} at={crossing(PLAN_ROWS, zerosOf(other)) as Vec} r={4.5} className={seen.includes(k) ? "fill-foreground/70" : "fill-muted-foreground/40"} />)}
                <Dot scale={scale} at={spot} r={8} className={good ? "fill-emerald-600" : "fill-red-500"} />
              </>
            )
          }}
        </Plot>
      </div>
      <Readout items={[{ label: `${NAMES[i]} =`, value: fractionText(amounts[0]), tone: amounts[0] < 0 ? "bad" : "ok" }, { label: `${NAMES[j]} =`, value: fractionText(amounts[1]), tone: amounts[1] < 0 ? "bad" : "ok" }, { label: "Encierran a b:", value: `${found} de ${ENCLOSING}` }]} />
      <StepNotes
        index={!good ? 1 : found === ENCLOSING ? 2 : 0}
        steps={[
          { title: "Entre las dos encierran a b: es un vértice", note: "Las otras dos variables valen 0, así que en la otra figura estás donde se cruzan dos paredes." },
          { title: "b queda fuera de estas dos columnas", note: "Para llegar hay que usar una cantidad negativa. Es un cruce de paredes, pero fuera de la región." },
          { title: "Ya tienes los cuatro vértices", note: "Hay seis parejas. Las cuatro que encierran a b son las soluciones básicas factibles, y las otras dos no." },
        ]}
      />
    </AnimationFrame>
  )
}

type PricedId = keyof typeof PRICED
const PRICED_NAMES: { value: PricedId; text: string }[] = [{ value: "menor", text: "x₁ + 2x₂ ≤ 2" }, { value: "mayor", text: "x₁ + 2x₂ ≥ 2" }]
const COSTS: { x: Range; y: Range } = { x: [-7.8, 1.9], y: [-1.7, 3.5] }
const vectorText = ([cost, need]: Vec) => `(${fractionText(cost)}, ${fractionText(need)})`
// Con el coste delante de cada columna: a la altura que piden, el punto del cono más a la izquierda es el mínimo.
export function LeftmostMix() {
  const [id, setId] = useState<PricedId>("menor")
  const [raw, setRaw] = useState(-1)
  const columns = PRICED[id]
  const [low, high] = costRange(id)
  const z = [low, high].find((end) => Math.abs(end - raw) < 0.12) ?? raw
  const inside = z >= low && z <= high
  const best = z === low
  const recipe = holding(columns, [z, NEED])[0]
  const amounts = recipe && (amountsFor(columns[recipe[0]], columns[recipe[1]], [z, NEED]) as Vec)
  const used = columns.map((_, j) => (recipe?.includes(j) ? amounts[recipe.indexOf(j)] : 0))
  return (
    <AnimationFrame title="Lo más a la izquierda posible">
      <Choices<PricedId> label="Restricción" options={PRICED_NAMES} value={id} onChange={(next) => { setId(next); setRaw(next === "menor" ? -1 : -4) }} />
      <Plot {...COSTS} axes={false} ratio={0.5} min={215} max={330} label={`Punto (${format(z)}; 2), ${inside ? "dentro" : "fuera"} del cono`}>
        {(box) => {
          const scale = squared(box, COSTS.x, COSTS.y)
          return (
            <>
              <Cone scale={scale} from={columns[id === "menor" ? 0 : 1]} to={columns[2]} className={SHADE} />
              <Axes scale={scale} names={["coste z", ""]} ticks={false} />
              <Line scale={scale} a={[0, 1]} b={NEED} width={1.5} dash="5 5" className="stroke-foreground/50" />
              <Segment scale={scale} from={[Math.max(low, -40), NEED]} to={[high, NEED]} width={5} className="stroke-emerald-500/60" />
              <Columns scale={scale} columns={columns} names={columns.map(vectorText)} shifts={[[-14, 14], [0, -21], [30, 0]]} />
              <Chain scale={scale} columns={columns} amounts={used} className={() => ORANGE} width={3.5} />
              <Handle scale={scale} x={z} y={NEED} value={raw} range={[-7.4, 1.5]} step={0.1} label="Coste z" className={!inside ? "fill-red-500" : best ? "fill-emerald-600" : "fill-orange-500"} onMove={setRaw} />
            </>
          )
        }}
      </Plot>
      <Readout items={[{ label: "z =", value: format(z), tone: !inside ? "bad" : best ? "ok" : "moving" }, ...NAMES.slice(0, 3).map((name, j) => ({ label: `${name} =`, value: inside ? format(used[j]) : "—" }))]} />
      <StepNotes
        index={id === "menor" ? (best ? 1 : inside ? 0 : 2) : inside ? 3 : 4}
        steps={[
          { title: "Desliza el punto hacia la izquierda", note: "Cada columna lleva delante su coste. La altura del punto es lo que piden, 2, y su posición es lo que cuesta." },
          { title: "El borde del cono: z = −4 es el mínimo", note: "Aquí solo se usa la primera columna, dos veces. Más a la izquierda no llega ninguna mezcla." },
          { title: "Fuera del cono", note: "Ese coste no se consigue con ninguna mezcla que dé justo 2." },
          { title: "Por la izquierda no hay borde", note: "La tercera columna ahora apunta hacia abajo y el cono se abre. z puede bajar todo lo que quieras." },
          { title: "Fuera del cono, pero por la derecha", note: "Por ese lado sí hay un tope, z = −3. Por el otro, que es el que interesa, no." },
        ]}
      />
    </AnimationFrame>
  )
}
