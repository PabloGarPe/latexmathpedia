"use client"

import { useMemo, useState } from "react"
import { BOX, countHealth, CROWD, DAYS, grown, mortgage, outbreak, peakOf, stairs, TIMES, wave, WAVE_DAYS } from "@/lib/animations/society"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { format, pathOf, Plot, sample, Slider, TimeControl, useClock } from "./plot"
import { Stats } from "./tec-diode"

const NAMES = ["una vez al año", "cada seis meses", "cada cuatro meses", "cada tres meses", "cada dos meses", "cada mes", "cada semana", "cada día", "cada hora"]
// Un euro al cien por cien, cobrando los intereses cada vez más a menudo.
export function SplitYear() {
  const [index, setIndex] = useState(0)
  const times = TIMES[index]
  const steps = useMemo(() => {
    const list = stairs(Math.min(times, 365))
    return list.flatMap((y, k) => (k ? [{ x: k / (list.length - 1), y: list[k - 1] }, { x: k / (list.length - 1), y }] : [{ x: 0, y }]))
  }, [times])
  return (
    <AnimationFrame title="Un euro, durante un año, al 100 %">
      <Plot x={[0, 1.04]} y={[0.8, 3]} ratio={0.55} label={`Un euro con intereses ${NAMES[index]}: al final hay ${format(grown(times), 4)}`} xName="un año" yName="euros">
        {(scale) => (
          <>
            <line x1={0} x2={scale.width} y1={scale.py(Math.E)} y2={scale.py(Math.E)} strokeDasharray="6 5" strokeWidth={2} className="stroke-emerald-600 dark:stroke-emerald-400" />
            <path d={pathOf(sample(Math.exp, [0, 1]), scale)} fill="none" strokeWidth={4} strokeOpacity={0.35} className="stroke-blue-600 dark:stroke-blue-400" />
            <path d={pathOf([...steps, { x: 1.04, y: steps[steps.length - 1].y }], scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
            <text x={scale.px(0.04)} y={scale.py(Math.E) + 17} fontSize={13} className="fill-emerald-700 font-medium dark:fill-emerald-400">2,718…</text>
          </>
        )}
      </Plot>
      <Slider label={<>Te pagan <strong>{NAMES[index]}</strong></>} value={index} range={[0, TIMES.length - 1]} step={1} onChange={setIndex} />
      <Stats items={[{ label: "Cada vez te dan", value: `${format(100 / times, times > 100 ? 3 : 1)} %` }, { label: "Al acabar el año", value: `${format(grown(times), 4)} €`, className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={index === 0 ? 0 : index < 6 ? 1 : 2}
        steps={[
          { title: "Pones uno, te devuelven dos", note: "Un banco absurdo que da el 100 % al año. ¿Y si te diera el 50 % cada seis meses?" },
          { title: "Más a menudo, un poco más", note: "Los intereses que ya has cobrado también dan intereses. Cada escalón es más alto que el anterior." },
          { title: "✓ Pero hay un tope", note: "De cobrar cada semana a cada hora solo se ganan dos céntimos. Nunca llega a pasar de 2,71828…, que es el número e." },
        ]}
      />
    </AnimationFrame>
  )
}

const euros = (value: number) => `${Math.round(value).toLocaleString("es-ES", { useGrouping: "always" }).replace(/\./g, " ")} €`
const LOAN = 150000
// Qué parte de la cuota son intereses, año a año.
export function MortgageYears() {
  const [rate, setRate] = useState(3)
  const [years, setYears] = useState(30)
  const { fee, total, list } = mortgage(LOAN, rate, years)
  const most = fee * 12
  return (
    <AnimationFrame title="Una hipoteca de 150 000 €">
      <Plot x={[0, 40]} y={[0, 1]} ratio={0.42} axes={false} label={`Cada barra es un año. El primero se pagan ${euros(list[0].interest)} de intereses.`}>
        {(scale) => list.map(({ interest, back }, i) => {
          const [x, width] = [scale.px(i + 0.1), Math.max(scale.px(0.8) - scale.px(0), 2)]
          const cut = scale.py(back / most)
          return (
            <g key={i}>
              <rect x={x} width={width} y={cut} height={scale.py(0) - cut} className="fill-blue-500/60" />
              <rect x={x} width={width} y={scale.py((back + interest) / most)} height={cut - scale.py((back + interest) / most)} className="fill-orange-500/80" />
            </g>
          )
        })}
      </Plot>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {[["bg-orange-500/80", "Intereses"], ["bg-blue-500/60", "Lo que devuelves de verdad"]].map(([tone, text]) => <span key={text} className="flex items-center gap-2"><span className={cn("h-3 w-3 rounded-sm", tone)} />{text}</span>)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label={<>Interés: <strong>{format(rate, 1)} %</strong></>} value={rate} range={[0.5, 8]} step={0.1} onChange={setRate} />
        <Slider label={<>Plazo: <strong>{years} años</strong></>} value={years} range={[5, 40]} step={1} onChange={setYears} />
      </div>
      <Stats items={[{ label: "Cuota al mes", value: euros(fee) }, { label: "Intereses, total", value: euros(total), className: "text-orange-700 dark:text-orange-400" }, { label: "Intereses, año 1", value: `${Math.round((100 * list[0].interest) / most)} %` }]} />
      <StepNotes
        index={0}
        steps={[{ title: "La cuota es siempre la misma, pero por dentro cambia", note: "Al principio debes mucho, así que casi todo lo que pagas son intereses. Alargar el plazo baja la cuota y engorda la parte naranja." }]}
      />
    </AnimationFrame>
  )
}

const TONES = ["fill-blue-600 dark:fill-blue-400", "fill-orange-500", "fill-foreground/25"]
// Una caja con gente que se mueve y se contagia al cruzarse.
export function Outbreak() {
  const [moving, setMoving] = useState(100)
  const frames = useMemo(() => outbreak(moving / 100), [moving])
  const counts = useMemo(() => frames.map(countHealth), [frames])
  const clock = useClock(DAYS, 14)
  const day = Math.floor(clock.t)
  const frame = frames[day]
  const after = frames[Math.min(day + 1, DAYS)]
  const part = clock.t - day
  const peak = Math.max(...counts.slice(0, day + 1).map(([, ill]) => ill))
  const over = day === DAYS
  return (
    <AnimationFrame title="Gente en una caja">
      <Plot x={[-0.3, BOX.width + 0.3]} y={[-0.3, BOX.height + 0.3]} ratio={(BOX.height + 0.6) / (BOX.width + 0.6)} min={0} max={420} axes={false} label={`Día ${day}: ${counts[day][1]} personas enfermas`}>
        {(scale) => frame.map(({ x, y, health }, i) => health === 1
          ? <rect key={i} x={scale.px(x + (after[i].x - x) * part) - 4} y={scale.py(y + (after[i].y - y) * part) - 4} width={8} height={8} className={TONES[1]} />
          : <circle key={i} cx={scale.px(x + (after[i].x - x) * part)} cy={scale.py(y + (after[i].y - y) * part)} r={4} className={TONES[health]} />)}
      </Plot>
      <Plot x={[0, DAYS]} y={[0, CROWD]} ratio={0.22} min={90} max={130} axes={false} label="Cuántas personas hay de cada tipo, día a día">
        {(scale) => counts.slice(0, day + 1).map(([well, ill, healed], i) => {
          const [x, width] = [scale.px(i), scale.px(1.08) - scale.px(0)]
          return (
            <g key={i}>
              <rect x={x} width={width} y={0} height={scale.py(CROWD - healed)} className="fill-foreground/15" />
              <rect x={x} width={width} y={scale.py(ill + well)} height={scale.py(ill) - scale.py(ill + well)} className="fill-blue-500/40" />
              <rect x={x} width={width} y={scale.py(ill)} height={scale.py(0) - scale.py(ill)} className="fill-orange-500" />
            </g>
          )
        })}
      </Plot>
      <TimeControl clock={clock} play="Empezar" label={() => <>Día <strong>{day}</strong></>} />
      <Slider label={<>Se mueven <strong>{moving}</strong> de cada 100</>} value={moving} range={[5, 100]} step={5} onChange={(next) => { setMoving(next); clock.set(0) }} />
      <Stats items={[{ label: "Sin contagiar", value: counts[day][0], className: "text-blue-700 dark:text-blue-400" }, { label: "Enfermas", value: counts[day][1], className: "text-orange-700 dark:text-orange-400" }, { label: "Ya curadas", value: counts[day][2] }, { label: "Más a la vez", value: peak }]} />
      <StepNotes
        index={!over ? 0 : counts[DAYS][0] > CROWD / 4 ? 2 : 1}
        steps={[
          { title: "Empieza con dos personas enfermas", note: "Los cuadrados naranjas contagian a quien pasa cerca durante doce días. Después se curan y ya no lo cogen más." },
          { title: "Se ha acabado sola", note: "Nadie ha hecho nada. Cada vez era más difícil que un enfermo se cruzara con alguien que no lo hubiera pasado." },
          { title: "✓ Con menos encuentros, mucha gente se libra", note: "El pico es más bajo y llega más tarde. Compara el número de abajo a la derecha con el de antes." },
        ]}
      />
    </AnimationFrame>
  )
}

const BASE = 3
// Las curvas sin puntos: lo que cambia al bajar los contactos.
export function FlattenCurve() {
  const [reach, setReach] = useState(3)
  const now = useMemo(() => wave(reach), [reach])
  const base = useMemo(() => wave(BASE), [])
  const peak = peakOf(now)
  const curve = (list: typeof now) => list.filter((_, i) => i % 4 === 0).map(({ t, ill }) => ({ x: t, y: ill }))
  const grows = reach > 1
  return (
    <AnimationFrame title="Aplanar la curva">
      <Plot x={[0, WAVE_DAYS]} y={[-0.02, 0.56]} ratio={0.5} label={`Personas enfermas a la vez si cada una contagia a ${format(reach, 1)}`} xName="días" yName="enfermos a la vez">
        {(scale) => (
          <>
            <path d={pathOf(curve(base), scale)} fill="none" strokeWidth={2} strokeDasharray="5 5" className="stroke-foreground/40" />
            <path d={`${pathOf(curve(now), scale)}L${scale.px(WAVE_DAYS)} ${scale.py(0)}L${scale.px(0)} ${scale.py(0)}Z`} className="fill-orange-500/20" />
            <path d={pathOf(curve(now), scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
            {grows && <circle cx={scale.px(peak.t)} cy={scale.py(peak.ill)} r={5} className="fill-orange-600 dark:fill-orange-400" />}
          </>
        )}
      </Plot>
      <Slider label={<>Al principio, cada enfermo contagia a <strong>{format(reach, 1)}</strong></>} value={reach} range={[0.5, 5]} step={0.1} onChange={setReach} />
      <Stats items={[{ label: "Enfermos en el peor día", value: grows ? `${Math.round(100 * peak.ill)} %` : "no llega a subir", className: "text-orange-700 dark:text-orange-400" }, { label: "Gira cuando quedan sin pasarla", value: grows ? `${Math.round(100 / reach)} %` : "—" }]} />
      <StepNotes
        index={!grows ? 0 : reach < 2.5 ? 1 : 2}
        steps={[
          { title: "✓ Con menos de uno, se apaga", note: "Cada enfermo deja menos de otro enfermo. No hay ola." },
          { title: "Más baja y más larga", note: "Con menos contactos hay menos gente enferma a la vez, y eso es lo que llena un hospital. La raya de puntos es la de antes." },
          { title: "Sube hasta que falta gente a la que contagiar", note: "Con 3, el giro llega cuando queda por pasarla una de cada tres personas: entonces, de los tres contagios, dos caen en alguien que ya la ha pasado." },
        ]}
      />
    </AnimationFrame>
  )
}
