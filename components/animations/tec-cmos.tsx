"use client"

import { useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { useElementWidth } from "@/hooks/use-element-width"
import { chargeAt, circuitOf, edgesOf, GATES, isOn, LEAF, levelsOf, LOAD, OUTPUT, outputLevel, RHYTHMS, rowsOf, signalsOf, topNet, WINDOW, type GateName, type Inputs, type Level, type Rhythm } from "@/lib/animations/electronics"
import type { Net } from "@/lib/tools/electronics/cmos"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, pathOf, Plot, TimeControl, useClock } from "./plot"
import { Stats } from "./tec-diode"

const STROKE: Record<Level, string> = { alto: "stroke-orange-500", bajo: "stroke-blue-500", corto: "stroke-red-500", suelto: "stroke-muted-foreground/40" }
const FILL: Record<Level, string> = { alto: "fill-orange-500", bajo: "fill-blue-500", corto: "fill-red-500", suelto: "fill-muted-foreground/40" }
const OUT: Record<Level, string> = { alto: "1", bajo: "0", corto: "✗", suelto: "?" }
const PAD = 26

// Una puerta dibujada con interruptores. Cada hilo lleva el color de aquello a lo que está conectado.
function Schematic({ pdn, pun, slot, inputs, width, label, load }: { pdn: Net; pun: Net; slot: number; inputs: Inputs; width: number; label: string; load?: (x: number, y: number) => ReactNode }) {
  const { switches, wires, height } = circuitOf(pdn, pun, slot)
  const levels = levelsOf(switches, inputs)
  const y = slot + OUTPUT / 2
  return (
    <svg width={width} height={height + 2 * PAD} role="img" aria-label={label} className="block">
      <g transform={`translate(${Math.round(width * 0.46)} ${PAD})`} strokeWidth={2.5} strokeLinecap="round" fill="none">
        <path d="M-24 0H24" strokeWidth={4} className={STROKE.alto} />
        <path d={`M-24 ${height}H24`} strokeWidth={4} className={STROKE.bajo} />
        <path d={`M0 ${slot}V${slot + OUTPUT}M0 ${y}H${load ? 62 : 74}`} className={cn("transition-colors duration-300", STROKE[levels.y])} />
        <circle cy={y} r={4} className={cn("transition-colors duration-300", FILL[levels.y])} />
        {wires.map(({ node, path }, i) => <path key={i} d={`M${path.map((point) => point.join(" ")).join("L")}`} className={cn("transition-colors duration-300", STROKE[levels[node]])} />)}
        {switches.map((item, i) => {
          const on = isOn(item, inputs)
          const { x, y: top, kind, signal, from, to } = item
          const [a, b] = [top + 11, top + LEAF.height - 11]
          const gate = STROKE[inputs[signal] ? "alto" : "bajo"]
          return (
            <g key={`${kind}${i}`}>
              <path d={`M${x} ${top}V${a}`} className={cn("transition-colors duration-300", STROKE[levels[from]])} />
              <path d={`M${x} ${b}V${top + LEAF.height}`} className={cn("transition-colors duration-300", STROKE[levels[to]])} />
              <path d={`M${x} ${b}V${a}`} strokeWidth={4} style={{ transform: `rotate(${on ? 0 : 32}deg)`, transformOrigin: `${x}px ${b}px` }} className={cn("transition-[transform,stroke] duration-300 motion-reduce:transition-none", on ? STROKE[levels[to]] : "stroke-muted-foreground/60")} />
              <path d={`M${x - 24} ${(a + b) / 2}h${kind === "p" ? 10 : 17}M${x - 7} ${a + 4}V${b - 4}`} strokeWidth={2} className={gate} />
              {kind === "p" && <circle cx={x - 10.5} cy={(a + b) / 2} r={3} strokeWidth={2} className={gate} />}
              <text x={x - 28} y={(a + b) / 2 + 4.5} textAnchor="end" fontSize={13} className="fill-foreground stroke-none font-semibold">{signal}</text>
            </g>
          )
        })}
        <g fontSize={13} className="fill-muted-foreground stroke-none">
          <text x={32} y={4}>V<tspan dy={3} fontSize={10}>DD</tspan></text>
          <text x={32} y={height + 5}>GND</text>
        </g>
        {load ? load(62, y) : <text x={80} y={y + 5} fontSize={15} className="fill-foreground stroke-none font-semibold">Y = {OUT[levels.y]}</text>}
      </g>
    </svg>
  )
}

function InputButtons({ names, inputs, onChange }: { names: string[]; inputs: Inputs; onChange: (inputs: Inputs) => void }) {
  return (
    <div className="flex gap-2">
      {names.map((name) => (
        <Button key={name} type="button" size="sm" variant={inputs[name] ? "default" : "outline"} aria-pressed={inputs[name]} className="w-20 cursor-pointer" onClick={() => onChange({ ...inputs, [name]: !inputs[name] })}>{name} = {inputs[name] ? 1 : 0}</Button>
      ))}
    </div>
  )
}

function Table({ rows, names, inputs, level, onChange }: { rows: Inputs[]; names: string[]; inputs: Inputs; level: (inputs: Inputs) => Level; onChange: (inputs: Inputs) => void }) {
  return (
    <div className={cn("grid gap-1.5 text-center text-xs tabular-nums sm:text-sm", names.length === 1 ? "grid-cols-2" : "grid-cols-4")}>
      {rows.map((row) => {
        const text = names.map((name) => (row[name] ? 1 : 0)).join("")
        const out = level(row)
        const fault = out === "corto" || out === "suelto"
        return (
          <button key={text} type="button" aria-pressed={names.every((name) => row[name] === inputs[name])} onClick={() => onChange(row)} className={cn("cursor-pointer rounded border-2 py-1.5 transition-colors duration-300", names.every((name) => row[name] === inputs[name]) ? "border-foreground font-bold" : "border-border", fault ? "bg-red-500/15" : out === "alto" ? "bg-orange-500/20" : "bg-blue-500/15")}>
            {text} → {OUT[out]}
          </button>
        )
      })}
    </div>
  )
}

const SIMPLE = { inv: "Inversor", nand: "NAND", nor: "NOR" } as const
type Simple = keyof typeof SIMPLE
// Las tres puertas básicas, con los transistores como interruptores.
export function CmosGate() {
  const [gate, setGate] = useState<Simple>("inv")
  const [inputs, setInputs] = useState<Inputs>({ A: false, B: true })
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const pdn = GATES[gate]
  const names = signalsOf(pdn)
  const level = (row: Inputs) => outputLevel(pdn, topNet(pdn, true), row)
  const up = level(inputs) === "alto"
  return (
    <AnimationFrame title="Una puerta hecha de interruptores">
      <Choices label="Puerta" options={(Object.keys(SIMPLE) as Simple[]).map((id) => ({ id, text: SIMPLE[id] }))} value={gate} onChange={setGate} />
      <div className="rounded-lg border bg-background"><div ref={ref} className="min-w-0 overflow-hidden">
        <Schematic pdn={pdn} pun={topNet(pdn, true)} slot={108} inputs={inputs} width={width} label={`${SIMPLE[gate]} con ${names.map((name) => `${name} = ${inputs[name] ? 1 : 0}`).join(" y ")}: la salida es ${up ? 1 : 0}`} />
      </div></div>
      <InputButtons names={names} inputs={inputs} onChange={setInputs} />
      <Table rows={rowsOf(names)} names={names} inputs={inputs} level={level} onChange={(row) => setInputs({ ...inputs, ...row })} />
      <StepNotes
        index={(Object.keys(SIMPLE) as Simple[]).indexOf(gate) * 2 + (up ? 0 : 1)}
        steps={[
          { title: "A = 0: conduce el de arriba", note: "La salida queda unida a la alimentación y sube a 1. El camino a tierra está cortado." },
          { title: "A = 1: conduce el de abajo", note: "La salida queda unida a tierra y baja a 0. El de arriba se ha abierto." },
          { title: "NAND: abajo falta al menos uno", note: "Los de abajo van en fila y basta uno abierto para cortar. Arriba van en paralelo y basta uno cerrado para subir a 1." },
          { title: "NAND: los dos de abajo conducen", note: "Con A = 1 y B = 1 se completa la fila hasta tierra. Arriba se han abierto los dos." },
          { title: "NOR: los dos de arriba conducen", note: "Con A = 0 y B = 0 se completa la fila hasta la alimentación. Abajo están abiertos los dos." },
          { title: "NOR: abajo basta con uno", note: "Los de abajo van en paralelo: cualquiera que reciba un 1 lleva la salida a tierra. Y ese mismo 1 corta la fila de arriba." },
        ]}
      />
    </AnimationFrame>
  )
}

const LONG = { andOr: "\\overline{A\\,(B+C)}", orAnd: "\\overline{A\\,B+C}" } as const satisfies Partial<Record<GateName, string>>
// Por qué la red de arriba es el reflejo de la de abajo: copiándola sin reflejar, algo falla.
export function MirrorNets() {
  const [gate, setGate] = useState<keyof typeof LONG>("andOr")
  const [top, setTop] = useState<"mirror" | "copy">("mirror")
  const [inputs, setInputs] = useState<Inputs>({ A: true, B: false, C: true })
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const pdn = GATES[gate]
  const pun = topNet(pdn, top === "mirror")
  const names = ["A", "B", "C"]
  const now = outputLevel(pdn, pun, inputs)
  return (
    <AnimationFrame title="Una red es el reflejo de la otra">
      <Choices label="Función" options={(Object.keys(LONG) as (keyof typeof LONG)[]).map((value) => ({ value, tex: LONG[value] }))} value={gate} onChange={setGate} />
      <Choices label="Red de arriba" options={[{ id: "mirror", text: "Arriba, reflejada" }, { id: "copy", text: "Arriba, copiada" }]} value={top} onChange={setTop} />
      <div className="rounded-lg border bg-background"><div ref={ref} className="min-w-0 overflow-hidden">
        <Schematic pdn={pdn} pun={pun} slot={148} inputs={inputs} width={width} label={`Con ${names.map((name) => `${name} = ${inputs[name] ? 1 : 0}`).join(", ")} la salida está en ${now}`} />
      </div></div>
      <InputButtons names={names} inputs={inputs} onChange={setInputs} />
      <Table rows={rowsOf(names)} names={names} inputs={inputs} level={(row) => outputLevel(pdn, pun, row)} onChange={setInputs} />
      <StepNotes
        index={now === "corto" ? 2 : now === "suelto" ? 3 : top === "mirror" ? 0 : 1}
        steps={[
          { title: "✓ Conduce una y solo una", note: "Lo que abajo va en serie, arriba va en paralelo. Prueba las ocho entradas: siempre hay un camino, y nunca dos." },
          { title: "Esta entrada sale bien, pero hay otras", note: "Arriba está la misma forma que abajo. Mira las casillas rojas de la tabla." },
          { title: "✗ Cortocircuito", note: "Conducen las dos: hay un camino directo de la alimentación a tierra. No hay ni 0 ni 1, y la puerta se calienta." },
          { title: "✗ La salida se queda suelta", note: "No conduce ninguna. La salida no está unida a nada y nadie sabe qué valor tiene." },
        ]}
      />
    </AnimationFrame>
  )
}

const TOP_ENERGY = 12.6
// La energía se gasta al cambiar: cada carga de la salida se saca de la fuente, y cada descarga la tira a tierra.
export function SwitchingCharge() {
  const [rhythm, setRhythm] = useState<Rhythm>("lenta")
  const [supply, setSupply] = useState(5)
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const clock = useClock(WINDOW, 12, 2.4)
  const { voltage, energy, input, moving } = chargeAt(rhythm, supply, clock.t)
  const samples = Math.ceil((clock.t / WINDOW) * 320)
  const points = Array.from({ length: samples + 1 }, (_, i) => (samples ? (i * clock.t) / samples : 0)).map((x) => ({ x, y: chargeAt(rhythm, supply, x).energy }))
  const level = 56 * (voltage / 5)
  const cycles = edgesOf(rhythm).filter((edge, i) => i % 2 === 0 && edge <= clock.t).length
  return (
    <AnimationFrame title="Solo se paga al cambiar">
      <Choices label="Entrada" options={(Object.keys(RHYTHMS) as Rhythm[]).map((id) => ({ id, text: `Entrada ${id}` }))} value={rhythm} onChange={setRhythm} />
      <Choices label="Alimentación" options={[{ value: 5, text: "5 V" }, { value: 2.5, text: "2,5 V" }]} value={supply} onChange={setSupply} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="min-w-0 rounded-lg border bg-background"><div ref={ref} className="min-w-0 overflow-hidden">
          <Schematic
            pdn={GATES.inv}
            pun={GATES.inv}
            slot={70}
            inputs={{ A: input }}
            width={width}
            label={`La salida está a ${format(voltage, 1)} voltios`}
            load={(x, y) => (
              <g>
                <rect x={x} y={y - 14} width={34} height={60} rx={4} strokeWidth={2} className="fill-background stroke-foreground/70" />
                <rect x={x + 2} y={y + 44 - level} width={30} height={level} rx={2} className="fill-orange-500 stroke-none" />
                <text x={x + 17} y={y + 62} textAnchor="middle" fontSize={12} className="fill-muted-foreground stroke-none">carga</text>
              </g>
            )}
          />
        </div></div>
        <Plot x={[0, WINDOW]} y={[-1.4, TOP_ENERGY]} min={224} max={224} xName="tiempo (µs)" yName="energía gastada (nJ)" label={`Energía gastada: ${format(energy, 1)} nanojulios`}>
          {(scale) => (
            <>
              {[5, 10].map((value) => (
                <g key={value}>
                  <line x1={0} x2={scale.width} y1={scale.py(value)} y2={scale.py(value)} strokeDasharray="2 5" className="stroke-border" />
                  <text x={6} y={scale.py(value) - 4} fontSize={11} className="fill-muted-foreground">{value}</text>
                </g>
              ))}
              {edgesOf(rhythm).map((edge, i) => <line key={edge} x1={scale.px(edge)} x2={scale.px(edge)} y1={scale.py(0)} y2={scale.py(0) + 6} strokeWidth={2} className={i % 2 ? "stroke-blue-500" : "stroke-orange-500"} />)}
              <path d={pathOf(points, scale)} fill="none" strokeWidth={3} className="stroke-orange-500" />
              <circle cx={scale.px(clock.t)} cy={scale.py(energy)} r={5} className="fill-orange-500" />
            </>
          )}
        </Plot>
      </div>
      <TimeControl clock={clock} label={(t) => <>Tiempo: <strong>{t} µs</strong></>} />
      <Stats
        items={[
          { label: "Veces que se llena", value: cycles },
          { label: "Cada vez cuesta", value: `${format(LOAD * supply ** 2)} nJ` },
          { label: "Gastado", value: `${format(energy)} nJ`, className: "text-orange-700 dark:text-orange-400" },
        ]}
      />
      <StepNotes
        index={rhythm === "quieta" ? 0 : moving ? (input ? 2 : 1) : 3}
        steps={[
          { title: "La entrada no cambia, y no se gasta nada", note: "Uno de los dos interruptores está siempre abierto: no hay camino de la alimentación a tierra." },
          { title: "La salida sube: se llena", note: "La carga llega de la alimentación a través del interruptor de arriba. Esto es lo que se paga." },
          { title: "La salida baja: se vacía", note: "Lo que se había cargado se va a tierra por el de abajo. No se recupera." },
          { title: "Entre un cambio y otro, nada", note: "La línea va plana. El gasto depende de cuántas veces cambie la entrada por segundo." },
        ]}
      />
    </AnimationFrame>
  )
}
