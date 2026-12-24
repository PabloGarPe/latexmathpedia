"use client"

import { useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { Button } from "@/components/ui/button"
import { CONSUMER, countCalls, fateOf, generatedBy, GENERATOR, loopFrames, PIPE, pipeline, yieldFrames, type Stage, type YieldMoment } from "@/lib/animations/paradigms"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Slider } from "./plot"
import { Stats } from "./tec-diode"
import { Backpacks, Code, Columns, CSharp, Label } from "./tpp-parts"

const range = (count: number) => Array.from({ length: count }, (_, i) => i)
const MOST = 3
const SHOWN_CALLS = 6
// Los contadores de los apuntes: cada función se lleva su variable, y con la variable fuera se la reparten.
export function ClosureBackpack() {
  const [place, setPlace] = useState<"own" | "shared">("own")
  const [made, setMade] = useState(2)
  const [calls, setCalls] = useState([0, 0, 1])
  const [last, setLast] = useState<"make" | "call">("call")
  const shared = place === "shared"
  const { boxes, outputs } = countCalls(calls, made, shared)
  const id = calls.at(-1)
  const start = Math.max(0, calls.length - SHOWN_CALLS)
  const inner = ["Func<int> CrearContador() {", shared ? null : "  int contador = 0;", "  return () => {", "    contador++;", "    return contador;", "  };", "}"]
  return (
    <AnimationFrame title="Cada contador, con su cuenta">
      <Choices label="Dónde está la variable" options={[{ id: "own", text: "Variable dentro" }, { id: "shared", text: "Variable fuera" }]} value={place} onChange={setPlace} />
      <Columns>
        <Code lines={[shared ? "int contador = 0;" : null, ...inner]} active={last === "make" ? (shared ? [3] : [2, 3]) : calls.length > 0 ? [4, 5] : []} />
        <div className="min-w-0 space-y-3">
          <Backpacks names={range(MOST).map((i) => (i < made ? `contador${i + 1}` : null))} body="() => {…}" boxes={shared ? [`contador = ${boxes[0]}`] : range(MOST).map((i) => (i < made ? `contador = ${boxes[i]}` : null))} shared={shared} lit={last === "call" ? id : made - 1} />
          <div className="grid grid-cols-3 gap-2">
            {range(MOST).map((i) => (
              <Button key={i} type="button" size="sm" variant="outline" disabled={i >= made} className="cursor-pointer px-0 font-mono text-[11px] sm:text-xs" onClick={() => { setCalls([...calls, i]); setLast("call") }}>contador{i + 1}()</Button>
            ))}
          </div>
        </div>
      </Columns>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={made === MOST} onClick={() => { setMade(made + 1); setLast("make") }}>Crear otro contador</Button>
        <Button type="button" size="sm" variant="ghost" className="cursor-pointer" onClick={() => { setMade(1); setCalls([]); setLast("make") }}>Empezar otra vez</Button>
      </div>
      <div className="space-y-1">
        <Label>Lo que ha ido devolviendo</Label>
        <div className="grid h-12 grid-cols-6 gap-1 text-center text-xs tabular-nums">
          {calls.slice(start).map((call, i) => (
            <div key={start + i} className={cn("grid content-center rounded border", start + i === calls.length - 1 ? "border-orange-500 bg-orange-500/15" : "bg-background")}>
              <span className="text-[10px] text-muted-foreground sm:text-xs">cont. {call + 1}</span>
              <strong>{outputs[start + i]}</strong>
            </div>
          ))}
        </div>
      </div>
      <StepNotes
        index={last === "make" ? 0 : shared ? 2 : 1}
        steps={[
          { title: "CrearContador ya ha terminado", note: "Ha devuelto una función. Su variable debería haber desaparecido con ella, pero la función la necesita, y se la lleva." },
          { title: "Cada una suma en su caja", note: "Llama a uno varias veces y luego a otro. Han salido del mismo código, pero no comparten la cuenta." },
          { title: "Ahora hay una sola caja", note: "Las funciones no guardan una copia del número: apuntan a la variable. Si la variable es la misma, lo que hace una lo ven las demás." },
        ]}
      />
    </AnimationFrame>
  )
}

// Tres funciones creadas en un bucle. Capturan la variable, no el valor que tenía.
export function LoopTrap() {
  const [mode, setMode] = useState<"i" | "copy">("i")
  const [index, setIndex] = useState(2)
  const copy = mode === "copy"
  const frames = loopFrames(copy)
  const { i, boxes, made, results, phase } = frames[index]
  const name = copy ? "index" : "i"
  return (
    <AnimationFrame title="Tres funciones hechas en un bucle">
      <Choices label="Lo que captura" options={[{ id: "i", text: "Usar i" }, { id: "copy", text: "Usar una copia" }]} value={mode} onChange={setMode} />
      <Columns>
        <Code
          lines={["int[] array = { 10, 20, 30 };", "for (int i = 0; i < 3; i++) {", copy ? "  int index = i;" : null, `  lista.Add(() => array[${name}]);`, "}", "foreach (var f in lista) f();"]}
          active={phase === "guarda" ? (copy ? [2, 3] : [3]) : phase === "acaba" ? [1] : [5]}
        />
        <div className="min-w-0 space-y-2">
          <Backpacks
            names={range(3).map((id) => (id < made ? `f${"₁₂₃"[id]}` : null))}
            body={`array[${name}]`}
            boxes={copy ? range(3).map((id) => (id < made ? `index = ${boxes[id]}` : null)) : [`i = ${boxes[0]}`]}
            shared={!copy}
            lit={phase === "guarda" ? made - 1 : phase === "llama" ? results.length - 1 : null}
            results={range(3).map((id) => (results[id] === "fuera" ? <span key={id} className="text-red-700 dark:text-red-400">✗ se sale</span> : results[id] !== undefined ? <span key={id} className="text-emerald-700 dark:text-emerald-400">{results[id]}</span> : null))}
          />
          <div className="text-xs text-muted-foreground tabular-nums">El bucle va por i = {i}</div>
        </div>
      </Columns>
      <Stepper count={frames.length} index={index} onChange={setIndex} intervalMs={1500} firstNumber={1} />
      <StepNotes
        index={phase === "guarda" ? (copy ? 1 : 0) : phase === "acaba" ? 2 : copy ? 4 : 3}
        steps={[
          { title: "Se guarda la función, no se ejecuta", note: "Dentro pone «mira lo que valga i». Todavía no ha mirado nada, y todas señalan a la misma i." },
          { title: "Cada vuelta estrena una variable", note: "index nace de nuevo en cada vuelta, así que cada función se lleva una caja distinta. Y esa ya no la toca nadie." },
          { title: "El bucle acaba porque i vale 3", note: "Fíjate en lo que ha quedado en las cajas. Ahora es cuando se van a usar las funciones." },
          { title: "✗ Las tres miran la misma i", note: "Y vale 3, que está fuera del array. En los apuntes pasa lo mismo con hilos: IndexOutOfRangeException." },
          { title: "✓ 10, 20 y 30", note: "Cada función tenía apuntado su número. Una línea más, y el error desaparece." },
        ]}
      />
    </AnimationFrame>
  )
}

const LIST = [1, 2, 3, 4]
const GIVEN = [{ value: 0, text: "Ninguno" }, { value: 1, text: "Solo x" }, { value: 2, text: "x e y" }]
// Currificación: dar los argumentos de uno en uno y quedarse con la función a medio rellenar.
export function CurryStages() {
  const [given, setGiven] = useState(1)
  const [x, setX] = useState(5)
  const [y, setY] = useState(3)
  const rows = [
    { name: "Sumar", body: "x => y => x + y", box: null },
    { name: `Sumar(${x})`, body: "y => x + y", box: `x = ${x}` },
    { name: `Sumar(${x})(${y})`, body: `${x} + ${y} = ${x + y}`, box: null },
  ]
  return (
    <AnimationFrame title="Dar los argumentos de uno en uno">
      <Choices label="Argumentos que has dado" options={GIVEN} value={given} onChange={setGiven} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label={`x = ${x}`} value={x} range={[0, 10]} step={1} onChange={(value) => { setX(value); setGiven(Math.max(given, 1)) }} />
        <Slider label={`y = ${y}`} value={y} range={[0, 10]} step={1} onChange={(value) => { setY(value); setGiven(2) }} />
      </div>
      <div className="grid gap-2">
        {rows.map(({ name, body, box }, i) => (
          <div key={i} className={cn("grid h-11 grid-cols-[6.25rem_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border-2 px-2 font-mono text-xs transition-colors duration-300 motion-reduce:transition-none sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:text-sm", i > given ? "border-dashed text-muted-foreground opacity-50" : i === given ? "border-orange-500 bg-orange-500/15" : "border-border bg-background")}>
            <span className="font-semibold">{i > given ? "…" : name}</span>
            <span>{i > given ? "" : body}</span>
            {box && i <= given && <span className="rounded border-2 border-blue-500 bg-blue-500/15 px-2 text-center text-xs font-semibold sm:text-sm">{box}</span>}
          </div>
        ))}
      </div>
      <div className={cn("space-y-1.5 transition-opacity duration-300 motion-reduce:transition-none", given === 0 && "opacity-30")}>
        <Label>La función a medias sirve para una lista entera</Label>
        <div className="font-mono text-xs"><CSharp>{`lista.Select(Sumar(${x}))`}</CSharp></div>
        <div className="grid grid-cols-4 gap-2 text-center text-sm tabular-nums">
          {LIST.map((n) => <div key={n} className="rounded border bg-background py-1">{n} → <strong className="text-orange-700 dark:text-orange-400">{given === 0 ? "…" : n + x}</strong></div>)}
        </div>
      </div>
      <StepNotes
        index={given}
        steps={[
          { title: "Una función que pide una sola cosa", note: "Sumar no pide dos números. Pide uno, y lo que devuelve es otra función." },
          { title: `Tienes una función nueva: «sumar ${x}»`, note: "Falta la y, pero la x ya está en la mochila. Puedes guardarla, darle un nombre o pasársela a otra función." },
          { title: "Con el último argumento sale el número", note: "Mueve la y: la función a medias es la misma y la usas cuantas veces quieras." },
        ]}
      />
    </AnimationFrame>
  )
}

const STAGES: { id: Stage; code: string }[] = [
  { id: "fuente", code: "GenerarNaturales()" },
  { id: "where", code: ".Where(n => n % 2 == 0)" },
  { id: "select", code: ".Select(n => n * 2)" },
  { id: "take", code: ".Take(3)" },
]
type Source = "ten" | "endless"
// Los mismos cuatro pasos: por filas (todo de golpe) o por columnas (un número cada vez).
export function LazyPipeline() {
  const [mode, setMode] = useState<"eager" | "lazy">("eager")
  const [source, setSource] = useState<Source>("ten")
  const [step, setStep] = useState(12)
  const lazy = mode === "lazy"
  const endless = source === "endless"
  const events = pipeline(lazy, endless)
  const index = Math.min(step, events.length)
  const done = events.slice(0, index)
  const now = done.at(-1)
  const ready = done.filter((event) => event.stage === "take").length
  const finished = index === events.length
  const change = (apply: () => void) => { apply(); setStep(0) }
  return (
    <AnimationFrame title="Tres pares, y al doble">
      <Choices label="Evaluación" options={[{ id: "eager", text: "Ansiosa" }, { id: "lazy", text: "Perezosa" }]} value={mode} onChange={(value) => change(() => setMode(value))} />
      <Choices label="Lista" options={[{ id: "ten", text: "Lista de 10" }, { id: "endless", text: "Lista sin fin" }]} value={source} onChange={(value) => change(() => setSource(value))} />
      <div className="space-y-2">
        {STAGES.map(({ id, code }) => (
          <div key={id} className="space-y-1">
            <div className="font-mono text-[11px] sm:text-xs"><CSharp>{code}</CSharp></div>
            <div className="grid grid-cols-10 gap-1 text-center text-xs tabular-nums sm:text-sm">
              {range(PIPE.shown).map((i) => {
                const event = done.find((item) => item.stage === id && item.n === i + 1)
                return (
                  <span key={i} className={cn("grid h-8 place-items-center rounded border transition-colors duration-200 motion-reduce:transition-none", !event ? "border-dashed opacity-40" : event === now ? "border-orange-500 bg-orange-500/30 font-bold" : !event.ok ? "border-red-300 bg-red-500/10 text-muted-foreground dark:border-red-900" : id === "take" ? "border-emerald-500 bg-emerald-500/20 font-bold" : "border-blue-500/60 bg-blue-500/15")}>
                    {event ? (!event.ok ? "✗" : id === "select" || id === "take" ? (i + 1) * 2 : i + 1) : ""}
                  </span>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <Stepper count={events.length + 1} index={index} onChange={setStep} intervalMs={450} />
      <Stats items={[{ label: "Operaciones", value: index }, { label: "Números creados", value: `${done.filter((event) => event.stage === "fuente").length}${endless && !lazy && finished ? "…" : ""}` }, { label: "Resultados", value: `${ready} de ${PIPE.wanted}` }]} />
      <StepNotes
        index={lazy ? (finished ? (endless ? 4 : 3) : 2) : endless ? (finished ? 5 : 1) : finished ? 6 : 0}
        steps={[
          { title: "Ansiosa: avanza por filas", note: "Cada etapa termina con toda la lista antes de pasarle nada a la siguiente. El primer resultado no llega hasta el final." },
          { title: "Ansiosa y sin fin: la primera fila", note: "Antes de filtrar quiere tener todos los números. Todos." },
          { title: "Perezosa: avanza por columnas", note: "Take pide uno a Select, que se lo pide a Where, que se lo pide al generador. Solo entonces nace un número." },
          { title: "✓ 18 operaciones en lugar de 28", note: "Con tres resultados, Take deja de pedir. El 7 no se ha llegado a crear. Con 1000 números seguirían siendo 18, y la ansiosa haría 2503." },
          { title: "✓ La lista sin fin no molesta", note: "Las mismas 18 operaciones. Da igual lo larga que sea la lista si nadie pide el resto." },
          { title: "✗ No acaba nunca", note: "Seguirá creando números hasta llenar la memoria. El filtro no llega ni a empezar." },
          { title: "28 operaciones para tres números", note: "El 16, el 20 y media lista se han calculado para nada: Take los tira." },
        ]}
      />
    </AnimationFrame>
  )
}

const FRAMES = yieldFrames(3)
const MOMENTS: Record<YieldMoment, { title: string; note: string }> = {
  pide: { title: "El bucle pide el siguiente", note: "Le pasa el control al generador y se queda esperando." },
  empieza: { title: "El generador arranca", note: "Solo ahora se ejecuta su primera línea. Crearlo no había hecho nada." },
  entrega: { title: "yield: entrega y se queda quieto", note: "Devuelve el valor, pero no termina. Se queda clavado en esa línea, con su count." },
  imprime: { title: "El bucle usa el valor", note: "Mientras tanto, el generador está en pausa. Mira la línea con el borde discontinuo." },
  suma: { title: "Sigue justo donde estaba", note: "No empieza desde arriba: continúa en la línea de debajo del yield, y count conserva su valor." },
  comprueba: { title: "¿Hay que parar?", note: "Todavía no se ha pasado del máximo, así que da otra vuelta." },
  termina: { title: "yield break: se acabó", note: "count se ha pasado del máximo. El generador avisa de que ya no hay más." },
  fin: { title: "El foreach termina", note: "Han salido 1, 2 y 3, y nunca ha habido una lista con los tres." },
}
const ORDER = Object.keys(MOMENTS) as YieldMoment[]
// El generador de los apuntes, línea a línea.
export function YieldPause() {
  const [index, setIndex] = useState(3)
  const { moment, side, line, paused, count, printed } = FRAMES[index]
  const running = side === "generador"
  return (
    <AnimationFrame title="Una función que se para a medias">
      <Columns>
        <div className="min-w-0 space-y-1">
          <Label>Generador · {running ? "trabajando" : moment === "fin" ? "terminado" : count === null ? "sin empezar" : "en pausa"}</Label>
          <Code lines={GENERATOR} active={running ? [line] : []} paused={running ? null : paused} dim={!running} />
        </div>
        <div className="min-w-0 space-y-1">
          <Label>Quien lo recorre · {running ? "esperando" : "trabajando"}</Label>
          <Code lines={CONSUMER} active={running ? [] : [line]} dim={running} />
          <div className="grid grid-cols-2 gap-2 pt-1 text-center">
            <div className="rounded-lg border-2 border-blue-500 bg-blue-500/15 py-1.5 font-mono text-sm font-semibold tabular-nums">count = {count ?? "–"}</div>
            <div className="rounded-lg border bg-background py-1.5 text-sm tabular-nums">Salida: <strong>{printed.length > 0 ? printed.join(", ") : "–"}</strong></div>
          </div>
        </div>
      </Columns>
      <Stepper count={FRAMES.length} index={index} onChange={setIndex} intervalMs={1400} firstNumber={1} />
      <StepNotes index={ORDER.indexOf(moment)} steps={ORDER.map((id) => MOMENTS[id])} />
    </AnimationFrame>
  )
}

const FATE = { saltado: "border-orange-500/60 bg-orange-500/15 text-muted-foreground line-through", cogido: "border-emerald-500 bg-emerald-500/20 font-bold", "sin generar": "border-dashed opacity-40" }
// `Skip` y `Take` sobre los naturales: una ventana que se mueve por una lista sin fin.
export function SkipTake() {
  const [start, setStart] = useState(10)
  const [count, setCount] = useState(5)
  const generated = generatedBy(start, count)
  return (
    <AnimationFrame title="Una ventana sobre una lista sin fin">
      <div className="font-mono text-xs sm:text-sm"><CSharp>{`GenerarNaturales().Skip(${start - 1}).Take(${count})`}</CSharp></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label={`Empezar en el ${start}`} value={start} range={[1, 20]} step={1} onChange={setStart} />
        <Slider label={`Coger ${count}`} value={count} range={[1, 8]} step={1} onChange={setCount} />
      </div>
      <div className="grid grid-cols-10 gap-1 text-center text-xs tabular-nums sm:text-sm">
        {range(30).map((i) => <span key={i} className={cn("grid h-8 place-items-center rounded border transition-colors duration-200 motion-reduce:transition-none", FATE[fateOf(i + 1, start, count)])}>{i + 1}</span>)}
      </div>
      <Stats items={[{ label: "Generados", value: generated, className: "text-orange-700 dark:text-orange-400" }, { label: "Entregados", value: count, className: "text-emerald-700 dark:text-emerald-400" }, { label: "En memoria a la vez", value: 1 }]} />
      <StepNotes
        index={start === 1 ? 0 : 1}
        steps={[
          { title: "No se crea ni uno de más", note: "Take para en cuanto tiene los suyos. Detrás hay infinitos números que nadie ha pedido, y que por tanto no existen." },
          { title: "Los que se saltan también se generan", note: "El generador no sabe ir al décimo directamente: tiene que pasar por los nueve de antes. Se crean, se tiran, y nunca hay más de uno guardado." },
        ]}
      />
    </AnimationFrame>
  )
}
