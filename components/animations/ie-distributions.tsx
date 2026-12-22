"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { seededRandom } from "@/lib/random"
import { F_CRITICAL, fDensity, fExperiments, fTail, groupsOf, maxDistance, meanSquares, normals, TARGETS } from "@/lib/animations/inference"
import { normalCdf } from "@/lib/tools/stats/normal"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, Handle, pathOf, Plot, Readout, sample, Slider, TimeControl, useAnimation, useClock, type Range } from "./plot"

const SOURCES = [{ id: "suya", text: "Los datos salen de F" }, { id: "otra", text: "Salen de otra" }]
const MANY = 300
const F = (x: number) => normalCdf(0, 1, x)
const CDF_X: Range = [-3.2, 3.4]

// La ojiva empírica, dato a dato, y la distancia máxima hasta F.
export function EmpiricalCdf() {
  const [source, setSource] = useState("suya")
  const clock = useClock(MANY, 9, 12)
  const n = Math.max(1, Math.round(clock.t))
  const values = useMemo(() => normals(21, MANY).map((z) => (source === "suya" ? z : 0.6 + z)), [source])
  const data = values.slice(0, n).sort((a, b) => a - b)
  const { distance, x, step } = maxDistance(data, F)
  return (
    <AnimationFrame title="La escalera de los datos y la curva F">
      <Choices label="De dónde salen los datos" options={SOURCES} value={source} onChange={setSource} />
      <Plot x={CDF_X} y={[-0.08, 1.08]} ratio={0.5} min={230} max={310} label={`Con ${n} datos, la distancia máxima es ${format(distance, 3)}`}>
        {(scale) => (
          <>
            <path d={pathOf(sample(F, CDF_X), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
            <path d={`M0 ${scale.py(0)}${data.map((value, i) => `H${scale.px(value).toFixed(1)}V${scale.py((i + 1) / n).toFixed(1)}`).join("")}H${scale.width}`} fill="none" strokeWidth={2} className="stroke-orange-500" />
            <path d={data.map((value) => `M${scale.px(value).toFixed(1)} ${scale.py(0)}v6`).join("")} strokeWidth={1} className="stroke-orange-500" />
            <line x1={scale.px(x)} x2={scale.px(x)} y1={scale.py(step)} y2={scale.py(F(x))} strokeWidth={5} className="stroke-red-500" />
          </>
        )}
      </Plot>
      <TimeControl clock={clock} play="Añadir datos" label={() => `n = ${n}`} />
      <Readout items={[{ label: "Distancia máxima (rojo):", value: format(distance, 3), tone: "bad" }]} />
      <StepNotes
        index={source === "suya" ? 0 : 1}
        steps={[
          { title: "La distancia se va a 0", note: "Cada dato sube la escalera un peldaño de 1/n. Con muchos, los peldaños no se ven, y la escalera se pega a la curva en todas partes a la vez." },
          { title: "La distancia se queda", note: "La escalera se pega a la curva de la que salen de verdad los datos, que no es esta. Por muchos que añadas, el hueco no se cierra." },
        ]}
      />
    </AnimationFrame>
  )
}

const DRAWS = 3000
// Números uniformes que entran por el eje vertical, chocan con F y caen.
export function InverseTransform() {
  const [id, setId] = useState("exponencial")
  const [count, setCount] = useState(1)
  const [flight, setFlight] = useState(0.8)
  const { run, stop, running } = useAnimation()
  const index = TARGETS.findIndex((option) => option.id === id)
  const target = TARGETS[index]
  const { inverse, pdf, bin } = target
  const us = useMemo(() => { const random = seededRandom(14); return Array.from({ length: DRAWS }, random) }, [])
  const u = us[count - 1]
  const landing = inverse(u)
  const left = -0.35
  const landed = us.slice(0, flight < 1 ? count - 1 : count).map(inverse)
  const offset = pdf ? 0 : -0.5
  const bars = Array.from({ length: Math.round(5 / bin) }, (_, i) => {
    const from = i * bin + offset
    return { from, height: landed.length ? landed.filter((x) => x >= from && x < from + bin).length / landed.length / bin : 0 }
  })
  const one = () => {
    setCount(count + 1)
    setFlight(0)
    run(1300, setFlight)
  }
  const many = () => {
    setFlight(1)
    run(1500, (t) => setCount(count + Math.round(300 * t)))
  }
  const choose = (value: string) => {
    stop()
    setId(value)
    setFlight(1)
  }
  const [across, down] = [Math.min(flight * 2, 1), Math.max(flight * 2 - 1, 0)]
  return (
    <AnimationFrame title="Entra un número al azar, sale un dato">
      <Choices label="Distribución que se busca" options={TARGETS} value={id} onChange={choose} />
      <Plot x={[left, 5]} y={[-0.06, 1.1]} ratio={0.42} min={210} max={260} label={`u = ${format(u)} da x = ${format(landing)}`}>
        {(scale) => (
          <>
            <path d={us.slice(Math.max(0, count - 60), count).map((value) => `M${scale.px(left)} ${scale.py(value).toFixed(1)}h9`).join("")} strokeWidth={1.5} className="stroke-orange-500/50" />
            <path d={pathOf(sample(target.F, [0, 5], 500), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
            <path d={`M${scale.px(left)} ${scale.py(u)}H${scale.px(left + (landing - left) * across)}${down ? `V${scale.py(u * (1 - down))}` : ""}`} fill="none" strokeWidth={2} strokeDasharray="5 4" className="stroke-orange-500" />
            <circle cx={scale.px(left + (landing - left) * across)} cy={scale.py(u * (1 - down))} r={6.5} className="fill-orange-500" />
            <text x={scale.px(left) + 14} y={scale.py(1.02)} fontSize={13} className="fill-muted-foreground">u, entre 0 y 1</text>
            <text x={scale.width - 8} y={scale.py(0.9)} textAnchor="end" fontSize={13} className="fill-blue-700 dark:fill-blue-400">F(x)</text>
          </>
        )}
      </Plot>
      <Plot x={[left, 5]} y={[-0.14 * target.top, target.top]} ratio={0.24} min={130} max={150} label={`Reparto de ${landed.length} datos`}>
        {(scale) => (
          <>
            {bars.map(({ from, height }) => <rect key={from} x={scale.px(from + bin * 0.04)} width={scale.px(bin * 0.92) - scale.px(0)} y={scale.py(height)} height={scale.py(0) - scale.py(height)} className="fill-orange-500/40" />)}
            {pdf ? (
              <path d={pathOf(sample(pdf, [0, 5]), scale)} fill="none" strokeWidth={2} className="stroke-blue-500" />
            ) : (
              target.values.map((p, i) => <path key={i} d={`M${scale.px(i + 0.52)} ${scale.py(p)}H${scale.px(i + 1.48)}`} strokeWidth={3} className="stroke-blue-500" />)
            )}
            {[1, 2, 3, 4].map((value) => <text key={value} x={scale.px(value)} y={scale.height - 4} textAnchor="middle" fontSize={12} className="fill-muted-foreground">{value}</text>)}
          </>
        )}
      </Plot>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={running || count >= DRAWS} onClick={one}>
          Lanzar uno
        </Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={running || count + 300 > DRAWS} onClick={many}>
          300 más
        </Button>
        <Button type="button" size="sm" variant="ghost" className="cursor-pointer" onClick={() => { stop(); setCount(1); setFlight(1) }}>
          Vaciar
        </Button>
        <Readout items={[{ label: "u =", value: format(u) }, { label: "x =", value: format(landing, pdf ? 2 : 0), tone: "moving" }, { label: "Datos:", value: landed.length }]} />
      </div>
      <StepNotes
        index={index}
        steps={[
          { title: "Donde F sube deprisa caen muchos", note: "Cerca del 0 la curva es muy empinada: un trozo grande del eje vertical va a parar a un trocito del horizontal. Por eso ahí se amontonan." },
          { title: "La misma máquina, otra curva", note: "Los números que entran son los mismos. Solo ha cambiado la pared contra la que chocan, y ahora se amontonan en el centro." },
          { title: "Con una discreta, F es una escalera", note: "Los números chocan con la pared de un escalón. Un escalón que mide 0,5 recoge la mitad: es repartir el intervalo [0, 1] en trozos, como en el primer método de los apuntes." },
        ]}
      />
    </AnimationFrame>
  )
}

const NAMES = ["A", "B", "C"]
const VIEWS = [{ id: "dentro", text: "Distancias dentro" }, { id: "entre", text: "Distancias entre grupos" }]
// Tres grupos que se arrastran: la separación entre medias se compara con lo que varía cada grupo.
export function AnovaGroups() {
  const [means, setMeans] = useState([3.4, 6, 6.8])
  const [spread, setSpread] = useState(1)
  const [view, setView] = useState("dentro")
  const groups = groupsOf(means, spread)
  const { total, factor, error, f } = meanSquares(groups)
  const rejects = f > F_CRITICAL
  return (
    <AnimationFrame title="Arrastra las medias de los tres grupos">
      <Choices label="Qué se dibuja" options={VIEWS} value={view} onChange={setView} />
      <Plot x={[0, 12]} y={[0, 3]} ratio={0.42} min={240} max={280} label={`F = ${format(f)}`}>
        {(scale) => (
          <>
            <line x1={scale.px(total)} x2={scale.px(total)} y1={0} y2={scale.height} strokeWidth={2} strokeDasharray="5 5" className="stroke-foreground/60" />
            {groups.map((group, g) => {
              const middle = 2.5 - g
              return (
                <g key={g}>
                  {g > 0 && <line x1={0} x2={scale.width} y1={scale.py(3 - g)} y2={scale.py(3 - g)} className="stroke-border" />}
                  <text x={10} y={scale.py(middle) + 5} fontSize={14} fontWeight={600} className="fill-muted-foreground">{NAMES[g]}</text>
                  {group.map((value, i) => {
                    const y = scale.py(middle + 0.32 - i * 0.16)
                    return (
                      <g key={i}>
                        {view === "dentro" ? <line x1={scale.px(value)} x2={scale.px(means[g])} y1={y} y2={y} strokeWidth={2} className="stroke-orange-500/70" /> : <line x1={scale.px(means[g])} x2={scale.px(total)} y1={y} y2={y} strokeWidth={2} className="stroke-blue-500/70" />}
                        <circle cx={scale.px(value)} cy={y} r={4} className="fill-foreground/70" />
                      </g>
                    )
                  })}
                  <line x1={scale.px(means[g])} x2={scale.px(means[g])} y1={scale.py(middle + 0.42)} y2={scale.py(middle - 0.42)} strokeWidth={3} className="stroke-blue-500" />
                  <Handle scale={scale} x={means[g]} y={middle} value={means[g]} range={[1.5, 10.5]} step={0.1} label={`Media del grupo ${NAMES[g]}`} className="fill-blue-500" onMove={(value) => setMeans(means.map((old, i) => (i === g ? value : old)))} />
                </g>
              )
            })}
          </>
        )}
      </Plot>
      <Slider label={`Lo que varía cada grupo por dentro: ${format(spread, 1)}`} value={spread} range={[0.3, 3]} step={0.1} onChange={setSpread} />
      <Readout items={[{ label: "Entre grupos, CMF =", value: format(factor), tone: "exact" }, { label: "Dentro, CME =", value: format(error), tone: "moving" }, { label: "F = CMF/CME =", value: format(f), tone: rejects ? "bad" : "neutral" }, { label: "p-valor:", value: fTail(f) < 0.0001 ? "< 0,0001" : format(fTail(f), 4) }]} />
      <StepNotes
        index={rejects ? 0 : 1}
        steps={[
          { title: `F pasa de ${format(F_CRITICAL)}: se rechaza que sean iguales`, note: "Las medias están más separadas de lo que explicaría la variación de cada grupo. No dice cuál es distinta, solo que alguna lo es." },
          { title: `F no llega a ${format(F_CRITICAL)}: no se puede decir que sean distintas`, note: "Con lo que varía cada grupo, unas medias así de separadas salen a menudo por casualidad." },
        ]}
      />
    </AnimationFrame>
  )
}

const TRUTHS = [{ id: "iguales", text: "Los tres grupos son iguales" }, { id: "distintos", text: "Uno es distinto" }]
// El límite cae justo entre dos barras.
const BIN = F_CRITICAL / 8
const BARS = 19
const TOP_F = BARS * BIN
const LIMIT = 4000
// Muchos experimentos enteros: cuánto vale F cuando no hay nada que encontrar, y cuando sí.
export function FSimulation() {
  const [truth, setTruth] = useState("iguales")
  const [count, setCount] = useState(20)
  const { run, stop, running } = useAnimation()
  const values = useMemo(() => fExperiments(31, LIMIT, truth === "iguales" ? [0, 0, 0] : [0, 0, 1.5]), [truth])
  const seen = values.slice(0, count)
  const over = seen.filter((f) => f > F_CRITICAL).length
  // La última barra recoge todo lo que no cabe.
  const bars = Array.from({ length: BARS }, (_, i) => seen.filter((f) => Math.min(Math.floor(f / BIN), BARS - 1) === i).length / count / BIN)
  return (
    <AnimationFrame title="Repite el experimento muchas veces">
      <Choices label="Lo que pasa de verdad" options={TRUTHS} value={truth} onChange={(value) => { stop(); setTruth(value) }} />
      <Plot x={[0, TOP_F]} y={[-0.12, 1.1]} ratio={0.4} min={200} max={260} label={`${over} de ${count} experimentos pasan del límite`}>
        {(scale) => (
          <>
            {bars.map((height, i) => <rect key={i} x={scale.px(i * BIN) + 1} width={Math.max(scale.px(BIN) - 2, 0)} y={scale.py(height)} height={scale.py(0) - scale.py(height)} className={i >= 8 ? "fill-red-500/50" : "fill-orange-500/40"} />)}
            <path d={pathOf(sample(fDensity, [0, TOP_F]), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
            <line x1={scale.px(F_CRITICAL)} x2={scale.px(F_CRITICAL)} y1={24} y2={scale.py(0)} strokeWidth={2.5} className="stroke-red-500" />
            <text x={scale.px(F_CRITICAL) + 6} y={36} fontSize={13} className="fill-red-700 dark:fill-red-400">límite: {format(F_CRITICAL)}</text>
            {[2, 4, 6, 8].map((value) => <text key={value} x={scale.px(value)} y={scale.height - 5} textAnchor="middle" fontSize={12} className="fill-muted-foreground">{value}</text>)}
          </>
        )}
      </Plot>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={running || count + 500 > LIMIT} onClick={() => run(1600, (t) => setCount(count + Math.round(500 * t)))}>
          500 experimentos más
        </Button>
        <Button type="button" size="sm" variant="ghost" className="cursor-pointer" onClick={() => { stop(); setCount(20) }}>
          Volver a 20
        </Button>
      </div>
      <Readout items={[{ label: "Experimentos:", value: count }, { label: "Pasan del límite:", value: `${format((over / count) * 100, 1)} %`, tone: "bad" }]} />
      <StepNotes
        index={truth === "iguales" ? 0 : 1}
        steps={[
          { title: "Aquí no hay nada que encontrar", note: "F ronda el 1, pero a veces sale grande por pura suerte. El límite se pone donde eso solo pasa el 5 % de las veces. En azul, lo que dice la teoría." },
          { title: "Aquí sí lo hay", note: "Las barras se van hacia la derecha y muchas más pasan del límite. Las que no pasan son experimentos en los que la diferencia existía y no se vio." },
        ]}
      />
    </AnimationFrame>
  )
}
