"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { bestColors, clashes, crossings, degreesOf, FIGURES, KNOTS, PALETTES, penAt, type Drawing, type FigureId, type KnotId, type PaletteId, type Point } from "@/lib/animations/discrete"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Arrow, Choices, DragPoint, ease, mix, Plot, Readout, Slider, useAnimation, type Range, type Scale } from "./plot"

const VIEW: Range = [-1.35, 1.35]
const VERTEX = 16
// Un vértice que se pulsa con el ratón, el dedo o el teclado.
function Vertex({ x, y, label, text, className, onPress }: { x: number; y: number; label: string; text: string; className: string; onPress: () => void }) {
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      className="group cursor-pointer outline-none"
      onClick={onPress}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return
        event.preventDefault()
        onPress()
      }}
    >
      <circle cx={x} cy={y} r={VERTEX + 7} fill="transparent" />
      <circle cx={x} cy={y} r={VERTEX + 4} fill="none" strokeWidth={2} className="stroke-transparent group-focus-visible:stroke-ring" />
      <circle cx={x} cy={y} r={VERTEX} className="fill-background" />
      <circle cx={x} cy={y} r={VERTEX} strokeWidth={2} className={className} />
      <text x={x} y={y + 5} textAnchor="middle" fontSize={14} className="fill-foreground font-medium">{text}</text>
    </g>
  )
}

// Las aristas repetidas se abren en arco para que se vean las dos.
function edgePath({ edges, at }: Drawing, index: number, scale: Scale) {
  const [a, b] = edges[index]
  const twins = edges.flatMap(([c, d], i) => ((c === a && d === b) || (c === b && d === a) ? [i] : []))
  const [x1, y1, x2, y2] = [scale.px(at[a][0]), scale.py(at[a][1]), scale.px(at[b][0]), scale.py(at[b][1])]
  const bend = (twins.indexOf(index) - (twins.length - 1) / 2) * 0.55
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}Q${((x1 + x2) / 2 + (y2 - y1) * bend).toFixed(1)} ${((y1 + y2) / 2 - (x2 - x1) * bend).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`
}

const FIGURE_NAMES: { value: FigureId; text: string }[] = [{ value: "puentes", text: "Los puentes" }, { value: "casa", text: "La casa" }, { value: "estrella", text: "La estrella" }]
// Se pulsa un punto para empezar y luego los siguientes, sin repetir línea.
export function OnePencil() {
  const [id, setId] = useState<FigureId>("puentes")
  const [start, setStart] = useState<number | null>(null)
  const [used, setUsed] = useState<number[]>([])
  const [hint, setHint] = useState(false)
  const figure: Drawing = FIGURES[id]
  const degrees = degreesOf(figure)
  const pen = start === null ? null : penAt(figure, start, used)
  const free = (node: number) => figure.edges.findIndex((edge, i) => !used.includes(i) && edge.includes(node) && pen !== null && edge.includes(pen))
  const done = used.length === figure.edges.length
  const stuck = pen !== null && !done && !figure.edges.some((edge, i) => !used.includes(i) && edge.includes(pen))
  const clear = () => {
    setStart(null)
    setUsed([])
  }
  const press = (node: number) => {
    if (start === null || used.length === 0) {
      const next = start === null || node === pen ? -1 : free(node)
      if (next < 0) return setStart(node)
      return setUsed([next])
    }
    const next = node === pen ? -1 : free(node)
    if (next >= 0) setUsed([...used, next])
  }
  const odd = degrees.filter((degree) => degree % 2).length
  return (
    <AnimationFrame title="Sin levantar el lápiz">
      <Choices<FigureId> label="Figura" options={FIGURE_NAMES} value={id} onChange={(value) => { setId(value); clear() }} />
      <div className="mx-auto max-w-md">
        <Plot x={VIEW} y={[-1.25, 1.25]} axes={false} ratio={0.86} min={250} max={385} label={`${used.length} de ${figure.edges.length} líneas dibujadas`}>
          {(scale) => (
            <>
              {figure.edges.map((_, i) => <path key={i} d={edgePath(figure, i, scale)} fill="none" strokeWidth={used.includes(i) ? 5 : 2.5} strokeLinecap="round" className={cn("transition-[stroke]", used.includes(i) ? (done ? "stroke-emerald-500" : "stroke-orange-500") : "stroke-foreground/35")} />)}
              {figure.at.map(([x, y], node) => (
                <Vertex
                  key={node}
                  x={scale.px(x)}
                  y={scale.py(y)}
                  text={hint ? String(degrees[node]) : id === "puentes" ? figure.names[node][0] : ""}
                  label={`${figure.names[node]}, ${degrees[node]} líneas${pen === node ? ", aquí está el lápiz" : ""}`}
                  className={pen === node ? "fill-orange-500/50 stroke-orange-500" : hint && degrees[node] % 2 ? "fill-red-500/25 stroke-red-500" : "fill-blue-500/10 stroke-blue-600 dark:stroke-blue-400"}
                  onPress={() => press(node)}
                />
              ))}
            </>
          )}
        </Plot>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={!used.length} onClick={() => setUsed(used.slice(0, -1))}>Deshacer</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={start === null} onClick={clear}>Borrar</Button>
        <Button type="button" size="sm" variant={hint ? "default" : "outline"} aria-pressed={hint} className="cursor-pointer" onClick={() => setHint(!hint)}>Contar líneas</Button>
      </div>
      <Readout items={[{ label: "Líneas:", value: `${used.length} de ${figure.edges.length}`, tone: done ? "ok" : "moving" }, { label: "Puntos impares:", value: hint ? odd : "?", tone: "bad" }]} />
      <StepNotes
        index={done ? 3 : stuck ? 2 : start === null ? 0 : 1}
        steps={[
          { title: "Toca un punto para apoyar el lápiz", note: id === "puentes" ? "Norte, Isla, Sur y Este son trozos de tierra. Cruza los siete puentes una sola vez." : "Hay que dibujar todas las líneas de un trazo, sin repetir ninguna." },
          { title: "Ahora toca un punto unido al tuyo", note: "Cada línea se dibuja una vez. Se puede volver a pasar por un punto." },
          { title: "Atascado: de aquí no sale ninguna línea libre", note: "Deshaz o empieza desde otro sitio. Si siempre te pasa lo mismo, pulsa «Contar líneas»." },
          { title: "¡Hecho!", note: "Mira dónde has empezado y dónde has acabado. Con «Contar líneas» se ve que no es casualidad." },
        ]}
      />
    </AnimationFrame>
  )
}

const PASS = ["stroke-blue-600 dark:stroke-blue-400", "stroke-emerald-600 dark:stroke-emerald-400", "stroke-violet-600 dark:stroke-violet-400", "stroke-amber-600 dark:stroke-amber-400"]
// Cada pasada por un punto gasta dos líneas: por una se entra y por otra se sale.
export function InAndOut() {
  const [degree, setDegree] = useState(5)
  const pairs = Math.floor(degree / 2)
  const spare = degree % 2
  const spoke = (k: number, radius: number): Point => [radius * Math.sin((2 * Math.PI * k) / degree + 0.35), radius * Math.cos((2 * Math.PI * k) / degree + 0.35)]
  return (
    <AnimationFrame title="Lo que se gasta al pasar por un punto">
      <Plot x={[-2.4, 2.4]} y={[-1.15, 1.15]} axes={false} ratio={0.48} min={200} max={260} label={`${degree} líneas: ${pairs} pasadas y ${spare ? "sobra una" : "no sobra ninguna"}`}>
        {(scale) => (
          <>
            {Array.from({ length: degree }, (_, k) => {
              const alone = k === degree - 1 && spare === 1
              const [far, near] = [spoke(k, 1), spoke(k, 0.17)]
              const leaves = k % 2 === 1
              return <Arrow key={k} scale={scale} from={leaves ? near : far} to={leaves ? far : near} width={3.5} className={alone ? "stroke-red-500" : PASS[Math.floor(k / 2)]} />
            })}
            <circle cx={scale.px(0)} cy={scale.py(0)} r={11} strokeWidth={2} className="fill-background stroke-foreground" />
          </>
        )}
      </Plot>
      <Slider label={`Líneas que salen del punto: ${degree}`} value={degree} range={[1, 8]} step={1} onChange={setDegree} />
      <Readout items={[{ label: "Pasadas (entrar y salir):", value: pairs, tone: "exact" }, { label: "Líneas sueltas:", value: spare, tone: spare ? "bad" : "ok" }]} />
      <StepNotes
        index={spare}
        steps={[
          { title: "Par: todo cuadra", note: "Cada vez que entras por una línea sales por otra (del mismo color). No queda ninguna colgando." },
          { title: "Impar: sobra una", note: "La línea roja no tiene pareja. Solo se puede gastar empezando en este punto o acabando en él." },
        ]}
      />
    </AnimationFrame>
  )
}

const KNOT_NAMES: { value: KnotId; text: string }[] = [{ value: "cubo", text: "Un cubo" }, { value: "octaedro", text: "Un octaedro" }, { value: "k5", text: "K₅" }, { value: "k33", text: "K₃,₃" }]
// Se arrastran los vértices para que no se corte ninguna arista.
export function Untangle() {
  const [id, setId] = useState<KnotId>("cubo")
  const [at, setAt] = useState<Point[]>(KNOTS.cubo.at)
  const { run, stop } = useAnimation()
  const { edges, names, solved }: Drawing & { solved: Point[] } = KNOTS[id]
  const cuts = crossings(edges, at)
  const crossed = new Set(cuts.flat())
  const flat = id === "cubo" || id === "octaedro"
  const untangled = cuts.length === 0
  const settle = (goal: Point[]) => run(1300, (value) => setAt(at.map((from, i) => mix(from, goal[i], ease(value)) as Point)))
  return (
    <AnimationFrame title="Desenreda el grafo">
      <Choices<KnotId> label="Grafo" options={KNOT_NAMES} value={id} onChange={(value) => { stop(); setId(value); setAt(KNOTS[value].at) }} />
      <div className="mx-auto max-w-md">
        <Plot x={VIEW} y={[-1.25, 1.25]} axes={false} ratio={0.9} min={260} max={400} label={`${cuts.length} cruces`}>
          {(scale) => (
            <>
              {edges.map(([a, b], i) => <line key={i} x1={scale.px(at[a][0])} y1={scale.py(at[a][1])} x2={scale.px(at[b][0])} y2={scale.py(at[b][1])} strokeWidth={2.5} className={crossed.has(i) ? "stroke-red-500" : "stroke-emerald-600 dark:stroke-emerald-400"} />)}
              {at.map((point, k) => <DragPoint key={k} scale={scale} at={point} within={{ x: [-1.25, 1.25], y: [-1.15, 1.15] }} label={`Vértice ${names[k]}`} className={id === "k33" && k > 2 ? "fill-orange-500" : "fill-blue-600"} onMove={(next) => { stop(); setAt(at.map((old, i) => (i === k ? next : old))) }} />)}
            </>
          )}
        </Plot>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" onClick={() => settle(solved)}>Lo mejor que se puede</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => settle(KNOTS[id].at)}>Volver a enredar</Button>
      </div>
      <Readout items={[{ label: "Cruces:", value: cuts.length, tone: untangled ? "ok" : "bad" }, { label: "Regiones:", value: untangled ? edges.length - at.length + 2 : "—", tone: "exact" }]} />
      <StepNotes
        index={untangled ? 1 : flat ? 0 : 2}
        steps={[
          { title: "Arrastra los puntos hasta que no quede nada rojo", note: "Mover un punto no cambia el grafo: lo que importa es quién está unido con quién." },
          { title: `Desenredado: ${edges.length - at.length + 2} − ${edges.length} + ${at.length} = 2`, note: "Regiones menos aristas más vértices. Colócalo de otra manera sin cruces y la cuenta será la misma (la región de fuera también cuenta)." },
          { title: "Aquí siempre queda al menos un cruce", note: "Ni moviendo los puntos ni curvando las líneas. Este grafo no es plano." },
        ]}
      />
    </AnimationFrame>
  )
}

const PALETTE_NAMES: { value: PaletteId; text: string }[] = [{ value: "seis", text: "Corro de 6" }, { value: "cinco", text: "Corro de 5" }, { value: "rueda", text: "Rueda" }, { value: "petersen", text: "Petersen" }]
const PAINT = ["fill-transparent stroke-foreground/50", "fill-blue-500/70 stroke-blue-600", "fill-orange-500/70 stroke-orange-600", "fill-emerald-500/70 stroke-emerald-600", "fill-violet-500/70 stroke-violet-600"]
const BEST: Record<PaletteId, { number: number; colors: number[] }> = { seis: bestColors("seis"), cinco: bestColors("cinco"), rueda: bestColors("rueda"), petersen: bestColors("petersen") }
// Al tocar un vértice cambia de color. Dos unidos no pueden llevar el mismo.
export function FewestColors() {
  const [id, setId] = useState<PaletteId>("cinco")
  const [colors, setColors] = useState<number[]>(() => PALETTES.cinco.names.map(() => 0))
  const graph: Drawing = PALETTES[id]
  const bad = clashes(graph, colors)
  const count = new Set(colors.filter(Boolean)).size
  const full = colors.every(Boolean) && bad.length === 0
  const least = BEST[id].number
  return (
    <AnimationFrame title="Con los menos colores posibles">
      <Choices<PaletteId> label="Grafo" options={PALETTE_NAMES} value={id} onChange={(value) => { setId(value); setColors(PALETTES[value].names.map(() => 0)) }} />
      <div className="mx-auto max-w-md">
        <Plot x={[-1.3, 1.3]} y={[-1.25, 1.25]} axes={false} ratio={0.92} min={250} max={390} label={`${count} colores usados, ${bad.length} choques`}>
          {(scale) => (
            <>
              {graph.edges.map((edge, i) => <line key={i} x1={scale.px(graph.at[edge[0]][0])} y1={scale.py(graph.at[edge[0]][1])} x2={scale.px(graph.at[edge[1]][0])} y2={scale.py(graph.at[edge[1]][1])} strokeWidth={bad.includes(edge) ? 5 : 2} className={bad.includes(edge) ? "stroke-red-500" : "stroke-foreground/40"} />)}
              {graph.at.map(([x, y], node) => <Vertex key={node} x={scale.px(x)} y={scale.py(y)} text={colors[node] ? String(colors[node]) : ""} label={`Vértice ${graph.names[node]}, ${colors[node] ? `color ${colors[node]}` : "sin color"}`} className={PAINT[colors[node]]} onPress={() => setColors(colors.map((color, i) => (i === node ? (color + 1) % PAINT.length : color)))} />)}
            </>
          )}
        </Plot>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" onClick={() => setColors(BEST[id].colors.map((color) => color + 1))}>Ver una solución</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={!count} onClick={() => setColors(graph.names.map(() => 0))}>Quitar colores</Button>
      </div>
      <Readout items={[{ label: "Colores:", value: count, tone: "moving" }, { label: "Choques:", value: bad.length, tone: bad.length ? "bad" : "ok" }]} />
      <StepNotes
        index={!full ? 0 : count > least ? 1 : 2}
        steps={[
          { title: "Toca un punto para cambiarle el color", note: "Dos puntos unidos no pueden llevar el mismo. Píntalos todos." },
          { title: "Vale, pero se puede con menos", note: "Intenta quitar un color entero." },
          { title: `Con ${least} colores, y con menos no se puede`, note: { seis: "Alternando dos colores se cierra el corro, porque el número de puntos es par.", cinco: "Con dos colores hay que alternar, y al dar la vuelta el último choca con el primero: el corro es impar.", rueda: "El corro de fuera ya gasta tres, y el centro está unido a todos: necesita un cuarto.", petersen: "Tiene corros de cinco, así que dos no bastan. Y diez puntos caben en tres colores." }[id] },
        ]}
      />
    </AnimationFrame>
  )
}
