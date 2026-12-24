"use client"

import { useState, type CSSProperties, type ReactNode } from "react"
import { Stepper } from "@/components/tools/stepper"
import { decidingColumn, inherit, knockout, LINK, points, PROPERTIES, RULES, specificityOf, type Criterion, type Property } from "@/lib/animations/web"
import type { Specificity } from "@/lib/tools/web/specificity"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, Slider } from "./plot"
import { Stats } from "./tec-diode"
import { Label } from "./tpp-parts"

const ROUNDS: Criterion[] = ["origen", "especificidad", "orden"]
const text = (spec: Specificity) => `(${spec.join(", ")})`
const ALL = Object.fromEntries(RULES.map((rule) => [rule.id, !["id", "important"].includes(rule.id)]))
// Las reglas que cogen al enlace se van descartando: primero por origen, luego por especificidad y al final por orden.
export function CascadeKnockout() {
  const [on, setOn] = useState<Record<string, boolean>>(ALL)
  const [round, setRound] = useState(0)
  const rules = RULES.filter((rule) => on[rule.id])
  const { out, winner } = knockout(rules)
  const gone = (id: string) => out[id] !== undefined && ROUNDS.indexOf(out[id]) < round
  const alive = rules.filter((rule) => !gone(rule.id))
  const solved = alive.length === 1
  const fell = round === 0 ? 0 : rules.filter((rule) => out[rule.id] === ROUNDS[round - 1]).length
  return (
    <AnimationFrame title="Un enlace y muchas reglas">
      <div className="overflow-hidden rounded-lg border bg-muted/40 px-2 py-1.5 font-mono text-[10px] whitespace-nowrap sm:text-xs">{LINK}</div>
      <div className="grid gap-1.5">
        {RULES.map((rule) => {
          const used = on[rule.id]
          const lost = used && gone(rule.id)
          const wins = used && solved && rule === winner
          return (
            <button
              key={rule.id}
              type="button"
              aria-pressed={used}
              disabled={used && rules.length === 1}
              onClick={() => setOn({ ...on, [rule.id]: !used })}
              className={cn("flex h-9 cursor-pointer items-center gap-2 rounded-lg border-2 px-2 text-left transition-[opacity,background-color,border-color] duration-300 disabled:cursor-default motion-reduce:transition-none", !used ? "border-dashed opacity-40" : wins ? "border-emerald-500 bg-emerald-500/15" : lost ? "border-border opacity-60" : "border-foreground/40 bg-background")}
            >
              <span style={{ backgroundColor: rule.css }} className="size-3 shrink-0 rounded-full" />
              <span className={cn("truncate font-mono text-[10px] sm:text-sm", lost && "line-through")}>{rule.selector} {"{"} color: {rule.color}{rule.important ? " !important" : ""} {"}"}</span>
              <span className={cn("ml-auto shrink-0 text-[11px] sm:text-xs", lost ? "text-red-700 dark:text-red-400" : "text-muted-foreground")}>{!used ? "quitada" : lost ? `cae por ${out[rule.id]}` : wins ? "gana" : round < 1 ? rule.origin : text(specificityOf(rule.selector))}</span>
            </button>
          )
        })}
      </div>
      <div className="grid h-14 place-items-center rounded-lg border bg-white text-lg font-semibold">
        <span style={{ color: solved ? winner.css : "#a1a1aa" }} className="underline">{solved ? "Inicio" : "¿Inicio?"}</span>
      </div>
      <Stepper count={4} index={round} onChange={setRound} intervalMs={2000} />
      <StepNotes
        index={round === 0 ? 0 : round === 1 ? (winner.important ? 2 : 1) : round === 2 ? (fell ? 3 : 4) : fell ? 5 : 6}
        steps={[
          { title: "Todas hablan del mismo enlace", note: "Y todas quieren un color distinto. Puedes tocar cualquiera para quitarla o ponerla." },
          { title: "1. De quién es la regla", note: "Las de la página van antes que las del navegador, aunque las del navegador sean más específicas." },
          { title: "1. De quién es, y si lleva !important", note: "Una regla con !important se salta la cola. Las normales se caen todas aquí, sin mirar nada más." },
          { title: "2. Cuál apunta mejor", note: "Un id cuenta más que cualquier clase, y una clase más que cualquier etiqueta. Quedan las del número más alto." },
          { title: "2. Cuál apunta mejor", note: "Aquí no hay nada que descartar: las que quedan apuntan igual de bien." },
          { title: "3. La última escrita", note: "Solo si hay empate en todo lo anterior. Por eso cambiar una regla de sitio a veces no hace nada." },
          { title: "Ya estaba decidido", note: "Quedaba una sola, así que el orden en el fichero ni se mira." },
        ]}
      />
    </AnimationFrame>
  )
}

const RIVALS = ["#inicio", ".menu", "nav a"]
const COLUMNS = ["ids", "clases", "etiquetas"]
const MANY = 12
// Tres contadores que se comparan de izquierda a derecha, no una suma.
export function SpecificityDuel() {
  const [rival, setRival] = useState(RIVALS[0])
  const [classes, setClasses] = useState(11)
  const [tags, setTags] = useState(2)
  const a = specificityOf(rival)
  const b: Specificity = [0, classes, tags]
  const at = decidingColumn(a, b)
  const first = at !== null && a[at] > b[at]
  const misled = at !== null && points(a) > points(b) !== first
  const row = (name: string, spec: Specificity, wins: boolean) => (
    <div className="grid grid-cols-[6rem_repeat(3,minmax(0,1fr))] items-center gap-1.5 sm:grid-cols-[9rem_repeat(3,minmax(0,1fr))]">
      <span className={cn("truncate text-xs sm:text-sm", wins && "font-semibold")}>{wins ? "✓ " : ""}{name}</span>
      {spec.map((value, i) => (
        <span key={i} className={cn("grid h-11 place-items-center rounded-lg border-2 text-lg font-semibold tabular-nums transition-[opacity,background-color,border-color] duration-300 motion-reduce:transition-none", i === at ? (wins ? "border-emerald-500 bg-emerald-500/20" : "border-red-500 bg-red-500/10") : at !== null && i > at ? "border-dashed opacity-35" : "border-border")}>{value}</span>
      ))}
    </div>
  )
  return (
    <AnimationFrame title="Columna a columna">
      <Choices label="Primer selector" options={RIVALS.map((id) => ({ id, text: id }))} value={rival} onChange={setRival} />
      <Slider label={`Rival con ${classes} ${classes === 1 ? "clase" : "clases"}`} value={classes} range={[0, MANY]} step={1} onChange={setClasses} />
      <Slider label={`y ${tags} ${tags === 1 ? "etiqueta" : "etiquetas"}`} value={tags} range={[0, MANY]} step={1} onChange={setTags} />
      <div className="space-y-1.5">
        <div className="grid grid-cols-[6rem_repeat(3,minmax(0,1fr))] gap-1.5 text-center text-xs text-muted-foreground sm:grid-cols-[9rem_repeat(3,minmax(0,1fr))]"><span />{COLUMNS.map((name) => <span key={name}>{name}</span>)}</div>
        {row(rival, a, at !== null && first)}
        {row("el rival", b, at !== null && !first)}
      </div>
      <Stats items={[{ label: `Puntos de ${rival}`, value: points(a) }, { label: "Puntos del rival", value: points(b), className: misled ? "text-red-700 dark:text-red-400" : undefined }]} />
      <StepNotes
        index={at === null ? 0 : misled ? 1 : 2 + at}
        steps={[
          { title: "Empate", note: "Los tres contadores coinciden. Decide el orden: gana la última que hayas escrito." },
          { title: "Tiene más puntos y pierde", note: "Contar 100, 10 y 1 sirve mientras no pases de nueve. Con más, la suma engaña: una columna nunca se lleva a la siguiente." },
          { title: "Deciden los ids", note: "En cuanto una columna es distinta, las de su derecha ya no se miran." },
          { title: "Empatan en ids y deciden las clases", note: "Las etiquetas ni se miran." },
          { title: "Solo quedaban las etiquetas", note: "Empatan en ids y en clases, así que se llega hasta la última columna." },
        ]}
      />
    </AnimationFrame>
  )
}

const SOURCES = { propia: "border-orange-500 bg-orange-500/15", heredada: "border-blue-500 bg-blue-500/15", inicial: "border-dashed" }
const STYLE_OF: Record<Property, (value: string) => CSSProperties> = {
  color: (value) => ({ color: value }),
  "font-size": (value) => ({ fontSize: value }),
  margin: (value) => ({ margin: value }),
  border: (value) => (value === "none" ? {} : { border: `${value} #ea580c` }),
}
// `body` tiene una regla. ¿A quién más le llega?
export function InheritanceTree() {
  const [property, setProperty] = useState<Property>("color")
  const [own, setOwn] = useState<"no" | "yes">("no")
  const items = inherit(property, own === "yes")
  const { inherited, body, own: mine } = PROPERTIES[property]
  const nested = items.reduceRight<ReactNode>(
    (inner, item) => (
      <div style={STYLE_OF[property](item.value)} className="outline-1 outline-offset-0 outline-zinc-300 outline-dashed">
        <div className="px-2 pt-0.5 leading-6">{item.element}</div>
        {inner && <div className="px-3 pb-1.5">{inner}</div>}
      </div>
    ),
    null,
  )
  return (
    <AnimationFrame title="Una regla en body">
      <div className="[&>div]:gap-1.5">
        <Choices label="Propiedad" options={(Object.keys(PROPERTIES) as Property[]).map((id) => ({ id, text: id }))} value={property} onChange={setProperty} />
      </div>
      <Choices label="Regla en article" options={[{ id: "no", text: "Solo body" }, { id: "yes", text: "article tiene la suya" }]} value={own} onChange={setOwn} />
      <div className="rounded-lg border bg-muted/40 px-3 py-2 font-mono text-[11px] leading-6 sm:text-sm">
        <div>body {"{"} {property}: {body}; {"}"}</div>
        <div className={own === "yes" ? "" : "invisible"}>article {"{"} {property}: {mine}; {"}"}</div>
      </div>
      <div className="@container">
      <div className="grid gap-3 @lg:grid-cols-2">
        <div className="grid content-start gap-1.5">
          {items.map((item, i) => (
            <div key={item.element} style={{ marginLeft: `${i * 5}%` }} className={cn("flex h-10 items-center justify-between gap-2 rounded-lg border-2 px-2 text-xs transition-colors duration-300 motion-reduce:transition-none", SOURCES[item.source])}>
              <span className="font-mono font-semibold">{item.element}</span>
              <span className="truncate"><span className="text-muted-foreground">{item.source} · </span><span className="font-mono">{item.value}</span></span>
            </div>
          ))}
        </div>
        <div className="space-y-1.5">
          <Label>Cómo se ve</Label>
          <div style={{ fontSize: 16 }} className="h-56 overflow-hidden rounded-lg border bg-white text-black">{nested}</div>
        </div>
      </div>
      </div>
      <StepNotes
        index={inherited ? (own === "yes" ? 1 : 0) : own === "yes" ? 3 : 2}
        steps={[
          { title: "Baja a todos los de dentro", note: "Nadie más ha dicho nada, así que cada uno toma el valor de su padre. Por eso la letra se pone una sola vez, en body." },
          { title: "Desde article, manda la suya", note: "Quien tiene su propia regla deja de mirar arriba. Y los que están dentro de article heredan de él, no de body." },
          { title: "Esta no baja", note: "Y menos mal: si se heredara, cada caja de la página tendría la suya. Los demás se quedan con el valor inicial." },
          { title: "Cada uno, la que le pongan", note: "article tiene la suya porque lo dice su regla. A em no le llega ninguna de las dos." },
        ]}
      />
    </AnimationFrame>
  )
}
