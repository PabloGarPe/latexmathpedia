"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { CLICKS, DEAD_END, netOf, PAGES, PLACES, ranking, ranks, visits, walk, WEB, type WebLink } from "@/lib/animations/surfer"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Head, NetPlot, Track, trackOf } from "./mor-net"
import { Choices, TimeControl, useClock, type Scale } from "./plot"

// El área de cada página crece con lo que le toca.
const radiusOf = (share: number) => 9 + 32 * Math.sqrt(share)
function Links({ scale, links, radii, light }: { scale: Scale; links: WebLink[]; radii: number[]; light?: number | null }) {
  const net = netOf(links)
  return links.map(([from, to], i) => {
    const points = trackOf(scale, net, i, undefined, radii)
    const on = light === from
    return (
      <g key={`${from}-${to}`}>
        <Track points={points} width={on ? 3 : 2} className={on ? "stroke-orange-500" : "stroke-foreground/30"} />
        <Head points={points} className={on ? "fill-orange-500" : "fill-foreground/40"} />
      </g>
    )
  })
}
function Page({ scale, page, radius, className, onPress, pressed }: { scale: Scale; page: number; radius: number; className: string; onPress?: () => void; pressed?: boolean }) {
  const [x, y] = [scale.px(PLACES[page][0]), scale.py(PLACES[page][1])]
  return (
    <g {...(onPress && { role: "button", tabIndex: 0, "aria-pressed": pressed, "aria-label": `Página ${PAGES[page]}`, onClick: onPress, onKeyDown: (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onPress() } } })} className={onPress && "group cursor-pointer outline-none"}>
      {onPress && <circle cx={x} cy={y} r={Math.max(radius, 18) + 4} fill="transparent" strokeWidth={2} className="stroke-transparent group-focus-visible:stroke-ring" />}
      <circle cx={x} cy={y} r={radius} className="fill-background" />
      <circle cx={x} cy={y} r={radius} strokeWidth={2} className={className} />
      <text x={x} y={y + 5} textAnchor="middle" fontSize={14} className="fill-foreground font-semibold">{PAGES[page]}</text>
    </g>
  )
}
function ShareBars({ shares, order, tone }: { shares: number[]; order: number[]; tone: string }) {
  return (
    <div className="grid gap-1 text-sm tabular-nums">
      {order.map((page, i) => (
        <div key={i} className="grid grid-cols-[2.5rem_1fr_3rem] items-center gap-2">
          <span className="text-muted-foreground">{i + 1}.ª <strong className="text-foreground">{PAGES[page]}</strong></span>
          <span className="h-3 rounded-sm bg-muted"><span className={cn("block h-full rounded-sm", tone)} style={{ width: `${Math.min(100 * shares[page], 100)}%` }} /></span>
          <span className="text-right">{Math.round(100 * shares[page])} %</span>
        </div>
      ))}
    </div>
  )
}

type Mode = "normal" | "callejon" | "salta"
const MODES: Record<Mode, { links: WebLink[]; jumps: boolean }> = { normal: { links: WEB, jumps: true }, callejon: { links: DEAD_END, jumps: false }, salta: { links: DEAD_END, jumps: true } }
// Alguien que pulsa enlaces sin leer nada. El tamaño de cada página son sus visitas.
export function RandomSurfer() {
  const [mode, setMode] = useState<Mode>("normal")
  const { links, jumps } = MODES[mode]
  const path = useMemo(() => walk(links, jumps), [links, jumps])
  const clock = useClock(1, 16)
  // Empieza despacio, para seguirlo, y acaba deprisa.
  const place = CLICKS * clock.t ** 3
  const clicks = Math.floor(place)
  const part = place - clicks
  const count = visits(path, clicks)
  const shares = count.map((value) => value / (clicks + 1))
  // Con pocos clics se suaviza, para que la primera página no lo tape todo.
  const radii = count.map((value) => radiusOf((value + 3) / (clicks + 1 + 3 * PAGES.length)))
  const [here, next] = [path[clicks], path[Math.min(clicks + 1, CLICKS)]]
  const slide = clicks < 60 ? Math.min(part * 1.6, 1) : 0
  return (
    <AnimationFrame title="Pulsar enlaces sin mirar">
      <Choices label="Red de páginas" options={[{ id: "normal", text: "Red normal" }, { id: "callejon", text: "E no enlaza a nadie" }, { id: "salta", text: "Y si a veces salta" }]} value={mode} onChange={(next) => { setMode(next); clock.set(0) }} />
      <NetPlot label="Seis páginas con sus enlaces y alguien que las recorre" ratio={0.62} min={240}>
        {(scale) => {
          const at = (page: number) => [scale.px(PLACES[page][0]), scale.py(PLACES[page][1])]
          const [a, b] = [at(here), at(next)]
          return (
            <>
              <Links scale={scale} links={links} radii={radii} />
              {PAGES.map((_, page) => <Page key={page} scale={scale} page={page} radius={radii[page]} className="fill-blue-500/25 stroke-blue-600 dark:stroke-blue-400" />)}
              <circle cx={a[0] + (b[0] - a[0]) * slide} cy={a[1] + (b[1] - a[1]) * slide - 14} r={6} strokeWidth={2} className="fill-orange-500 stroke-background" />
            </>
          )
        }}
      </NetPlot>
      <TimeControl clock={clock} play="Navegar" label={() => <>Clics: <strong>{clicks}</strong></>} />
      <ShareBars shares={shares} order={PAGES.map((_, i) => i).sort((p, q) => count[q] - count[p] || p - q)} tone="bg-blue-600 dark:bg-blue-400" />
      <StepNotes
        index={{ normal: 0, callejon: 1, salta: 2 }[mode]}
        steps={[
          { title: "La página crece cada vez que se visita", note: "Elige un enlace a ciegas en cada página, y de vez en cuando se cansa y salta a otra cualquiera. Al principio baila mucho; luego se queda quieto." },
          { title: "Un callejón se lo queda todo", note: "Aquí no salta nunca. Llega a E, no hay enlaces, y ahí se queda. El orden ya no dice nada." },
          { title: "✓ Saltar lo arregla", note: "Si no hay por dónde seguir, salta a cualquier sitio. Y aunque lo haya, también lo hace una de cada seis o siete veces." },
        ]}
      />
    </AnimationFrame>
  )
}

const same = (a: WebLink[], b: WebLink[]) => a.length === b.length && a.every(([from, to]) => b.some(([x, y]) => x === from && y === to))
// La misma red para quitar y poner enlaces: el orden se recalcula al momento.
export function LinkEditor() {
  const [links, setLinks] = useState<WebLink[]>(WEB)
  const [from, setFrom] = useState<number | null>(null)
  const shares = useMemo(() => ranks(links), [links])
  const radii = shares.map(radiusOf)
  const press = (page: number) => {
    if (from === null) return setFrom(page)
    if (from !== page) setLinks(links.some(([a, b]) => a === from && b === page) ? links.filter(([a, b]) => a !== from || b !== page) : [...links, [from, page]])
    setFrom(null)
  }
  return (
    <AnimationFrame title="Pon y quita enlaces">
      <NetPlot label="Seis páginas y sus enlaces, para cambiarlos" ratio={0.62} min={240}>
        {(scale) => (
          <>
            <Links scale={scale} links={links} radii={radii} light={from} />
            {PAGES.map((_, page) => <Page key={page} scale={scale} page={page} radius={radii[page]} pressed={page === from} onPress={() => press(page)} className={page === from ? "fill-orange-500/40 stroke-orange-500" : "fill-blue-500/25 stroke-blue-600 dark:stroke-blue-400"} />)}
          </>
        )}
      </NetPlot>
      <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => { setLinks(WEB); setFrom(null) }}>Volver al principio</Button>
      <ShareBars shares={shares} order={ranking(shares)} tone="bg-orange-500" />
      <StepNotes
        index={from !== null ? 1 : same(links, WEB) ? 0 : 2}
        steps={[
          { title: "E va segunda con un solo enlace", note: "F tiene dos, pero de páginas que nadie visita. A la E la enlaza la A. Pulsa una página para empezar un enlace." },
          { title: `Desde ${PAGES[from ?? 0]}, ¿adónde?`, note: "Pulsa la página de destino. Si el enlace ya está, se quita." },
          { title: "El orden cambia al momento", note: "Prueba a que la A enlace también a la F. La E baja: lo que da la A se reparte ahora entre dos." },
        ]}
      />
    </AnimationFrame>
  )
}
