"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { addCut, darboux, evenCuts, halve, RATES, SHAPES, type RateId, type ShapeId } from "@/lib/animations/analysis2"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, ease, format, Handle, pathOf, Plot, Readout, sample, Slider, TimeControl, useClock, type Range, type Scale } from "./plot"

const NAMES: Record<ShapeId, string> = { parabola: "x²", onda: "Una onda", escalera: "Infinitos escalones", dirichlet: "Dirichlet" }
const MANY = 100
// La escalera, con sus tramos separados; las demás, seguidas.
const drawn = (id: ShapeId) => (id === "escalera" ? Array.from({ length: 10 }, (_, k) => 1 - 2 ** -k).flatMap((height, k) => [{ x: height, y: height }, { x: 1 - 2 ** -(k + 1), y: height }, { x: NaN, y: NaN }]) : sample(SHAPES[id].f, [0, 1]))
const box = (scale: Scale, from: number, to: number, low: number, high: number) => ({ x: scale.px(from), y: scale.py(high), width: Math.max(scale.px(to) - scale.px(from) - 0.8, 0.3), height: Math.max(scale.py(low) - scale.py(high), 0) })

// Suma inferior y suma superior de una partición a la que se le añaden puntos.
export function DarbouxSqueeze() {
  const [id, setId] = useState<ShapeId>("parabola")
  const [cuts, setCuts] = useState(() => evenCuts(4))
  const { pieces, lower, upper } = darboux(id, cuts)
  const index = id === "dirichlet" ? 2 : pieces.length < 16 ? 0 : 1
  return (
    <AnimationFrame title="La integral, atrapada entre dos sumas">
      <Choices<ShapeId> label="Función" options={(["parabola", "onda", "escalera", "dirichlet"] as const).map((value) => ({ value, text: NAMES[value] }))} value={id} onChange={setId} />
      <Plot x={[-0.02, 1.02]} y={[-0.07, 1.1]} ratio={0.5} min={220} max={330} label={`Con ${pieces.length} trozos, suma inferior ${format(lower, 3)} y suma superior ${format(upper, 3)}`} onTap={(x) => pieces.length < MANY && x > 0 && x < 1 && setCuts(addCut(cuts, x))}>
        {(scale) => (
          <>
            {pieces.map(({ from, to, min, max }) => (
              <g key={from}>
                <rect {...box(scale, from, to, 0, min)} className="fill-foreground/15" />
                <rect {...box(scale, from, to, min, max)} className="fill-orange-500/60" />
              </g>
            ))}
            {id === "dirichlet" ? [0, 1].map((y) => <line key={y} x1={scale.px(0)} x2={scale.px(1)} y1={scale.py(y)} y2={scale.py(y)} strokeWidth={2.5} strokeDasharray={y ? "2 4" : "7 1"} className="stroke-blue-600 dark:stroke-blue-400" />) : <path d={pathOf(drawn(id), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />}
          </>
        )}
      </Plot>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={pieces.length * 2 > MANY} onClick={() => setCuts(halve(cuts))}>Partir todo por la mitad</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setCuts(evenCuts(4))}>Volver a 4 trozos</Button>
      </div>
      <Readout items={[{ label: "Suma inferior:", value: format(lower, 3) }, { label: "Suma superior:", value: format(upper, 3) }, { label: "Diferencia:", value: format(upper - lower, 3), tone: "moving" }]} />
      <StepNotes
        index={index}
        steps={[
          { title: "Lo naranja es la duda", note: "La integral es, por lo menos, el área gris y, como mucho, la gris más la naranja. Toca el dibujo para cortar por donde quieras." },
          { title: "La duda se va", note: "Cortar más nunca empeora ninguna de las dos sumas. Cuando lo naranja se puede hacer tan pequeño como quieras, la función es integrable." },
          { title: "La duda no se va nunca", note: "En cada trozo, por pequeño que sea, hay racionales (vale 1) y también irracionales (vale 0). Corta cuanto quieras: la diferencia sigue en 1." },
        ]}
      />
    </AnimationFrame>
  )
}

const STACK = 1.12
// Los rectángulos de la duda de una función que solo sube, amontonados en una columna.
export function GapColumn() {
  const [id, setId] = useState<"parabola" | "escalera">("parabola")
  const [n, setN] = useState(6)
  const clock = useClock(1, 2)
  const t = ease(clock.t)
  const { pieces } = darboux(id, evenCuts(n))
  return (
    <AnimationFrame title="La duda, en una sola columna">
      <Choices<"parabola" | "escalera"> label="Función" options={(["parabola", "escalera"] as const).map((value) => ({ value, text: NAMES[value] }))} value={id} onChange={setId} />
      <Plot x={[-0.02, 1.4]} y={[-0.07, 1.1]} ratio={0.46} min={210} max={320} label={`Con ${n} trozos la columna mide 1 de alto y ${format(1 / n, 3)} de ancho`}>
        {(scale) => (
          <>
            {pieces.map(({ from, to, min, max }, k) => {
              const move = Math.min(Math.max(t * 1.5 - (0.5 * k) / n, 0), 1) * (STACK - from)
              return (
                <g key={k}>
                  <rect {...box(scale, from, to, 0, min)} className="fill-foreground/10" />
                  <rect {...box(scale, from, to, min, max)} fill="none" strokeDasharray="3 3" className="stroke-orange-500/50" />
                  <rect {...box(scale, from + move, to + move, min, max)} strokeWidth={1} className="fill-orange-500/60 stroke-orange-600" />
                </g>
              )
            })}
            <path d={pathOf(drawn(id), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
          </>
        )}
      </Plot>
      <TimeControl clock={clock} play="Amontonar" label={() => "Llevarlos a la derecha"} />
      <Slider label={`${n} trozos`} value={n} range={[4, 40]} step={1} onChange={setN} />
      <Readout items={[{ label: "Alto:", value: "f(1) − f(0) = 1" }, { label: "Ancho:", value: `1/${n}` }, { label: "Duda:", value: format(1 / n, 3), tone: "moving" }]} />
      <p className="text-sm text-muted-foreground">Como la función solo sube, cada rectángulo empieza a la altura donde acaba el anterior. Encajan sin huecos, y la columna se puede hacer tan estrecha como quieras.</p>
    </AnimationFrame>
  )
}

const RATE_VIEW: Record<RateId, { text: string; y: Range; Y: Range }> = {
  curva: { text: "Una curva", y: [-1.1, 2], Y: [-0.5, 4.5] },
  salto: { text: "Con un salto", y: [-0.5, 2.6], Y: [-0.4, 3.5] },
}
const areaPath = (f: (x: number) => number, from: number, to: number, scale: Scale) => (to <= from ? "" : pathOf([{ x: from, y: 0 }, ...sample(f, [from, to], 200), { x: to, y: 0 }], scale))
// Al avanzar x, el área acumulada crece lo que mide la tira nueva: su pendiente es la altura de f.
export function AreaRate() {
  const [id, setId] = useState<RateId>("curva")
  const [share, setShare] = useState(0.2)
  const [wide, setWide] = useState(0.12)
  const { to, f, F } = RATES[id]
  const { y, Y } = RATE_VIEW[id]
  const [x, h] = [share * to, wide * to]
  const rise = F(x + h) - F(x)
  const corner = id === "salto" && Math.abs(x - 1) < 0.02
  return (
    <AnimationFrame title="A qué ritmo crece el área">
      <Choices<RateId> label="Función" options={(["curva", "salto"] as const).map((value) => ({ value, text: RATE_VIEW[value].text }))} value={id} onChange={setId} />
      <div className="space-y-2">
        <Plot x={[0, to]} y={y} yName="f" ratio={0.34} min={160} max={210} label={`En x = ${format(x)}, f vale ${format(f(x))}`}>
          {(scale) => (
            <>
              <path d={areaPath((s) => Math.max(f(s), 0), 0, x, scale)} className="fill-blue-500/25" />
              <path d={areaPath((s) => Math.min(f(s), 0), 0, x, scale)} className="fill-red-500/30" />
              <path d={areaPath(f, x, x + h, scale)} className="fill-orange-500/65" />
              <path d={id === "salto" ? pathOf([{ x: 0, y: 1 }, { x: 1, y: 1 }, { x: NaN, y: NaN }, { x: 1, y: 2 }, { x: 2, y: 2 }], scale) : pathOf(sample(f, [0, to]), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
              <Handle scale={scale} x={x} y={0} value={x} range={[0, to * 0.7]} step={to / 100} label="x" onMove={(value) => setShare((id === "salto" && Math.abs(value - 1) < 0.02 ? 1 : value) / to)} />
            </>
          )}
        </Plot>
        <Plot x={[0, to]} y={Y} yName="F, el área hasta x" ratio={0.4} min={180} max={240} label={`El área acumulada hasta ${format(x)} es ${format(F(x))}`}>
          {(scale) => (
            <>
              <path d={pathOf(sample(F, [0, to], 240), scale)} fill="none" strokeWidth={1.5} className="stroke-foreground/35" />
              <path d={pathOf(sample(F, [0, Math.max(x, 0.001)], 240), scale)} fill="none" strokeWidth={3} className="stroke-foreground/80" />
              <path d={pathOf([-0.5, 1].map((s) => ({ x: x + s * to * 0.3, y: F(x) + s * to * 0.3 * (rise / h) })), scale)} strokeWidth={2} strokeDasharray="6 4" className="stroke-orange-500" />
              <path d={pathOf([{ x, y: F(x) }, { x: x + h, y: F(x) }, { x: x + h, y: F(x + h) }], scale)} fill="none" strokeWidth={3} className="stroke-orange-500" />
              <circle cx={scale.px(x)} cy={scale.py(F(x))} r={5} className="fill-orange-500" />
            </>
          )}
        </Plot>
      </div>
      <Slider label={`Ancho de la tira, h = ${format(h)}`} value={wide} range={[0.004, 0.3]} step={0.002} onChange={setWide} />
      <Readout items={[{ label: "Tira ÷ h:", value: format(rise / h, 3), tone: "moving" }, { label: "f(x):", value: format(f(x), 3), tone: "exact" }]} />
      <StepNotes
        index={corner ? 3 : id === "salto" ? 2 : wide > 0.03 ? 0 : 1}
        steps={[
          { title: "La tira es casi un rectángulo", note: "Su base es h y su altura, más o menos, f(x). Haz la tira más estrecha y compara los dos números." },
          { title: "Pendiente de abajo, altura de arriba", note: "Con la tira estrecha los dos números coinciden: la pendiente de F es f(x). Donde f es negativa (rojo), el área acumulada baja." },
          { title: "Lleva la x hasta el salto", note: "Está en x = 1. Antes, el área crece a ritmo 1. Después, a ritmo 2." },
          { title: "En el salto hay un pico", note: "Si llegas por la izquierda el ritmo es 1, y por la derecha es 2. F es continua, pero en x = 1 no tiene derivada. Por eso el teorema pide que f sea continua en el punto." },
        ]}
      />
    </AnimationFrame>
  )
}

const { f: curve, F: area } = RATES.curva
const SHIFT: Range = [-1.4, 1.4]
// Cualquier primitiva sirve: al subirla o bajarla, lo que cambia entre a y b es lo mismo.
export function AnyPrimitive() {
  const [[a, b], setEnds] = useState<Range>([0.8, 3])
  const [c, setC] = useState(0.8)
  const G = (x: number) => area(x) + c
  return (
    <AnimationFrame title="El área es lo que cambia la primitiva">
      <div className="space-y-2">
        <Plot x={[0, 6]} y={[-1.1, 2]} yName="f" ratio={0.32} min={150} max={200} label={`Área entre ${format(a)} y ${format(b)}: ${format(area(b) - area(a))}`}>
          {(scale) => (
            <>
              <path d={areaPath((s) => Math.max(curve(s), 0), a, b, scale)} className="fill-orange-500/50" />
              <path d={areaPath((s) => Math.min(curve(s), 0), a, b, scale)} className="fill-red-500/40" />
              <path d={pathOf(sample(curve, [0, 6]), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
              <Handle scale={scale} x={a} y={0} value={a} range={[0.2, b - 0.4]} label="a" onMove={(value) => setEnds([value, b])} />
              <Handle scale={scale} x={b} y={0} value={b} range={[a + 0.4, 5.8]} label="b" onMove={(value) => setEnds([a, value])} />
            </>
          )}
        </Plot>
        <Plot x={[0, 6]} y={[-1.8, 5.5]} yName="G" ratio={0.46} min={210} max={280} label={`La primitiva pasa de ${format(G(a))} a ${format(G(b))}`}>
          {(scale) => (
            <>
              {[-1.4, -0.7, 0, 0.7, 1.4].map((shift) => <path key={shift} d={pathOf(sample((x) => area(x) + shift, [0, 6]), scale)} fill="none" className="stroke-foreground/20" />)}
              <path d={pathOf(sample(G, [0, 6]), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
              <line x1={scale.px(a)} x2={scale.px(b)} y1={scale.py(G(a))} y2={scale.py(G(a))} strokeWidth={1.5} strokeDasharray="5 4" className="stroke-foreground/60" />
              <line x1={scale.px(b)} x2={scale.px(b)} y1={scale.py(G(a))} y2={scale.py(G(b))} strokeWidth={4} className={G(b) >= G(a) ? "stroke-orange-500" : "stroke-red-500"} />
              {[a, b].map((x, i) => <circle key={i} cx={scale.px(x)} cy={scale.py(G(x))} r={5} className="fill-blue-600 dark:fill-blue-400" />)}
            </>
          )}
        </Plot>
      </div>
      <Slider label={`Subir o bajar la primitiva: C = ${format(c)}`} value={c} range={SHIFT} step={0.05} onChange={setC} />
      <Readout items={[{ label: "G(b):", value: format(G(b)), tone: "exact" }, { label: "G(a):", value: format(G(a)), tone: "exact" }, { label: "G(b) − G(a) = área:", value: format(area(b) - area(a)), tone: "moving" }]} />
      <p className="text-sm text-muted-foreground">Mueve a, b y la primitiva. G(a) y G(b) cambian con C, y su diferencia no: la barra de la derecha mide siempre lo mismo que el área pintada.</p>
    </AnimationFrame>
  )
}
