"use client"

import { useEffect, useState, type ReactNode } from "react"
import { ExternalLink, FileCode2 } from "lucide-react"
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

function Editor({ file, tokens, steps, index, animate, large }: { file: string; tokens: KeyedTokensInfo[]; steps: Step[]; index: number; animate: boolean; large: boolean }) {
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
      <div className={cn("flex-1 overflow-x-auto font-mono", large ? "text-[15px]" : "text-[13px]")}>
        <div className="relative flex w-max min-w-full py-2 leading-6" style={{ minHeight: `${lines * 1.5 + 1}rem` }}>
          <div key={index} aria-hidden="true" className="absolute inset-x-0 top-2">
            {marks.map((mark, i) => (
              <div key={i} className={cn("h-6", mark && MARKS[mark].row, mark && APPEAR)} />
            ))}
          </div>
          <div aria-hidden="true" className="relative w-12 shrink-0 select-none">
            {marks.map((mark, i) => (
              <div key={i} className="flex h-6 text-xs leading-6 text-muted-foreground">
                <span className="w-7 text-right tabular-nums">{i + 1}</span>
                {mark && (
                  <span key={index} className={cn("w-5 text-center font-bold", MARKS[mark].text, APPEAR)}>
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

type Props = {
  title: string
  file: string
  tokens: KeyedTokensInfo[]
  steps: Step[]
  uml: UmlAnimation | null
  // Página propia de la animación; `null` si no tiene o ya se está en ella.
  href: string | null
  // En su página: letra y diagrama más grandes.
  large?: boolean
}

export default function CodeStepsPlayer({ title, file, tokens, steps, uml, href, large = false }: Props) {
  const [index, setIndex] = useState(0)
  const reduced = useReducedMotion()

  // Su página se abre con `#paso-N`, para seguir en el paso en el que se estaba.
  useEffect(() => {
    const step = large ? Number(/^#paso-(\d+)$/.exec(window.location.hash)?.[1]) : NaN
    if (step >= 1 && step <= steps.length) setIndex(step - 1)
  }, [large, steps.length])

  return (
    <AnimationFrame
      title={title}
      className="@container"
      action={
        href && (
          <a href={`${href}#paso-${index + 1}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            <ExternalLink aria-hidden="true" className="size-3.5" />
            Abrir en grande
          </a>
        )
      }
    >
      <StepNotes steps={steps} index={index} />
      <div className={cn("grid gap-3", uml && "@4xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]")}>
        <Editor file={file} tokens={tokens} steps={steps} index={index} animate={!reduced} large={large} />
        {uml && <UmlFigure uml={uml} index={index} large={large} />}
      </div>
      {/* A la vista aunque el código no quepa en la pantalla. En el artículo, por encima del botón del chat. */}
      <div className={cn("z-10 rounded-lg", large ? "sticky bottom-3 shadow-md" : "@4xl:sticky @4xl:bottom-20 @4xl:shadow-md")}>
        <Stepper count={steps.length} index={index} onChange={setIndex} intervalMs={5000} firstNumber={1} />
      </div>
    </AnimationFrame>
  )
}
