"use client"

import { useState, type ReactNode } from "react"
import { ShikiMagicMovePrecompiled } from "@shikijs/magic-move/react"
import type { KeyedTokensInfo } from "@shikijs/magic-move/core"
import { Stepper } from "@/components/tools/stepper"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { AnimationFrame, StepNotes } from "./animation-frame"
import "./code-steps.css"

// Alto de línea del código en rem: con él se reserva el alto del paso más largo y la página no salta.
const LINE_REM = 1.5
const OPTIONS = { duration: 700, stagger: 2, containerStyle: false, animateContainer: false }

export default function CodeStepsPlayer({ title, tokens, steps }: { title: string; tokens: KeyedTokensInfo[]; steps: { title: string; note: ReactNode; lines: number }[] }) {
  const [index, setIndex] = useState(0)
  const reduced = useReducedMotion()
  const minHeight = `${Math.max(...steps.map((step) => step.lines)) * LINE_REM}rem`

  return (
    <AnimationFrame title={title}>
      <StepNotes steps={steps} index={index} />
      <div className="overflow-x-auto rounded-lg border bg-muted/40 p-4 font-mono text-[13px] leading-6 [&_pre]:m-0 [&_pre]:font-mono" style={{ minHeight: `calc(${minHeight} + 2rem + 2px)` }}>
        <ShikiMagicMovePrecompiled steps={tokens} step={index} animate={!reduced} options={OPTIONS} />
      </div>
      <Stepper count={steps.length} index={index} onChange={setIndex} intervalMs={4000} firstNumber={1} />
    </AnimationFrame>
  )
}
