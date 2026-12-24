// Animaciones de Tecnología y Paradigmas de la Programación (#681): clausuras, currificación, generadores,
// reparto de trabajo entre hilos y asincronía. Solo la lógica; el dibujo está en `components/animations/tpp-*.tsx`.

const range = (count: number) => Array.from({ length: count }, (_, i) => i)

// Los contadores de los apuntes. `calls` dice a qué contador se llama cada vez. Con la variable dentro de
// `CrearContador` cada función tiene la suya; fuera, todas usan la misma.
export function countCalls(calls: number[], functions: number, shared: boolean) {
  const boxes = Array.from({ length: shared ? 1 : functions }, () => 0)
  const outputs = calls.map((id) => ++boxes[shared ? 0 : id])
  return { boxes, outputs }
}

// Un bucle que guarda una función por vuelta. Si capturan `i`, comparten la caja y la leen cuando el bucle ya ha
// acabado; si capturan una copia, cada una tiene la suya.
export const LOOP_ARRAY = [10, 20, 30]
export type LoopFrame = { i: number; boxes: number[]; made: number; results: (number | "fuera")[]; phase: "guarda" | "acaba" | "llama" }
export function loopFrames(copy: boolean): LoopFrame[] {
  const count = LOOP_ARRAY.length
  const boxesAt = (made: number, i: number) => (copy ? range(made) : [i])
  const frames: LoopFrame[] = range(count).map((i) => ({ i, boxes: boxesAt(i + 1, i), made: i + 1, results: [], phase: "guarda" }))
  const boxes = boxesAt(count, count)
  frames.push({ i: count, boxes, made: count, results: [], phase: "acaba" })
  const results = range(count).map((id) => LOOP_ARRAY[boxes[copy ? id : 0]] ?? ("fuera" as const))
  for (const id of range(count)) frames.push({ i: count, boxes, made: count, results: results.slice(0, id + 1), phase: "llama" })
  return frames
}

// Naturales → pares → el doble → los tres primeros. Una casilla por operación, en el orden en que se hacen.
export const PIPE = { shown: 10, wanted: 3 }
export type Stage = "fuente" | "where" | "select" | "take"
export type PipeEvent = { stage: Stage; n: number; ok: boolean }
const isEven = (n: number) => n % 2 === 0
export function pipeline(lazy: boolean, endless: boolean): PipeEvent[] {
  const numbers = range(PIPE.shown).map((i) => i + 1)
  if (lazy) {
    const events: PipeEvent[] = []
    let taken = 0
    for (const n of numbers) {
      if (taken === PIPE.wanted) break
      events.push({ stage: "fuente", n, ok: true }, { stage: "where", n, ok: isEven(n) })
      if (!isEven(n)) continue
      events.push({ stage: "select", n, ok: true }, { stage: "take", n, ok: true })
      taken++
    }
    return events
  }
  const source = numbers.map((n): PipeEvent => ({ stage: "fuente", n, ok: true }))
  if (endless) return source
  const even = numbers.filter(isEven)
  return [
    ...source,
    ...numbers.map((n): PipeEvent => ({ stage: "where", n, ok: isEven(n) })),
    ...even.map((n): PipeEvent => ({ stage: "select", n, ok: true })),
    ...even.slice(0, PIPE.wanted).map((n): PipeEvent => ({ stage: "take", n, ok: true })),
  ]
}

// `GenerarNaturales(max)` y el `foreach` que lo recorre, línea a línea: quién tiene el control y dónde se quedó el otro.
export const GENERATOR = ["IEnumerable<int> GenerarNaturales(int max) {", "  int count = 1;", "  while (true) {", "    yield return count;", "    count++;", "    if (count > max) yield break;", "  }", "}"]
export const CONSUMER = ["foreach (var n in GenerarNaturales(3)) {", "  Console.WriteLine(n);", "}"]
export type YieldMoment = "pide" | "empieza" | "entrega" | "imprime" | "suma" | "comprueba" | "termina" | "fin"
export type YieldFrame = { moment: YieldMoment; side: "generador" | "bucle"; line: number; paused: number | null; count: number | null; printed: number[] }
export function yieldFrames(max: number): YieldFrame[] {
  const frames: YieldFrame[] = []
  let [paused, count, printed]: [number | null, number | null, number[]] = [null, null, []]
  const push = (moment: YieldMoment, side: YieldFrame["side"], line: number) => frames.push({ moment, side, line, paused, count, printed })
  push("pide", "bucle", 0)
  count = 1
  push("empieza", "generador", 1)
  for (;;) {
    push("entrega", "generador", 3)
    paused = 3
    printed = [...printed, count]
    push("imprime", "bucle", 1)
    push("pide", "bucle", 0)
    paused = null
    count++
    push("suma", "generador", 4)
    if (count > max) break
    push("comprueba", "generador", 5)
  }
  push("termina", "generador", 5)
  push("fin", "bucle", 2)
  return frames
}

// `GenerarNaturales().Skip(inicio - 1).Take(cantidad)`: los que se saltan también hay que generarlos.
export type NumberFate = "saltado" | "cogido" | "sin generar"
export const fateOf = (n: number, start: number, count: number): NumberFate => (n < start ? "saltado" : n < start + count ? "cogido" : "sin generar")
export const generatedBy = (start: number, count: number) => start + count - 1

// Master-worker de los apuntes: el array de 1 a 10 en trozos de ⌈10 / hilos⌉. El tiempo es inventado: cada hilo va a
// su ritmo, como cuando el sistema reparte la CPU.
export const NUMBERS = range(10).map((i) => i + 1)
export const TIMES = { launch: 0.5, gather: 0.4, paces: [1, 1.6, 0.8, 1.3, 1.1], end: 12 }
export function split(length: number, workers: number): [number, number][] {
  const size = Math.ceil(length / workers)
  return range(workers).map((i) => [Math.min(i * size, length), Math.min((i + 1) * size, length)])
}
const add = (values: number[]) => values.reduce((total, value) => total + value, 0)
export function masterRun(workers: number, join: boolean) {
  const launched = workers * TIMES.launch
  const threads = split(NUMBERS.length, workers).map(([from, to], i) => {
    const start = (i + 1) * TIMES.launch
    return { from, to, start, end: start + (to - from) * TIMES.paces[i], sum: add(NUMBERS.slice(from, to)) }
  })
  const joined = join ? Math.max(launched, ...threads.map((thread) => thread.end)) : launched
  // El resultado de un hilo vale 0 hasta que termina: es lo que lee el maestro si no ha esperado.
  const reads = threads.map((thread, i) => {
    const at = joined + (i + 1) * TIMES.gather
    return { at, value: thread.end <= at ? thread.sum : 0 }
  })
  return { threads, launched, joined, reads, done: joined + workers * TIMES.gather, total: add(reads.map((read) => read.value)) }
}

// Partir y juntar con distintas operaciones: solo sale bien si juntar los trozos da lo mismo que ir de uno en uno.
export type Operation = "suma" | "maximo" | "medias" | "sumaYCuenta" | "resta"
const mean = (values: number[]) => add(values) / values.length
const subtract = (values: number[]) => values.slice(1).reduce((total, value) => total - value, values[0])
export function mergeParts(operation: Operation, workers: number) {
  const parts = split(NUMBERS.length, workers).map(([from, to]) => NUMBERS.slice(from, to)).filter((part) => part.length > 0)
  const by = { suma: add, maximo: (values: number[]) => Math.max(...values), medias: mean, sumaYCuenta: add, resta: subtract }[operation]
  const partial = parts.map(by)
  const result = operation === "sumaYCuenta" ? add(partial) / NUMBERS.length : by(partial)
  const expected = operation === "sumaYCuenta" ? mean(NUMBERS) : by(NUMBERS)
  return { parts, partial, result, expected, ok: Math.abs(result - expected) < 1e-9 }
}

// Tiempo con `threads` hilos en `cores` núcleos. Modelo de juguete con números inventados: el trabajo se reparte
// como mucho entre los núcleos, crear cada hilo cuesta y los que sobran obligan a turnarse.
export const COSTS = { create: 0.6, swap: 0.9 }
export const MOST_THREADS = 32
export function threadTime(work: number, cores: number, threads: number) {
  const parts = { work: work / Math.min(threads, cores), create: COSTS.create * threads, swap: COSTS.swap * Math.max(0, threads - cores) }
  return { ...parts, total: parts.work + parts.create + parts.swap }
}
export const bestThreads = (work: number, cores: number) => range(MOST_THREADS).reduce((best, i) => (threadTime(work, cores, i + 1).total < threadTime(work, cores, best).total ? i + 1 : best), 1)

// Un solo hilo que atiende la ventana y, además, lanza una descarga. Hace las cosas en el orden en que llegan.
export const WINDOW_TIME = { start: 0.8, launch: 0.2, download: 3, show: 0.4, click: 0.3, end: 6 }
export type Task = { kind: "lanza" | "espera" | "muestra" | "pulsacion"; arrives: number; from: number; to: number }
export function threadTasks(clicks: number[], blocking: boolean): Task[] {
  const { start, launch, download, show, click } = WINDOW_TIME
  type Job = { arrives: number; pieces: [Task["kind"], number][] }
  const jobs: Job[] = [
    { arrives: start, pieces: blocking ? [["lanza", launch], ["espera", download], ["muestra", show]] : [["lanza", launch]] },
    ...clicks.map((arrives): Job => ({ arrives, pieces: [["pulsacion", click]] })),
  ]
  const tasks: Task[] = []
  let free = 0
  const serve = ({ arrives, pieces }: Job) => {
    free = Math.max(free, arrives)
    for (const [kind, length] of pieces) {
      tasks.push({ kind, arrives, from: free, to: free + length })
      // La continuación de `await` entra en la cola cuando acaba la descarga.
      if (kind === "lanza" && !blocking) jobs.push({ arrives: free + length + download, pieces: [["muestra", show]] })
      free += length
    }
  }
  while (jobs.length > 0) {
    jobs.sort((a, b) => a.arrives - b.arrives)
    serve(jobs.shift()!)
  }
  return tasks
}

// Tres descargas: seguidas, a la vez (`Task.WhenAll`) o quedarse con la primera (`Task.WhenAny`).
export type Together = "seguidas" | "todas" | "primera"
export function downloads(lengths: number[], mode: Together) {
  let from = 0
  const bars = lengths.map((length) => {
    const bar = { from, to: from + length }
    if (mode === "seguidas") from += length
    return bar
  })
  const total = mode === "primera" ? Math.min(...lengths) : Math.max(...bars.map((bar) => bar.to))
  return { bars, total }
}

// Recursión sin nombres: `fact` recibe en el hueco `f` la función con la que seguir.
type IntFunction = (n: number) => number
export const factStep = (f: IntFunction): IntFunction => (n) => (n === 0 || n === 1 ? 1 : n * f(n - 1))
// Con `copies` copias de `fact` metidas una dentro de otra y nada en el último hueco. `null` si se llega a ese hueco.
export function withCopies(copies: number, n: number): number | null {
  if (copies === 0) return null
  if (n === 0 || n === 1) return 1
  const rest = withCopies(copies - 1, n - 1)
  return rest === null ? null : n * rest
}

// `(λx. … x x) (λx. … x x)`: cada vuelta copia el argumento en los dos huecos y deja la misma pareja. Con `f`
// delante, cada vuelta deja además una `f` fuera.
export type CopyFrame = { turns: number; copying: boolean }
export const copyFrames = (turns: number): CopyFrame[] => [...range(turns).flatMap((i) => [{ turns: i, copying: false }, { turns: i, copying: true }]), { turns, copying: false }]

// `fix fact n`: baja pidiendo copias hasta el caso base y vuelve multiplicando.
export type UnfoldFrame = { rows: { n: number; value: number | null }[]; going: "baja" | "sube" }
export function unfoldFrames(n: number): UnfoldFrame[] {
  const ns = n === 0 ? [0] : range(n).map((i) => n - i)
  const down = ns.map((_, i): UnfoldFrame => ({ rows: ns.slice(0, i + 1).map((value) => ({ n: value, value: null })), going: "baja" }))
  const values = ns.map((value) => withCopies(value + 1, value)!)
  const up = ns.map((_, i): UnfoldFrame => ({ rows: ns.map((value, k) => ({ n: value, value: k >= ns.length - 1 - i ? values[k] : null })), going: "sube" }))
  return [...down, ...up]
}
