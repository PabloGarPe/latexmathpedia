"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { BENFORD, buses, digitShares, LINE_MINUTES, MEAN_GAP, mixed, nextBus, parseList, rate, realShare, SOURCES, STONES, together, twoGaps, type Counts, type Service, type SourceId, type Treatment } from "@/lib/animations/paradoxes"
import { seededRandom } from "@/lib/random"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Arrow, Choices, format, Plot, Readout, Slider, TimeControl, useClock } from "./plot"
import { Stats } from "./tec-diode"

const percent = (value: number) => `${Math.round(100 * value)} %`
const TONES: Record<Treatment, string> = { A: "bg-blue-600 dark:bg-blue-400", B: "bg-orange-500" }
function Race({ label, values, strong }: { label: string; values: [number, number]; strong?: boolean }) {
  return (
    <div className={cn("grid gap-1 rounded-lg border p-2 text-sm", strong && "border-foreground/50")}>
      <div className="font-medium">{label}</div>
      {(["A", "B"] as const).map((name, i) => (
        <div key={name} className="grid grid-cols-[1rem_1fr_3rem_1rem] items-center gap-2 tabular-nums">
          <span>{name}</span>
          <span className="h-3 rounded-sm bg-muted"><span className={cn("block h-full rounded-sm", TONES[name])} style={{ width: `${100 * values[i]}%` }} /></span>
          <span className="text-right">{percent(values[i])}</span>
          <span className="text-emerald-700 dark:text-emerald-400">{values[i] > values[1 - i] ? "✓" : ""}</span>
        </div>
      ))}
    </div>
  )
}
// El mismo acierto en cada grupo; solo cambia a cuántos pacientes difíciles atiende cada tratamiento.
export function SimpsonMix() {
  const [hardA, setHardA] = useState(75)
  const [hardB, setHardB] = useState(23)
  const total: [number, number] = [mixed("A", hardA / 100), mixed("B", hardB / 100)]
  const flipped = total[0] < total[1]
  return (
    <AnimationFrame title="¿Qué tratamiento es mejor?">
      <div className="grid gap-2 sm:grid-cols-2">
        <Race label="Piedras pequeñas (fáciles)" values={[rate(STONES.A.small), rate(STONES.B.small)]} />
        <Race label="Piedras grandes (difíciles)" values={[rate(STONES.A.large), rate(STONES.B.large)]} />
      </div>
      <Race label="Todos juntos" values={total} strong />
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label={<>Casos difíciles de A: <strong>{hardA} %</strong></>} value={hardA} range={[0, 100]} step={1} onChange={setHardA} />
        <Slider label={<>Casos difíciles de B: <strong>{hardB} %</strong></>} value={hardB} range={[0, 100]} step={1} onChange={setHardB} />
      </div>
      <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => { setHardA(Math.round(100 * realShare("A"))); setHardB(Math.round(100 * realShare("B"))) }}>Como fue en realidad</Button>
      <StepNotes
        index={flipped ? 0 : 1}
        steps={[
          { title: "A gana en los dos grupos y pierde en total", note: "Nadie ha cambiado lo que cura cada uno. Lo que pasa es que A se lleva casi todos los casos difíciles, y eso baja su media." },
          { title: "Con repartos parecidos, gana A en todo", note: "Pon los dos deslizadores en el mismo sitio: la comparación es justa y el total dice lo mismo que los grupos." },
        ]}
      />
    </AnimationFrame>
  )
}

const VIEWS = [
  { id: "pequenas", text: "Pequeñas" },
  { id: "grandes", text: "Y grandes" },
  { id: "total", text: "El total" },
]
// Los mismos datos como flechas: a la derecha, pacientes; hacia arriba, curados.
export function SimpsonArrows() {
  const [view, setView] = useState("total")
  const step = VIEWS.findIndex(({ id }) => id === view)
  const point = ({ patients, cured }: Counts): [number, number] => [patients, cured]
  const sides = [{ name: "A", data: STONES.A, stroke: "stroke-blue-600 dark:stroke-blue-400", fill: "fill-blue-700 dark:fill-blue-400" }, { name: "B", data: STONES.B, stroke: "stroke-orange-500", fill: "fill-orange-700 dark:fill-orange-400" }]
  return (
    <AnimationFrame title="Los mismos datos, con flechas">
      <Choices label="Qué se dibuja" options={VIEWS} value={view} onChange={setView} />
      <Plot x={[-12, 400]} y={[-22, 312]} ratio={0.72} max={420} label="Flechas de los dos tratamientos: pacientes a lo ancho y curados a lo alto" xName="pacientes" yName="curados">
        {(scale) => sides.map(({ name, data, stroke, fill }) => {
          const end = point(together(data.small, data.large))
          const middle = point(data.small)
          const tip = step === 0 ? middle : end
          return (
            <g key={name}>
              {step === 2 && <Arrow scale={scale} from={[0, 0]} to={end} width={4} className={stroke} />}
              <g opacity={step === 2 ? 0.45 : 1}>
                <Arrow scale={scale} from={[0, 0]} to={middle} className={stroke} />
                {step > 0 && <Arrow scale={scale} from={middle} to={end} className={stroke} />}
              </g>
              <text x={scale.px(tip[0]) + 9} y={scale.py(tip[1]) + (name === "A" ? 14 : 2)} fontSize={14} className={cn("font-semibold", fill)}>{name}</text>
            </g>
          )
        })}
      </Plot>
      <StepNotes
        index={step}
        steps={[
          { title: "Más empinada es que cura más", note: "Con las piedras pequeñas, la flecha de A es corta porque trató a pocas personas, pero sube con más pendiente que la de B." },
          { title: "La segunda flecha sale del final de la primera", note: "También aquí la de A es más empinada. Pero es larguísima, y la de B, muy corta." },
          { title: "Y al unir principio y final, gana B", note: "La flecha total de A se parece a la de los casos difíciles, que son casi todos los suyos. La de B, a la de los fáciles." },
        ]}
      />
    </AnimationFrame>
  )
}

const LINES: Record<Service, number[]> = { puntual: buses("puntual", 400), irregular: buses("irregular", 400) }
const arrivals = (count: number) => { const random = seededRandom(count + 31); return random() * LINE_MINUTES }
// Una línea de tiempo con autobuses: se llega a cualquier hora y se apunta la espera.
export function BusStop() {
  const [service, setService] = useState<Service>("irregular")
  const [count, setCount] = useState(0)
  const line = LINES[service]
  const at = arrivals(count)
  const bus = nextBus(line, at)
  const waits = Array.from({ length: count }, (_, i) => { const here = arrivals(i + 1); return nextBus(line, here) - here })
  const mean = waits.reduce((sum, wait) => sum + wait, 0) / Math.max(count, 1)
  const shown = line.filter((time) => time < LINE_MINUTES + 30)
  return (
    <AnimationFrame title="Llegar a la parada a cualquier hora">
      <Choices label="Autobuses" options={[{ id: "irregular", text: "Cada 10 minutos, más o menos" }, { id: "puntual", text: "Cada 10 minutos exactos" }]} value={service} onChange={(next) => { setService(next); setCount(0) }} />
      <Plot x={[0, LINE_MINUTES]} y={[0, 10]} ratio={0.2} min={96} max={130} axes={false} label={`Dos horas de autobuses${count ? `, y una espera de ${format(bus - at, 0)} minutos` : ""}`}>
        {(scale) => (
          <>
            <line x1={0} x2={scale.width} y1={scale.py(3)} y2={scale.py(3)} strokeWidth={2} className="stroke-foreground/40" />
            {count > 0 && <rect x={scale.px(at)} width={Math.max(scale.px(bus) - scale.px(at), 1)} y={scale.py(6.5)} height={scale.py(3) - scale.py(6.5)} className="fill-orange-500/40" />}
            {shown.map((time, i) => <rect key={i} x={scale.px(time) - 3} y={scale.py(6)} width={6} height={scale.py(3) - scale.py(6)} rx={2} className="fill-blue-600 dark:fill-blue-400" />)}
            {count > 0 && <circle cx={scale.px(at)} cy={scale.py(3)} r={6} strokeWidth={2} className="fill-orange-500 stroke-background" />}
            {[0, 30, 60, 90].map((minute) => <text key={minute} x={scale.px(minute) + 3} y={scale.height - 5} fontSize={12} className="fill-muted-foreground">{minute} min</text>)}
          </>
        )}
      </Plot>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" onClick={() => setCount(count + 1)}>Llegar a la parada</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setCount(count + 200)}>200 veces</Button>
      </div>
      <Stats items={[{ label: "Esta espera", value: count ? `${format(bus - at, 1)} min` : "—", className: "text-orange-700 dark:text-orange-400" }, { label: "De media", value: count ? `${format(mean, 1)} min` : "—" }, { label: "Veces", value: count }]} />
      <StepNotes
        index={count < 100 ? 0 : service === "irregular" ? 1 : 2}
        steps={[
          { title: "Pasa uno cada diez minutos, de media", note: "Si llegas en cualquier momento, lo lógico es esperar cinco. Prueba unas cuantas veces." },
          { title: "✗ No son cinco, son casi diez", note: "Y eso que los autobuses pasan los mismos. Llegas casi siempre en un hueco largo, porque ocupa más rato." },
          { title: "✓ Aquí sí son cinco", note: "Con todos los huecos iguales, da lo mismo en cuál caigas." },
        ]}
      />
    </AnimationFrame>
  )
}

// Mitad de huecos cortos y mitad largos: los largos son pocos en la lista y muchos en el reloj.
export function GapShare() {
  const [spread, setSpread] = useState(8)
  const { short, long, inLong, wait } = twoGaps(spread)
  const strip = (parts: { size: number; long: boolean }[]) => (
    <div className="flex h-9 overflow-hidden rounded-md border">
      {parts.map(({ size, long }, i) => <span key={i} className={cn("border-r border-background last:border-r-0", long ? "bg-orange-500/70" : "bg-blue-500/60")} style={{ width: `${size}%` }} />)}
    </div>
  )
  const gaps = Array.from({ length: 8 }, (_, i) => i % 2 === 1)
  return (
    <AnimationFrame title="La mitad de los huecos, casi todo el tiempo">
      <div className="space-y-1 text-sm">
        <div>Contando huecos: la mitad son largos</div>
        {strip(gaps.map((long) => ({ long, size: 100 / 8 })))}
      </div>
      <div className="space-y-1 text-sm">
        <div>Contando minutos: los largos ocupan el <strong>{percent(inLong)}</strong></div>
        {strip(gaps.map((isLong) => ({ long: isLong, size: ((isLong ? long : short) / (4 * (short + long))) * 100 })))}
      </div>
      <Slider label={<>Huecos de <strong>{format(short, 1)}</strong> y de <strong>{format(long, 1)}</strong> minutos</>} value={spread} range={[0, 9.5]} step={0.5} onChange={setSpread} />
      <Stats items={[{ label: "Hueco medio", value: `${MEAN_GAP} min` }, { label: "Caes en uno largo", value: percent(inLong), className: "text-orange-700 dark:text-orange-400" }, { label: "Espera media", value: `${format(wait, 1)} min` }]} />
      <StepNotes
        index={spread < 1 ? 0 : 1}
        steps={[
          { title: "Todos iguales", note: "Contar huecos y contar minutos es lo mismo. Se espera la mitad de un hueco." },
          { title: "Tú caes en un minuto, no en un hueco", note: "Al llegar a cualquier hora eliges un minuto al azar, y la mayoría de los minutos están en los huecos largos." },
        ]}
      />
    </AnimationFrame>
  )
}

function DigitBars({ shares, label }: { shares: number[]; label: string }) {
  return (
    <Plot x={[0.4, 9.6]} y={[-0.07, 0.42]} ratio={0.5} axes={false} label={label}>
      {(scale) => (
        <>
          <line x1={0} x2={scale.width} y1={scale.py(0)} y2={scale.py(0)} className="stroke-border" />
          {shares.map((share, i) => {
            const height = Math.min(share, 0.4)
            return (
              <g key={i}>
                <rect x={scale.px(i + 0.65)} width={scale.px(0.7) - scale.px(0)} y={scale.py(height)} height={scale.py(0) - scale.py(height)} rx={3} className="fill-orange-500/70" />
                <line x1={scale.px(i + 0.6)} x2={scale.px(i + 1.4)} y1={scale.py(BENFORD[i])} y2={scale.py(BENFORD[i])} strokeWidth={3} className="stroke-blue-600 dark:stroke-blue-400" />
                <text x={scale.px(i + 1)} y={scale.height - 6} textAnchor="middle" fontSize={14} className="fill-foreground font-medium">{i + 1}</text>
              </g>
            )
          })}
        </>
      )}
    </Plot>
  )
}
const SOURCE_NOTES: Record<SourceId, { text: string; title: string; note: string }> = {
  paises: { text: "Superficie de los países", title: "Uno de cada tres empieza por 1", note: "176 países, en kilómetros cuadrados. Las rayas azules son lo que dice la ley de Benford." },
  potencias: { text: "2, 4, 8, 16, 32…", title: "Casi clavado", note: "Las primeras 300 potencias de 2. Aquí se puede demostrar que tiene que salir así." },
  loteria: { text: "Números sorteados", title: "✗ Aquí no se cumple", note: "900 números del 1 al 999 sacados de un bombo. Todas las cifras salen lo mismo, porque todos los números son igual de fáciles." },
}
// Por qué cifra empiezan los números de tres listas.
export function FirstDigits() {
  const [id, setId] = useState<SourceId>("paises")
  const shares = useMemo(() => digitShares(SOURCES[id]), [id])
  const ids = Object.keys(SOURCE_NOTES) as SourceId[]
  return (
    <AnimationFrame title="¿Por qué cifra empiezan?">
      <Choices label="Lista de números" options={ids.map((id) => ({ id, text: SOURCE_NOTES[id].text }))} value={id} onChange={setId} />
      <DigitBars shares={shares} label={`Primera cifra: ${SOURCE_NOTES[id].text}`} />
      <Stats items={[{ label: "Empiezan por 1", value: percent(shares[0]), className: "text-orange-700 dark:text-orange-400" }, { label: "Empiezan por 9", value: percent(shares[8]) }, { label: "Benford para el 1", value: percent(BENFORD[0]), className: "text-blue-700 dark:text-blue-400" }]} />
      <StepNotes index={ids.indexOf(id)} steps={ids.map((id) => SOURCE_NOTES[id])} />
    </AnimationFrame>
  )
}

const EXAMPLE = "4730 512 861 3950 647 78 5290 634 917 4460 583 752 39 6180 845 5570 268 731 492 9600"
// Números inventados por quien lee, comparados con la ley.
export function YourDigits() {
  const [text, setText] = useState(EXAMPLE)
  const list = parseList(text)
  const shares = digitShares(list)
  return (
    <AnimationFrame title="Invéntate unas facturas">
      <label className="grid gap-1 text-sm">
        <span>Escribe importes que parezcan de verdad, separados por espacios</span>
        <textarea rows={3} value={text} onChange={(event) => setText(event.target.value)} inputMode="numeric" className="w-full resize-none rounded-md border bg-background px-3 py-2 font-mono text-base tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm" />
      </label>
      <DigitBars shares={shares} label="Primera cifra de tus números" />
      <Readout items={[{ label: "Números", value: list.length }, { label: "Empiezan por 1", value: percent(shares[0]), tone: "moving" }, { label: "Lo normal", value: "30 %", tone: "exact" }]} />
      <StepNotes index={0} steps={[{ title: "Al inventar, se reparten demasiado bien", note: "Casi todo el mundo pone pocos unos y muchos cincos y sietes, porque parecen más «al azar». Con veinte números no se prueba nada, pero con miles, sí." }]} />
    </AnimationFrame>
  )
}

const DECADES = 3
// Algo que crece siempre al mismo ritmo pasa más rato con un 1 delante.
export function GrowingDigit() {
  const clock = useClock(1, 12)
  const value = 10 ** (DECADES * clock.t)
  const digit = Math.min(Math.floor(value / 10 ** Math.floor(Math.log10(value) + 1e-9)), 9)
  // El tiempo que ha llevado cada cifra delante hasta ahora.
  const spent = BENFORD.map((width, i) => {
    const from = Math.log10(i + 1)
    return Array.from({ length: DECADES }, (_, decade) => Math.min(Math.max(DECADES * clock.t - decade - from, 0), width)).reduce((a, b) => a + b, 0)
  })
  const sum = spent.reduce((a, b) => a + b, 0)
  return (
    <AnimationFrame title="Algo que crece siempre al mismo ritmo">
      <Plot x={[-0.06, DECADES + 0.06]} y={[0, 10]} ratio={0.22} min={110} max={150} axes={false} label="Regla en la que cada paso multiplica, con el tramo de cada primera cifra">
        {(scale) => (
          <>
            {Array.from({ length: DECADES }, (_, decade) => BENFORD.map((width, i) => {
              const from = decade + Math.log10(i + 1)
              return (
                <g key={`${decade}-${i}`}>
                  <rect x={scale.px(from)} width={scale.px(width) - scale.px(0)} y={scale.py(6)} height={scale.py(1.5) - scale.py(6)} className={cn("stroke-background", i === 0 ? "fill-orange-500/70" : i % 2 ? "fill-blue-500/40" : "fill-blue-500/20")} />
                  {scale.px(width) - scale.px(0) > 13 && <text x={scale.px(from + width / 2)} y={scale.py(3.75) + 5} textAnchor="middle" fontSize={13} className="fill-foreground font-medium">{i + 1}</text>}
                </g>
              )
            }))}
            <path d={`M${scale.px(DECADES * clock.t).toFixed(1)} ${scale.py(6).toFixed(1)}l-7 -12h14Z`} className="fill-foreground" />
          </>
        )}
      </Plot>
      <TimeControl clock={clock} play="Crecer" label={() => <>Ya va por <strong>{Math.floor(value + 1e-6)}</strong></>} />
      <Stats items={[{ label: "Empieza por", value: digit, className: "text-lg" }, { label: "Rato con un 1", value: sum > 0.01 ? percent(spent[0] / sum) : "—", className: "text-orange-700 dark:text-orange-400" }, { label: "Rato con un 9", value: sum > 0.01 ? percent(spent[8] / sum) : "—" }]} />
      <StepNotes
        index={clock.t > 0.99 ? 1 : 0}
        steps={[
          { title: "Para dejar el 1 hay que duplicarse", note: "De 100 a 200 hay que crecer un 100 %. De 900 a 1000, solo un 11 %. Por eso el tramo del 1 es el más ancho y el del 9, el más estrecho." },
          { title: "✓ Un 30 % del tiempo con un 1", note: "Pasa con ciudades, ahorros, ríos o empresas: cosas que crecen multiplicándose o que van de lo muy pequeño a lo muy grande." },
        ]}
      />
    </AnimationFrame>
  )
}
