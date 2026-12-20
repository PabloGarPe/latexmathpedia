"use client"

import { useMemo, useState } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { LambdaTree, MAX_TREE_TERM } from "@/components/tools/lambda-tree"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { Button } from "@/components/ui/button"
import { abbreviations, BUILTIN_SOURCES, boundVariables, churchValue, freeVariables, key, MARK_CLOSE, MARK_OPEN, MAX_STEPS, parseTerm, reduce, show, size, type Abbreviations, type Reduction, type Strategy, type Term } from "@/lib/tools/lambda/lambda"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const DEFAULTS = { t: "PLUS 2 3", defs: "", est: "normal", max: "200", ab: "si" }

const STRATEGIES = [
  { value: "normal", label: "Orden normal (el redex más externo y a la izquierda)" },
  { value: "applicative", label: "Orden aplicativo (el más interno y a la izquierda)" },
] as const

const FOLD = [
  { value: "si", label: "Sí: 3, TRUE, PLUS…" },
  { value: "no", label: "No: todo expandido" },
] as const

const SHOWN_AT_FIRST = 40

export function LambdaTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = useMemo(() => parseTerm(values.t, values.defs), [values.t, values.defs])
  const limit = parseIntegerIn(values.max, "El máximo de pasos", 1, MAX_STEPS)
  const strategy: Strategy = values.est === "applicative" ? "applicative" : "normal"
  const folding = values.ab !== "no"

  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Término" value={values.t} onChange={(v) => setValue("t", v)} error={parsed.ok ? null : parsed.error} hint="λx.x o \x.x. Variables de una letra (x, y2, x'), así que «xy» es x y. Nombres en mayúsculas (TRUE, PLUS…) y números son numerales de Church." />
          <SelectField label="Estrategia de reducción" value={strategy} onChange={(v) => setValue("est", v)} options={STRATEGIES} />
          <TextField label="Máximo de pasos" value={values.max} onChange={(v) => setValue("max", v)} error={limit.ok ? null : limit.error} />
          <SelectField label="Abreviar con nombres" value={folding ? "si" : "no"} onChange={(v) => setValue("ab", v)} options={FOLD} />
          <TextAreaField label="Tus definiciones (opcional)" value={values.defs} onChange={(v) => setValue("defs", v)} rows={4} hint="Una por línea: DOBLE = λn.PLUS n n. Pisan a las predefinidas." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok && limit.ok ? <Results term={parsed.value.term} raw={parsed.value.raw} userOrder={parsed.value.userOrder} used={parsed.value.used} strategy={strategy} maxSteps={limit.value} folding={folding} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Marked({ text }: { text: string }) {
  const parts = text.split(new RegExp(`(${MARK_OPEN}[^${MARK_CLOSE}]*${MARK_CLOSE})`))
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith(MARK_OPEN) ? (
          <mark key={i} className="rounded bg-primary/25 px-0.5 text-foreground">
            {part.slice(1, -1)}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  )
}

function describeEnd(run: Reduction, last: Term, fold: Abbreviations | null, names: Abbreviations, maxSteps: number): { value: string; detail: string } {
  const text = show(last, { fold })
  const contractions = run.steps.length - 1
  if (run.status === "normal") {
    const n = churchValue(last)
    const named = names.get(key(last))
    const note = n != null ? ` Es el numeral de Church ${n}.` : named ? ` Es ${named}.` : ""
    return { value: text, detail: `Forma normal en ${contractions} paso${contractions === 1 ? "" : "s"}.${note}` }
  }
  if (run.status === "loop") return { value: "Bucle", detail: `Tras ${contractions} paso${contractions === 1 ? "" : "s"} se vuelve al término del paso ${run.loopTo}: se repite para siempre y no hay forma normal por este camino (como Ω).` }
  if (run.status === "size") return { value: "Crece sin límite", detail: `El término supera el tamaño máximo tras ${contractions} pasos: probablemente no tiene forma normal, o es demasiado grande para esta herramienta.` }
  return { value: "Sin forma normal a la vista", detail: `Tras ${maxSteps} pasos todavía hay redexes: puede que no termine nunca (no hay forma general de decidirlo). Sube el máximo si crees que sí.` }
}

function Results({ term, raw, userOrder, used, strategy, maxSteps, folding }: { term: Term; raw: Parameters<typeof abbreviations>[0]; userOrder: string[]; used: Set<string>; strategy: Strategy; maxSteps: number; folding: boolean }) {
  const fold = useMemo(() => (folding ? abbreviations(raw, userOrder, used) : null), [folding, raw, userOrder, used])
  // Para decir «Es TRUE» en el resultado se usan todas las definiciones, aunque no salgan en el término.
  const names = useMemo(() => abbreviations(raw, userOrder), [raw, userOrder])
  const run = useMemo(() => reduce(term, strategy, maxSteps), [term, strategy, maxSteps])
  const other = useMemo(() => reduce(term, strategy === "normal" ? "applicative" : "normal", maxSteps), [term, strategy, maxSteps])
  const [expanded, setExpanded] = useState(false)
  const last = run.steps[run.steps.length - 1].term
  const end = describeEnd(run, last, fold, names, maxSteps)
  const free = [...freeVariables(term)]
  const bound = boundVariables(term)
  const contractions = (r: Reduction) => r.steps.length - 1
  const summary = (r: Reduction) => (r.status === "normal" ? `${contractions(r)} paso${contractions(r) === 1 ? "" : "s"}` : r.status === "loop" ? "bucle" : "no termina")
  const visible = expanded ? run.steps : run.steps.slice(0, SHOWN_AT_FIRST)

  return (
    <>
      <ResultCard
        label={run.status === "normal" ? "Forma normal" : "Resultado"}
        statement={<span className="font-mono text-sm break-all">{show(term, { fold })}</span>}
        value={<span className="font-mono text-2xl break-all">{end.value}</span>}
        detail={end.detail}
      />
      <StatGrid>
        <Stat label={strategy === "normal" ? "Orden normal" : "Orden aplicativo"} value={summary(run)} />
        <Stat label={strategy === "normal" ? "Orden aplicativo" : "Orden normal"} value={summary(other)} />
        <Stat label="Tamaño del término" value={`${size(term)} nodos`} />
      </StatGrid>
      {run.status === "normal" && other.status !== "normal" && strategy === "normal" && (
        <Callout>El orden normal llega a la forma normal y el aplicativo no: el orden normal encuentra la forma normal siempre que existe (teorema de normalización).</Callout>
      )}
      <section aria-label="Pasos de reducción" className="space-y-2.5">
        <h3 className="text-sm font-medium">Reducción paso a paso</h3>
        <ol className="space-y-1.5 rounded-xl border bg-card p-3 font-mono text-sm">
          {visible.map((step, i) => {
            const next = run.steps[i + 1]
            return (
              <li key={i} className="space-y-0.5">
                <div className="break-words">
                  <span className="mr-2 inline-block min-w-6 text-right text-xs text-muted-foreground tabular-nums">{i}</span>
                  <Marked text={show(step.term, { fold, mark: step.redex })} />
                </div>
                {step.redex && next && (
                  <div className="pl-8 text-xs break-words text-muted-foreground">
                    →{step.alphas.length ? ` α: ${step.alphas.map((a) => `${a.from}→${a.to}`).join(", ")} ·` : ""} β: {step.param} := {show(step.argument!, { fold })}
                  </div>
                )}
              </li>
            )
          })}
        </ol>
        {run.steps.length > SHOWN_AT_FIRST && !expanded && (
          <Button type="button" variant="outline" size="sm" onClick={() => setExpanded(true)} className="cursor-pointer">
            Ver los {run.steps.length} términos
          </Button>
        )}
      </section>
      <section aria-label="Variables" className="space-y-1.5 text-sm">
        <p>
          <span className="font-medium">Libres:</span> {free.length ? free.map((name) => <code key={name} className="mr-1.5 rounded bg-amber-500/15 px-1 font-mono">{name}</code>) : "ninguna: es un combinador (término cerrado)."}
        </p>
        <p>
          <span className="font-medium">Ligadas:</span> {bound.length ? bound.map((name) => <code key={name} className="mr-1.5 rounded bg-emerald-500/15 px-1 font-mono">{name}</code>) : "ninguna."}
        </p>
      </section>
      {size(term) <= MAX_TREE_TERM ? <LambdaTree term={term} label={`Árbol sintáctico de ${show(term)}`} /> : <Callout>El término tiene {size(term)} nodos: es demasiado grande para dibujar su árbol (el límite es {MAX_TREE_TERM}). Prueba con «Abreviar con nombres» sin definir nada nuevo, o con un término más pequeño.</Callout>}
      <Steps title="Definiciones predefinidas">
        <p>Disponibles con su nombre en mayúsculas (las tuyas las pisan):</p>
        <ul className="space-y-0.5 font-mono text-xs">
          {BUILTIN_SOURCES.map(([name, definition]) => (
            <li key={name}>
              {name} = {definition}
            </li>
          ))}
        </ul>
      </Steps>
    </>
  )
}
