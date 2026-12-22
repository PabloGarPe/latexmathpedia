"use client"

import { useState } from "react"
import { domAnimation, LazyMotion, MotionConfig } from "motion/react"
import * as m from "motion/react-m"
import { Stepper } from "@/components/tools/stepper"
import { useElementWidth } from "@/hooks/use-element-width"
import { clampLabel, columnX, type Flow, type FlowStep } from "@/lib/animations/message-flow"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"

const HEADER = 48
const ROW = 48
const FONT = 12
const LINE_SECONDS = 0.6
// Ancho aproximado de un carácter a 12 px: solo para que el rótulo no se salga del dibujo.
const CHAR = 6.4

function Message({ step, y, columns, width, current }: { step: FlowStep; y: number; columns: number[]; width: number; current: boolean }) {
  const from = columns[step.from]
  const labelWidth = step.label.length * CHAR + 12
  const targets = step.to.map((index) => columns[index])
  const own = targets.every((target) => target === from)
  const center = clampLabel(own ? from : (Math.min(from, ...targets) + Math.max(from, ...targets)) / 2, labelWidth, width)

  return (
    <g className={cn("transition-colors duration-300", current ? "text-primary" : "text-muted-foreground")}>
      {step.to.map((_, i) => {
        const target = targets[i]
        if (target === from) {
          return (
            <m.circle key={i} cx={from} cy={y} r={6} className="fill-current" initial={{ scale: 0 }} animate={{ scale: [0, 1.7, 1] }} transition={{ duration: LINE_SECONDS }} />
          )
        }
        const direction = Math.sign(target - from)
        return (
          <g key={i}>
            <m.line x1={from} y1={y} x2={target - direction * 2} y2={y} className="stroke-current" strokeWidth={current ? 2 : 1.5} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: LINE_SECONDS, ease: "easeInOut" }} />
            <m.path d={`M${target - direction * 9} ${y - 5} L${target - direction} ${y} L${target - direction * 9} ${y + 5}`} fill="none" className="stroke-current" strokeWidth={current ? 2 : 1.5} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: LINE_SECONDS * 0.85, duration: 0.15 }} />
            {current && (
              <m.circle cy={y} r={5} className="fill-current" initial={{ cx: from, opacity: 1 }} animate={{ cx: target, opacity: 0 }} transition={{ cx: { duration: LINE_SECONDS, ease: "easeInOut" }, opacity: { delay: LINE_SECONDS, duration: 0.2 } }} />
            )}
          </g>
        )
      })}
      <m.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
        <rect x={center - labelWidth / 2} y={y - 26} width={labelWidth} height={17} rx={4} className="fill-card" />
        <text x={center} y={y - 13} textAnchor="middle" fontSize={FONT} className={cn(current ? "fill-foreground font-medium" : "fill-muted-foreground")}>
          {step.label}
        </text>
      </m.g>
    </g>
  )
}

export default function MessageFlowPlayer({ title, flow }: { title: string; flow: Flow }) {
  const [index, setIndex] = useState(0)
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const { nodes, steps } = flow
  const columns = nodes.map((_, i) => columnX(i, nodes.length, width))
  const height = HEADER + steps.length * ROW + 8
  const active = new Set([steps[index].from, ...steps[index].to])

  return (
    <AnimationFrame title={title}>
      <StepNotes steps={steps.map((step, i) => ({ title: `${i + 1}. ${step.label}`, note: step.note }))} index={index} />
      <div ref={ref} className="relative min-w-0" style={{ height }}>
        {nodes.map((name, i) => (
          <div
            key={name}
            className={cn(
              "absolute top-0 flex h-9 items-center justify-center rounded-lg border px-1 text-center text-xs leading-tight font-medium transition-colors duration-300",
              active.has(i) ? "border-primary bg-primary text-primary-foreground" : "bg-muted",
            )}
            style={{ left: `calc(${(100 * i) / nodes.length}% + 3px)`, width: `calc(${100 / nodes.length}% - 6px)` }}
          >
            {name}
          </div>
        ))}
        <svg width={width} height={height} aria-hidden="true" className="absolute inset-0">
          {columns.map((x, i) => (
            <line key={i} x1={x} x2={x} y1={38} y2={height} className="stroke-border" strokeDasharray="4 4" />
          ))}
          <LazyMotion features={domAnimation} strict>
            <MotionConfig reducedMotion="user">
              {steps.slice(0, index + 1).map((step, i) => (
                <Message key={i} step={step} y={HEADER + i * ROW + 30} columns={columns} width={width} current={i === index} />
              ))}
            </MotionConfig>
          </LazyMotion>
        </svg>
        <ol className="sr-only">
          {steps.map((step, i) => (
            <li key={i}>
              {nodes[step.from]} a {step.to.map((to) => nodes[to]).join(" y ")}: {step.label}
            </li>
          ))}
        </ol>
      </div>
      <Stepper count={steps.length} index={index} onChange={setIndex} intervalMs={2600} firstNumber={1} />
    </AnimationFrame>
  )
}
