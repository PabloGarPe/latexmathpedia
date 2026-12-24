"use client"

import { useEffect, useRef, useState } from "react"
import { Volume2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { HUM, likeness, mix, NOTES, separate, SIGNAL, TONES, waveOf } from "@/lib/animations/tones"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { format, pathOf, Plot, sample, Slider } from "./plot"
import { Stats } from "./tec-diode"

const LOUD = 0.06
const LASTS = 1.6
type Tone = { hz: number; amount: number }
// Suena solo al pulsar, bajito, y se corta al salir o al volver a pulsar.
function useTones() {
  const audio = useRef<{ context: AudioContext; gain: GainNode } | null>(null)
  const stop = () => { void audio.current?.context.close(); audio.current = null }
  useEffect(() => stop, [])
  return (tones: Tone[]) => {
    stop()
    const total = tones.reduce((sum, { amount }) => sum + Math.abs(amount), 0)
    if (!total) return
    const context = new AudioContext()
    const gain = context.createGain()
    gain.connect(context.destination)
    const now = context.currentTime
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(LOUD, now + 0.05)
    gain.gain.setValueAtTime(LOUD, now + LASTS - 0.3)
    gain.gain.linearRampToValueAtTime(0, now + LASTS)
    for (const { hz, amount } of tones) {
      const [wave, part] = [context.createOscillator(), context.createGain()]
      wave.frequency.value = hz
      part.gain.value = amount / total
      wave.connect(part).connect(gain)
      wave.start(now)
      wave.stop(now + LASTS)
    }
    audio.current = { context, gain }
  }
}
const Listen = ({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) => <Button type="button" size="sm" className="w-fit cursor-pointer" disabled={disabled} onClick={onClick}><Volume2 /> Escuchar (bajito)</Button>

const SPAN = 0.024
// Notas que se suman en una sola onda.
export function MixTones() {
  const [on, setOn] = useState([0, 2, 4])
  const play = useTones()
  const hertz = on.map((i) => NOTES[i].hz)
  const top = Math.max(on.length, 1) * 1.08
  return (
    <AnimationFrame title="Elige unas notas">
      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
        {NOTES.map(({ name }, i) => <button key={name} type="button" aria-pressed={on.includes(i)} onClick={() => setOn(on.includes(i) ? on.filter((one) => one !== i) : [...on, i].sort((a, b) => a - b))} className={cn("h-12 cursor-pointer rounded-md border text-sm font-medium outline-none hover:border-foreground/50 focus-visible:ring-2 focus-visible:ring-ring", on.includes(i) && "border-blue-600 bg-blue-500/25 dark:border-blue-400")}>{name}</button>)}
      </div>
      <Plot x={[0, SPAN]} y={[-top, top]} ratio={0.34} min={150} max={210} axes={false} label={`La onda de ${on.length} notas a la vez`}>
        {(scale) => (
          <>
            {on.length > 1 && hertz.map((hz) => <path key={hz} d={pathOf(sample((t) => mix([hz], t), [0, SPAN], 300), scale)} fill="none" strokeWidth={1} className="stroke-blue-600/40 dark:stroke-blue-400/40" />)}
            <path d={pathOf(sample((t) => mix(hertz, t), [0, SPAN], 500), scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
          </>
        )}
      </Plot>
      <Listen disabled={!on.length} onClick={() => play(hertz.map((hz) => ({ hz, amount: 1 })))} />
      <StepNotes
        index={on.length < 2 ? 0 : 1}
        steps={[
          { title: "Una nota sola es una onda limpia", note: "Lo que se ve es cómo empuja el aire, durante dos centésimas de segundo. Más aguda, más vueltas." },
          { title: "Varias a la vez son una sola onda", note: "La naranja es la suma de las azules, y es lo único que le llega a tu oído o al micrófono. Mirándola no se ve qué notas tiene. Y sin embargo, las oyes." },
        ]}
      />
    </AnimationFrame>
  )
}

const HEARD = SIGNAL.map((amount, i) => (i + 1 === 11 ? 0 : amount))
// Preguntar a la onda por un tono: multiplicar y hacer la media.
export function TryTone() {
  const [tone, setTone] = useState(2)
  const [seen, setSeen] = useState<number[]>([2])
  const found = likeness(HEARD, tone)
  const product = (t: number) => waveOf(HEARD, t) * Math.sin(2 * Math.PI * tone * t)
  const area = (sign: 1 | -1) => [{ x: 0, y: 0 }, ...sample((t) => Math.max(sign * product(t), 0) * sign, [0, 1], 300), { x: 1, y: 0 }]
  const move = (next: number) => { setTone(next); setSeen((list) => (list.includes(next) ? list : [...list, next])) }
  const there = Math.abs(found) > 0.05
  return (
    <AnimationFrame title="Pregunta por cada tono">
      <Plot x={[0, 1]} y={[-1.9, 1.9]} ratio={0.28} min={120} max={160} axes={false} label={`La onda y un tono de ${tone} vueltas`}>
        {(scale) => (
          <>
            <path d={pathOf(sample((t) => Math.sin(2 * Math.PI * tone * t), [0, 1], 300), scale)} fill="none" strokeWidth={2} className="stroke-blue-600 dark:stroke-blue-400" />
            <path d={pathOf(sample((t) => waveOf(HEARD, t), [0, 1], 300), scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
          </>
        )}
      </Plot>
      <Plot x={[0, 1]} y={[-1.4, 1.9]} ratio={0.24} min={105} max={140} axes={false} label="El producto de las dos: en verde lo positivo y en rojo lo negativo">
        {(scale) => (
          <>
            <path d={`${pathOf(area(1), scale)}Z`} className="fill-emerald-500/50" />
            <path d={`${pathOf(area(-1), scale)}Z`} className="fill-red-500/50" />
            <line x1={0} x2={scale.width} y1={scale.py(0)} y2={scale.py(0)} className="stroke-foreground/50" />
          </>
        )}
      </Plot>
      <Slider label={<>¿Hay un tono de <strong>{tone}</strong> vueltas?</>} value={tone} range={[1, TONES]} step={1} onChange={move} />
      <div className="flex h-16 items-end gap-1" role="img" aria-label="Lo encontrado en cada tono probado">{HEARD.map((_, i) => <span key={i} className={cn("flex-1 rounded-t-sm", !seen.includes(i + 1) ? "bg-muted" : i + 1 === tone ? "bg-orange-500" : "bg-orange-500/50")} style={{ height: seen.includes(i + 1) ? `${Math.max(100 * Math.abs(likeness(HEARD, i + 1)), 4)}%` : "4%" }} />)}</div>
      <Stats items={[{ label: "Verde menos rojo", value: format(Math.abs(found)), className: there ? "text-emerald-700 dark:text-emerald-400" : undefined }, { label: "Respuesta", value: there ? "sí, hay" : "no hay" }]} />
      <StepNotes
        index={there ? 1 : 0}
        steps={[
          { title: "Lo verde y lo rojo se anulan", note: "Se multiplican la onda (naranja) y el tono por el que se pregunta (azul). Si no tienen nada que ver, unas veces van juntas y otras al revés. Prueba con todos." },
          { title: "✓ Aquí gana lo verde", note: "La onda lleva ese tono dentro: suben y bajan a la vez. Lo que sobra de verde dice cuánto hay." },
        ]}
      />
    </AnimationFrame>
  )
}

const NOISY = SIGNAL.with(HUM, 0.9)
const BASE = 110
// Separar en barras, quitar una y volver a juntar.
export function PullApart() {
  const [off, setOff] = useState<number[]>([])
  const play = useTones()
  const bars = separate(NOISY)
  const kept = bars.map((amount, i) => (off.includes(i) ? 0 : amount))
  const clean = off.includes(HUM) && off.length === 1
  return (
    <AnimationFrame title="Quita el pitido">
      <Plot x={[0, 1]} y={[-2.9, 2.9]} ratio={0.32} min={140} max={190} axes={false} label="La onda que queda al juntar las barras encendidas">
        {(scale) => (
          <>
            <path d={pathOf(sample((t) => waveOf(NOISY, t), [0, 1], 400), scale)} fill="none" strokeWidth={1} className="stroke-foreground/30" />
            <path d={pathOf(sample((t) => waveOf(kept, t), [0, 1], 400), scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
          </>
        )}
      </Plot>
      <div className="flex h-32 items-end gap-1">
        {bars.map((amount, i) => {
          const there = Math.abs(amount) > 0.05
          return (
            <button key={i} type="button" disabled={!there} aria-pressed={there && !off.includes(i)} aria-label={`Tono ${i + 1}`} onClick={() => setOff(off.includes(i) ? off.filter((one) => one !== i) : [...off, i])} className="flex h-full min-w-0 flex-1 cursor-pointer flex-col justify-end rounded-sm text-center text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default">
              <span className={cn("block rounded-t-sm", !there ? "bg-muted" : off.includes(i) ? "border-2 border-dashed border-foreground/40" : "bg-blue-600 dark:bg-blue-400")} style={{ height: `${Math.max(82 * Math.abs(amount), 2)}%` }} />
              <span className="h-4 text-muted-foreground">{i + 1}</span>
            </button>
          )
        })}
      </div>
      <Listen disabled={!kept.some((amount) => Math.abs(amount) > 0.05)} onClick={() => play(kept.flatMap((amount, i) => (Math.abs(amount) > 0.05 ? [{ hz: BASE * (i + 1), amount }] : [])))} />
      <StepNotes
        index={off.length === 0 ? 0 : clean ? 2 : 1}
        steps={[
          { title: "La onda, separada en sus tonos", note: "Cada barra es cuánto hay de un tono. Hay uno agudo que se ha colado. Pulsa una barra para quitarla." },
          { title: "Al juntar las que quedan sale otra onda", note: "La gris es la de antes. Prueba a quitar solo el pitido." },
          { title: "✓ El pitido se ha ido y el resto sigue igual", note: "En la onda no había por dónde cogerlo, porque estaba mezclado en todos los puntos. En las barras era una sola." },
        ]}
      />
    </AnimationFrame>
  )
}
