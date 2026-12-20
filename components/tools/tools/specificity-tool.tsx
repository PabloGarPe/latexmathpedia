"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { explainWinner, parseCascade, specificityText, type Entry, type Part } from "@/lib/tools/web/specificity"
import { cn } from "@/lib/utils"

const DEFAULTS = { sel: "nav a\n.menu a:hover\n#cabecera a\na:where(#cabecera)\na:is(#cabecera, .menu)" }

// Color del componente que más pesa en cada parte (las clases van enteras para que Tailwind las detecte).
const CHIP = {
  a: "border-violet-500/50 bg-violet-500/10",
  b: "border-sky-500/50 bg-sky-500/10",
  c: "border-emerald-500/50 bg-emerald-500/10",
  none: "border-border bg-muted/40 text-muted-foreground",
}
const chipTone = (part: Part) => (part.spec[0] ? CHIP.a : part.spec[1] ? CHIP.b : part.spec[2] ? CHIP.c : CHIP.none)

export function SpecificityTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const cascade = useMemo(() => parseCascade(values.sel), [values.sel])

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Selectores"
            value={values.sel}
            onChange={(v) => setValue("sel", v)}
            rows={9}
            hint="Uno por línea (o separados por comas). Añade !important al final de una línea, o escribe @estilo para el atributo style del elemento. Los que van más abajo están escritos después."
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {cascade.winner ? (
        <>
          <ResultCard
            label="Gana en la cascada"
            value={<span className="font-mono text-2xl break-all">{cascade.winner.selector}</span>}
            detail={
              <>
                {cascade.winner.inline ? "" : `Especificidad ${specificityText(cascade.winner.spec)}. `}
                {explainWinner(cascade)}
              </>
            }
          />
          {cascade.errors.map((item) => (
            <Callout key={`${item.line}-${item.text}`} tone="warning">
              Línea {item.line}, «{item.text}»: {item.error}
            </Callout>
          ))}
          <ol className="space-y-3" aria-label="Selectores por orden de prioridad">
            {cascade.ranking.map((entry, position) => (
              <EntryCard key={entry.order} entry={entry} position={position + 1} winner={position === 0} />
            ))}
          </ol>
        </>
      ) : cascade.errors.length ? (
        <>
          {cascade.errors.map((item) => (
            <Callout key={`${item.line}-${item.text}`} tone="warning">
              Línea {item.line}, «{item.text}»: {item.error}
            </Callout>
          ))}
          <InvalidNotice>Corrige los selectores marcados para ver el resultado.</InvalidNotice>
        </>
      ) : (
        <InvalidNotice>Escribe al menos un selector.</InvalidNotice>
      )}
    </ToolLayout>
  )
}

function EntryCard({ entry, position, winner }: { entry: Entry; position: number; winner: boolean }) {
  return (
    <li className={cn("rounded-xl border bg-card p-3.5", winner && "border-primary/60 bg-primary/5")}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div className="min-w-0">
          <span className="mr-2 text-xs text-muted-foreground tabular-nums">{position}.º{winner ? " · gana" : ""}</span>
          <code className="font-mono text-sm font-medium break-all">{entry.selector}</code>
          {entry.important && <span className="ml-2 rounded bg-destructive/10 px-1.5 py-0.5 text-xs font-medium text-destructive">!important</span>}
        </div>
        {!entry.inline && <span className="font-mono text-lg font-semibold tabular-nums">{specificityText(entry.spec)}</span>}
      </div>
      {entry.parts.length > 0 && (
        <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Qué suma cada parte">
          {entry.parts.map((part, i) => (
            <li key={i} title={part.note} className={cn("rounded-md border px-2 py-1 text-xs", chipTone(part))}>
              <code className="font-mono">{part.text}</code>
              <span className="ml-1.5 tabular-nums text-muted-foreground">{specificityText(part.spec)}</span>
            </li>
          ))}
        </ul>
      )}
      {entry.parts.some((part) => part.note) && (
        <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
          {entry.parts
            .filter((part) => part.note)
            .map((part, i) => (
              <li key={i}>
                <code className="font-mono">{part.text}</code>: {part.note}.
              </li>
            ))}
        </ul>
      )}
      {entry.inline && <p className="mt-2 text-xs text-muted-foreground">Pasa por delante de cualquier selector normal, tenga la especificidad que tenga.</p>}
    </li>
  )
}
