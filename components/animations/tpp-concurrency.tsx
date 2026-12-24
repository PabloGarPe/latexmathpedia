"use client"

import { useState } from "react"
import { Heart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { bestThreads, downloads, masterRun, mergeParts, MOST_THREADS, NUMBERS, threadTasks, threadTime, TIMES, WINDOW_TIME, type Operation, type Task, type Together } from "@/lib/animations/paradigms"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, Handle, pathOf, Plot, Slider, TimeControl, useClock } from "./plot"
import { Stats } from "./tec-diode"
import { Code } from "./tpp-parts"

const range = (count: number) => Array.from({ length: count }, (_, i) => i)
type Piece = { from: number; to: number; className: string; text?: string }
// Una fila de tiempo: solo se pinta lo que ya ha pasado en el instante `now`.
function Lane({ name, pieces, now, end, value, hidden, className }: { name: string; pieces: Piece[]; now: number; end: number; value?: string; hidden?: boolean; className?: string }) {
  return (
    <div className={cn("grid items-center gap-2 text-xs sm:text-sm", value === undefined ? "grid-cols-[4.5rem_minmax(0,1fr)]" : "grid-cols-[4.5rem_minmax(0,1fr)_2.5rem]", hidden && "invisible", className)}>
      <span className="truncate">{name}</span>
      <div className="relative h-7 overflow-hidden rounded border bg-background">
        {pieces.filter((piece) => piece.from < now).map((piece) => (
          <span key={`${piece.from}-${piece.className}`} style={{ left: `${((piece.from / end) * 100).toFixed(2)}%`, width: `${(((Math.min(piece.to, now) - piece.from) / end) * 100).toFixed(2)}%` }} className={cn("@container absolute inset-y-0 grid place-items-center overflow-hidden text-[11px] font-medium whitespace-nowrap", piece.className)}>
            {/* El rótulo sale cuando el trozo es bastante ancho para él. */}
            {piece.text && <span className={piece.text.length > 8 ? "hidden @[7.5rem]:inline" : "hidden @[2.5rem]:inline"}>{piece.text}</span>}
          </span>
        ))}
        <span style={{ left: `${((now / end) * 100).toFixed(2)}%` }} className="absolute inset-y-0 w-px bg-foreground/60" />
      </div>
      {value !== undefined && <strong className="text-right tabular-nums">{value}</strong>}
    </div>
  )
}

const WAIT = "bg-[repeating-linear-gradient(135deg,var(--muted)_0_5px,transparent_5px_10px)] text-foreground"
const CHUNK = ["bg-sky-600 text-white", "bg-violet-600 text-white", "bg-emerald-700 text-white", "bg-amber-700 text-white", "bg-pink-700 text-white"]
const LANES = 5
// La suma del array de los apuntes: el maestro reparte, espera con Join y junta.
export function MasterWorker() {
  const [workers, setWorkers] = useState(4)
  const [mode, setMode] = useState<"join" | "rush">("join")
  const join = mode === "join"
  const clock = useClock(TIMES.end, 9, 3)
  const { threads, launched, joined, reads, done, total } = masterRun(workers, join)
  const now = clock.t
  const phase = now < launched ? 0 : now < joined ? 1 : now < done ? 2 : 3
  const seen = reads.filter((read) => read.at <= now)
  const soFar = phase === 3 ? total : seen.reduce((sum, read) => sum + read.value, 0)
  return (
    <AnimationFrame title="Sumar un array entre varios">
      <Choices label="Hilos" options={[1, 2, 4, 5].map((value) => ({ value, text: `${value} ${value === 1 ? "hilo" : "hilos"}` }))} value={workers} onChange={setWorkers} />
      <Choices label="Espera" options={[{ id: "join", text: "Con Join" }, { id: "rush", text: "Sin Join" }]} value={mode} onChange={setMode} />
      <div className="grid grid-cols-10 gap-1 text-center text-sm font-semibold tabular-nums">
        {NUMBERS.map((n, i) => <span key={n} className={cn("grid h-8 place-items-center rounded transition-colors duration-300", CHUNK[threads.findIndex((thread) => i >= thread.from && i < thread.to)])}>{n}</span>)}
      </div>
      <div className="space-y-1.5">
        <Lane
          name="Maestro"
          now={now}
          end={TIMES.end}
          value={phase < 2 ? "" : String(soFar)}
          pieces={[
            { from: 0, to: launched, className: "bg-foreground/80 text-background", text: "lanza" },
            { from: launched, to: joined, className: WAIT, text: "espera" },
            { from: joined, to: done, className: "bg-orange-600 text-white", text: "junta" },
          ]}
        />
        {range(LANES).map((i) => {
          const thread = threads[i]
          return <Lane key={i} name={`Hilo ${i + 1}`} hidden={!thread} now={now} end={TIMES.end} value={thread && thread.end <= now ? String(thread.sum) : "0"} pieces={thread ? [{ from: thread.start, to: thread.end, className: CHUNK[i] }] : []} />
        })}
      </div>
      <TimeControl clock={clock} label={(t) => <>Tiempo: <strong>{t}</strong></>} />
      <Stats items={[{ label: "Acaba en", value: format(done, 1) }, { label: "Suma", value: phase === 3 ? total : "…", className: phase === 3 ? (total === 55 ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400") : undefined }]} />
      <StepNotes
        index={phase === 3 ? (total === 55 ? 3 : 4) : phase === 2 && !join ? 5 : phase}
        steps={[
          { title: "El maestro reparte", note: "Corta el array en trozos y crea un hilo para cada uno. Crear un hilo también lleva tiempo." },
          { title: "Join: el maestro se para a esperar", note: "Cada hilo va a su ritmo y no se sabe cuál acaba antes. Hay que esperar al último." },
          { title: "Junta los resultados", note: "Todos han terminado, así que cada resultado ya está en su sitio. Queda sumarlos." },
          { title: "✓ 55, pase lo que pase", note: "Prueba con otro número de hilos. La suma no cambia, y el tiempo baja menos de lo que uno espera." },
          { title: `✗ Ha salido ${total}, y no 55`, note: "Los hilos que faltaban aún tenían un 0 en su resultado. No hay ningún error a la vista: solo un número que está mal." },
          { title: "Recoge sin mirar si han acabado", note: "Nadie le ha dicho que espere. Lee lo que haya en ese momento en cada resultado." },
        ]}
      />
    </AnimationFrame>
  )
}

const OPERATIONS: { id: Operation; text: string }[] = [
  { id: "suma", text: "Suma" },
  { id: "maximo", text: "Máximo" },
  { id: "resta", text: "Resta" },
  { id: "medias", text: "Media" },
  { id: "sumaYCuenta", text: "Suma y cuenta" },
]
const number = (value: number) => format(value, Number.isInteger(value) ? 0 : 2)
// No todo se puede partir: juntar los trozos tiene que dar lo mismo que hacerlo de una vez.
export function MergeParts() {
  const [operation, setOperation] = useState<Operation>("medias")
  const [workers, setWorkers] = useState(4)
  const { parts, partial, result, expected, ok } = mergeParts(operation, workers)
  const counting = operation === "sumaYCuenta"
  const equal = parts.every((part) => part.length === parts[0].length)
  return (
    <AnimationFrame title="¿Se puede partir y juntar?">
      <Choices label="Operación" options={OPERATIONS} value={operation} onChange={setOperation} />
      <Slider label={`${workers} hilos`} value={workers} range={[2, 5]} step={1} onChange={setWorkers} />
      <div className="grid h-[13.5rem] content-start gap-1.5">
        {parts.map((part, i) => (
          <div key={i} className="grid grid-cols-[minmax(0,1fr)_5.5rem] items-center gap-2 text-sm tabular-nums">
            <div className="grid grid-cols-5 gap-1 text-center">
              {part.map((n) => <span key={n} className={cn("grid h-9 place-items-center rounded font-semibold", CHUNK[i])}>{n}</span>)}
            </div>
            <span className="rounded border bg-background py-1.5 text-center font-semibold">→ {number(partial[i])}{counting && ` (${part.length})`}</span>
          </div>
        ))}
      </div>
      <Stats
        items={[
          { label: "Juntando los trozos", value: number(result), className: ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400" },
          { label: "De una sola vez", value: number(expected), className: "text-blue-700 dark:text-blue-400" },
        ]}
      />
      <StepNotes
        index={{ suma: 0, maximo: 1, resta: 2, medias: ok && equal ? 4 : 3, sumaYCuenta: 5 }[operation]}
        steps={[
          { title: "✓ La suma se deja", note: "Da igual por dónde cortes: sumar las sumas es sumar todo." },
          { title: "✓ El máximo también", note: "El mayor de todos tiene que ser el mayor de su trozo." },
          { title: "✗ La resta no", note: "Restar en otro orden da otra cosa. Aquí el resultado depende de cuántos hilos uses, y eso es una mala señal." },
          { title: "✗ La media de las medias no es la media", note: "Un trozo con pocos números cuenta lo mismo que uno con muchos. Prueba con 2 y con 5 hilos." },
          { title: "✓ Sale bien, pero de casualidad", note: "Todos los trozos miden lo mismo. Con otro número de hilos dejará de salir." },
          { title: "✓ Cada hilo devuelve algo más", note: "La suma y cuántos eran, entre paréntesis. Con eso se junta bien: se suman las sumas, se suman las cuentas y se divide al final." },
        ]}
      />
    </AnimationFrame>
  )
}

const WORKS = { big: 100, small: 1 }
// Más hilos que núcleos: el trabajo ya no se reparte más, y los hilos siguen costando.
export function ThreadsCurve() {
  const [cores, setCores] = useState(4)
  const [size, setSize] = useState<keyof typeof WORKS>("big")
  const [threads, setThreads] = useState(4)
  const work = WORKS[size]
  const { work: working, create, swap, total } = threadTime(work, cores, threads)
  const best = bestThreads(work, cores)
  const alone = threadTime(work, cores, 1).total
  const top = size === "big" ? 112 : 52
  const curve = range(MOST_THREADS).map((i) => ({ x: i + 1, y: threadTime(work, cores, i + 1).total }))
  return (
    <AnimationFrame title="Más hilos que núcleos">
      <Choices label="Núcleos" options={[2, 4, 8].map((value) => ({ value, text: `${value} núcleos` }))} value={cores} onChange={setCores} />
      <Choices label="Trabajo" options={[{ id: "big", text: "Array enorme" }, { id: "small", text: "Array pequeño" }]} value={size} onChange={setSize} />
      <Plot x={[-1, 33.5]} y={[-0.09 * top, top]} xName="hilos" yName="tiempo" axes={false} label={`Con ${threads} hilos tarda ${format(total, 1)}`} ratio={0.45} min={210} max={300}>
        {(scale) => (
          <>
            <line x1={0} x2={scale.width} y1={scale.py(0)} y2={scale.py(0)} className="stroke-border" />
            <line x1={scale.px(cores)} x2={scale.px(cores)} y1={22} y2={scale.py(0)} strokeDasharray="4 4" className="stroke-blue-500" />
            <text x={scale.px(cores) + 6} y={34} fontSize={12} className="fill-blue-700 dark:fill-blue-400">un hilo por núcleo</text>
            <path d={pathOf(curve, scale)} fill="none" strokeWidth={2.5} className="stroke-muted-foreground/60" />
            {[1, 10, 20].map((n) => <text key={n} x={scale.px(n)} y={scale.py(0) + 15} textAnchor="middle" fontSize={11} className="fill-muted-foreground">{n}</text>)}
            <circle cx={scale.px(best)} cy={scale.py(threadTime(work, cores, best).total)} r={5} className="fill-emerald-500" />
            <Handle scale={scale} x={threads} y={total} value={threads} range={[1, MOST_THREADS]} step={1} label="Número de hilos" onMove={(value) => setThreads(Math.round(value))} />
          </>
        )}
      </Plot>
      <Slider label={`${threads} ${threads === 1 ? "hilo" : "hilos"}`} value={threads} range={[1, MOST_THREADS]} step={1} onChange={setThreads} />
      <Stats items={[{ label: "Trabajo", value: format(working, 1) }, { label: "Crearlos", value: format(create, 1) }, { label: "Turnarse", value: format(swap, 1) }, { label: "Total", value: format(total, 1), className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={size === "small" ? (threads === 1 ? 0 : 1) : threads === 1 ? 2 : threads < cores ? 3 : threads === cores ? 4 : total < alone ? 5 : 6}
        steps={[
          { title: "✓ Con poco trabajo, mejor uno solo", note: "Sumar unos pocos números es más rápido que crear el hilo que los iba a sumar." },
          { title: "✗ Repartir sale más caro que hacerlo", note: "El trabajo casi no cuenta. Todo lo que ves son hilos creándose y turnándose." },
          { title: "Un hilo: todo en fila", note: "El resto de los núcleos no hace nada. Mueve el punto hacia la derecha." },
          { title: "Cada hilo nuevo tiene un núcleo libre", note: "El tiempo cae rápido, aunque cada vez un poco menos: crear hilos también cuesta." },
          { title: "✓ Un hilo por núcleo", note: "Todos los núcleos trabajan y nadie espera. Aquí está el mínimo." },
          { title: "Ya no quedan núcleos libres", note: "Los hilos de más no trabajan a la vez: se turnan. Y cambiar de uno a otro obliga a guardar y cargar su contexto." },
          { title: "✗ Peor que con uno", note: "Se va más tiempo en turnarse que en trabajar." },
        ]}
      />
    </AnimationFrame>
  )
}

const KINDS: Record<Task["kind"], { className: string; text?: string }> = {
  lanza: { className: "bg-sky-600 text-white" },
  espera: { className: WAIT, text: "parado, esperando" },
  muestra: { className: "bg-sky-600 text-white" },
  pulsacion: { className: "bg-emerald-600 text-white" },
}
const CODES = {
  block: ["var foto = Descargar();", "Mostrar(foto);"],
  await: ["var foto = await Descargar();", "Mostrar(foto);"],
}
const MOST_CLICKS = 8
// Una ventana con un solo hilo: pulsar mientras descarga, con y sin `await`.
export function FrozenWindow() {
  const [mode, setMode] = useState<keyof typeof CODES>("block")
  const [clicks, setClicks] = useState([1.5, 2.6])
  const clock = useClock(WINDOW_TIME.end, 7, 3)
  const now = clock.t
  const blocking = mode === "block"
  const tasks = threadTasks(clicks, blocking)
  const current = tasks.find((task) => task.from <= now && now < task.to)
  const served = tasks.filter((task) => task.kind === "pulsacion" && task.to <= now)
  const pressed = clicks.filter((click) => click <= now).length
  const [from, to] = [WINDOW_TIME.start + WINDOW_TIME.launch, WINDOW_TIME.start + WINDOW_TIME.launch + WINDOW_TIME.download]
  const shown = tasks.find((task) => task.kind === "muestra")!
  const frozen = current?.kind === "espera"
  const worst = Math.max(0, ...tasks.filter((task) => task.kind === "pulsacion").map((task) => task.from - task.arrives))
  return (
    <AnimationFrame title="Pulsa el corazón mientras descarga">
      <Choices label="Código" options={[{ id: "block", text: "Esperar parado" }, { id: "await", text: "Con await" }]} value={mode} onChange={setMode} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_13rem]">
        <Code lines={CODES[mode]} active={current?.kind === "lanza" || frozen ? [0] : current?.kind === "muestra" ? [1] : []} paused={!blocking && now >= from && now < to ? 0 : null} className="self-start" />
        <div className={cn("space-y-2 rounded-lg border-2 p-2 text-center text-xs transition-colors duration-200", frozen ? "border-red-500 bg-red-500/10" : "border-border bg-background")}>
          <div className={cn("grid h-12 place-items-center rounded border", now >= shown.to ? "bg-sky-600 font-medium text-white" : "border-dashed text-muted-foreground")}>{now >= shown.to ? "la foto" : now < WINDOW_TIME.start ? "sin foto" : "descargando…"}</div>
          <Button type="button" size="sm" variant="outline" disabled={clicks.length >= MOST_CLICKS} className="w-full cursor-pointer tabular-nums" onClick={() => setClicks([...clicks, now].sort((a, b) => a - b))}>
            <Heart aria-hidden="true" className="fill-red-500 text-red-500" /> {served.length} me gusta
          </Button>
        </div>
      </div>
      <div className="space-y-1.5">
        <Lane name="Pulsas" now={now} end={WINDOW_TIME.end} pieces={clicks.map((click) => ({ from: click, to: click + 0.07, className: "bg-red-500" }))} />
        <Lane name="El hilo" now={now} end={WINDOW_TIME.end} pieces={tasks.map((task) => ({ from: task.from, to: task.to, ...KINDS[task.kind] }))} />
        <Lane name="Servidor" now={now} end={WINDOW_TIME.end} pieces={[{ from, to, className: "bg-orange-600 text-white", text: "prepara la foto" }]} />
      </div>
      <TimeControl clock={clock} label={(t) => <>Tiempo: <strong>{t} s</strong></>} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">Verde: atiende una pulsación. Rayas: no hace nada.</span>
        <Button type="button" size="sm" variant="ghost" className="cursor-pointer" onClick={() => setClicks([])}>Borrar pulsaciones</Button>
      </div>
      <Stats items={[{ label: "Pulsaciones", value: pressed }, { label: "Atendidas", value: served.length }, { label: "La que más espera", value: `${format(worst, 1)} s`, className: worst > 1 ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400" }]} />
      <StepNotes
        index={now < WINDOW_TIME.start ? 0 : now < from ? 1 : now < to ? (blocking ? 2 : 3) : now < shown.to ? 4 : blocking ? 5 : 6}
        steps={[
          { title: "La ventana tiene un solo hilo", note: "Ese hilo atiende tus pulsaciones y también ejecuta el código. Una cosa cada vez." },
          { title: "Pide la foto al servidor", note: "Enviar la petición es un momento. Lo largo viene ahora, y no depende de este ordenador." },
          { title: "✗ El hilo espera sin hacer nada", note: "No puede atenderte: está parado en esa línea. Pulsa y verás que el contador no se mueve." },
          { title: "✓ El hilo está libre", note: "El método se ha quedado a medias en el await, y el hilo se ha ido a atender la ventana. Pulsa y mira." },
          { title: "La foto ya ha llegado", note: "El método sigue en la línea de debajo, como si nada, en cuanto le toca el hilo." },
          { title: "Tus pulsaciones llegan todas de golpe", note: "Estaban en cola. Es lo que pasa cuando un programa se queda congelado y luego lo hace todo a la vez." },
          { title: "La foto ha tardado lo mismo", note: "await no acelera la descarga. Lo que cambia es lo que hace el hilo mientras tanto." },
        ]}
      />
    </AnimationFrame>
  )
}

const NAMES = ["Foto", "Perfil", "Avisos"]
const BARS = ["bg-sky-600 text-white", "bg-violet-600 text-white", "bg-emerald-700 text-white"]
const LONGEST = 5
const WAYS: Record<Together, { text: string; code: string[] }> = {
  seguidas: { text: "Una y luego otra", code: ["await Bajar(foto);", "await Bajar(perfil);", "await Bajar(avisos);"] },
  todas: { text: "Todas a la vez", code: ["await Task.WhenAll(", "  Bajar(foto), Bajar(perfil),", "  Bajar(avisos));"] },
  primera: { text: "La primera", code: ["await Task.WhenAny(", "  Bajar(foto), Bajar(perfil),", "  Bajar(avisos));"] },
}
// Tres esperas: la suma, la mayor o la menor.
export function ThreeDownloads() {
  const [mode, setMode] = useState<Together>("seguidas")
  const [lengths, setLengths] = useState([3, 5, 2])
  const { bars, total } = downloads(lengths, mode)
  const end = LONGEST * lengths.length
  return (
    <AnimationFrame title="Tres descargas">
      <Choices label="Cómo se piden" options={(Object.keys(WAYS) as Together[]).map((id) => ({ id, text: WAYS[id].text }))} value={mode} onChange={setMode} />
      <Code lines={WAYS[mode].code} />
      <div className="relative space-y-1.5">
        {bars.map((bar, i) => (
          <div key={i} className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-2 text-sm">
            <span>{NAMES[i]}</span>
            <div className="relative h-8 overflow-hidden rounded border bg-background">
              <span style={{ left: `${(bar.from / end) * 100}%`, width: `${((bar.to - bar.from) / end) * 100}%` }} className={cn("absolute inset-y-0 grid place-items-center text-xs font-medium transition-[left,width] duration-500 motion-reduce:transition-none", BARS[i], bar.to > total && "opacity-40")}>{lengths[i]} s</span>
              <span style={{ left: `min(${(total / end) * 100}%, 100% - 2px)` }} className="absolute inset-y-0 w-0.5 bg-orange-500 transition-[left] duration-500 motion-reduce:transition-none" />
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3">
        {lengths.map((length, i) => <Slider key={i} label={`${NAMES[i]}: ${length} s`} value={length} range={[1, LONGEST]} step={1} onChange={(value) => setLengths(lengths.map((old, k) => (k === i ? value : old)))} />)}
      </div>
      <Stats items={[{ label: "El método sigue a los", value: `${total} s`, className: "text-orange-700 dark:text-orange-400" }, { label: "Suma de las tres", value: `${lengths.reduce((sum, length) => sum + length, 0)} s` }]} />
      <StepNotes
        index={(Object.keys(WAYS) as Together[]).indexOf(mode)}
        steps={[
          { title: "Los tiempos se suman", note: "La segunda no se pide hasta que llega la primera. El hilo queda libre, sí, pero las descargas van en fila." },
          { title: "Solo cuenta la más larga", note: "Se piden las tres seguidas y se espera una vez. Alarga la más corta: no cambia nada hasta que deja de serlo." },
          { title: "Basta con la más rápida", note: "Sirve, por ejemplo, para pedir lo mismo a varios servidores. Las otras dos siguen su curso, aunque ya nadie las espere." },
        ]}
      />
    </AnimationFrame>
  )
}
