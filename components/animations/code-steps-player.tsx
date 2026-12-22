"use client"

import { useState, type ReactNode } from "react"
import { FileCode2 } from "lucide-react"
import { ShikiMagicMovePrecompiled } from "@shikijs/magic-move/react"
import type { KeyedTokensInfo } from "@shikijs/magic-move/core"
import { Stepper } from "@/components/tools/stepper"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import type { CodeDiff } from "@/lib/animations/code-diff"
import type { UmlAnimation } from "@/lib/animations/uml"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { UmlFigure } from "./uml-figure"
import "./code-steps.css"

const OPTIONS = { duration: 700, stagger: 2, containerStyle: false, animateContainer: false }

type Step = { title: string; note: ReactNode; diff: CodeDiff }

// Las marcas llevan signo además de color, y aparecen cuando el código ya ha llegado a su sitio.
const MARKS = {
  new: { sign: "+", row: "bg-emerald-500/15 shadow-[inset_3px_0_0_var(--color-emerald-500)]", text: "text-emerald-700 dark:text-emerald-400" },
  moved: { sign: "↕", row: "bg-sky-500/15 shadow-[inset_3px_0_0_var(--color-sky-500)]", text: "text-sky-700 dark:text-sky-400" },
}
const APPEAR = "animate-in fade-in fill-mode-both delay-500 duration-300 motion-reduce:animate-none"

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

// Los recuentos de todos los pasos comparten celda, como las explicaciones: en el móvil unos ocupan dos líneas y
// otros una, y el hueco es siempre el mismo.
function StatusBar({ steps, index }: { steps: Step[]; index: number }) {
  return (
    <div className="grid min-h-7 items-center border-t bg-muted/60 px-3 py-1 text-xs text-muted-foreground">
      {steps.map(({ diff }, i) => (
        <div key={i} aria-hidden={i !== index} className={cn("col-start-1 row-start-1 flex flex-wrap gap-x-4", i !== index && "invisible")}>
          {i === 0 && <span>Código de partida</span>}
          {diff.added > 0 && <span className={MARKS.new.text}>+ {plural(diff.added, "línea nueva o cambiada", "líneas nuevas o cambiadas")}</span>}
          {diff.moved > 0 && <span className={MARKS.moved.text}>↕ {plural(diff.moved, "movida", "movidas")}</span>}
          {diff.removed > 0 && <span className="text-red-700 dark:text-red-400">− {plural(diff.removed, "quitada", "quitadas")}</span>}
        </div>
      ))}
    </div>
  )
}

function Editor({ file, tokens, steps, index, animate }: { file: string; tokens: KeyedTokensInfo[]; steps: Step[]; index: number; animate: boolean }) {
  const { marks } = steps[index].diff
  // Se reserva el alto del paso más largo: la página no salta al avanzar.
  const lines = Math.max(...steps.map((step) => step.diff.marks.length))
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border bg-background">
      <div className="flex items-end border-b bg-muted/60 pt-1.5 pl-2">
        <span className="-mb-px flex items-center gap-1.5 rounded-t-md border border-b-0 bg-background px-3 py-1.5 font-mono text-xs">
          <FileCode2 aria-hidden="true" className="size-3.5 text-muted-foreground" />
          {file}
        </span>
      </div>
      <div className="flex-1 overflow-x-auto font-mono text-[13px]">
        <div className="relative flex w-max min-w-full py-2 leading-6" style={{ minHeight: `${lines * 1.5 + 1}rem` }}>
          <div key={index} aria-hidden="true" className="absolute inset-x-0 top-2">
            {marks.map((mark, i) => (
              <div key={i} className={cn("h-6", mark && MARKS[mark].row, mark && APPEAR)} />
            ))}
          </div>
          <div aria-hidden="true" className="relative w-14 shrink-0 select-none">
            {marks.map((mark, i) => (
              <div key={i} className="flex h-6 text-xs leading-6 text-muted-foreground">
                <span className="w-8 text-right tabular-nums">{i + 1}</span>
                {mark && (
                  <span key={index} className={cn("w-6 text-center font-bold", MARKS[mark].text, APPEAR)}>
                    {MARKS[mark].sign}
                  </span>
                )}
              </div>
            ))}
          </div>
          <div className="relative pr-4 [&_pre]:m-0 [&_pre]:font-mono">
            <ShikiMagicMovePrecompiled steps={tokens} step={index} animate={animate} options={OPTIONS} />
          </div>
        </div>
      </div>
      <StatusBar steps={steps} index={index} />
    </div>
  )
}

export default function CodeStepsPlayer({ title, file, tokens, steps, uml }: { title: string; file: string; tokens: KeyedTokensInfo[]; steps: Step[]; uml: UmlAnimation | null }) {
  const [index, setIndex] = useState(0)
  const reduced = useReducedMotion()

  return (
    <AnimationFrame title={title} className="@container">
      <StepNotes steps={steps} index={index} />
      <div className={cn("grid gap-3", uml && "@4xl:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]")}>
        <Editor file={file} tokens={tokens} steps={steps} index={index} animate={!reduced} />
        {uml && <UmlFigure uml={uml} index={index} />}
      </div>
      <Stepper count={steps.length} index={index} onChange={setIndex} intervalMs={5000} firstNumber={1} />
    </AnimationFrame>
  )
}
