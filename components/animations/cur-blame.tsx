"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { backward, correct, fading, FIRST, forward, GOAL, INPUT, LAYERS, type Weights } from "@/lib/animations/blame"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, Plot, Slider } from "./plot"
import { Stats } from "./tec-diode"

const VIEWS = [{ value: 0, text: "Hacia delante" }, { value: 1, text: "La culpa, hacia atrás" }]
// Una red de tres números: la cuenta va hacia la derecha y la culpa vuelve.
export function BlameBack() {
  const [weights, setWeights] = useState<Weights>(FIRST)
  const [view, setView] = useState(0)
  const [rounds, setRounds] = useState(0)
  const { h, y, error } = forward(weights)
  const blame = backward(weights)
  const knobs = [{ key: "a", x: 1, blame: blame.da, text: "×" }, { key: "b", x: 2, blame: blame.db, text: "+" }, { key: "c", x: 3, blame: blame.dc, text: "×" }] as const
  const values = [{ x: 0.5, text: format(INPUT, 0), blame: null }, { x: 2.5, text: format(h), blame: blame.dh }, { x: 3.5, text: format(y), blame: blame.dy }]
  const fine = error < 0.01
  return (
    <AnimationFrame title="Una red con tres números">
      <Choices label="Qué se ve" options={VIEWS} value={view} onChange={setView} />
      <Plot x={[0, 4.6]} y={[-1.5, 1.5]} ratio={0.42} min={180} max={210} axes={false} label={`Sale ${format(y)} y tenía que salir ${GOAL}`}>
        {(scale) => (
          <>
            <line x1={scale.px(0.5)} x2={scale.px(4.2)} y1={scale.py(0)} y2={scale.py(0)} strokeWidth={2} className="stroke-foreground/40" />
            {knobs.map(({ key, x, text, blame }) => {
              const heavy = Math.min(4 + Math.abs(blame) * 0.55, 26)
              return (
                <g key={key}>
                  <line x1={scale.px(x)} x2={scale.px(x)} y1={scale.py(0)} y2={scale.py(0.72)} strokeWidth={2} className="stroke-foreground/40" />
                  {view === 1 && <circle cx={scale.px(x)} cy={scale.py(0.95)} r={heavy} className="fill-orange-500/40" />}
                  <circle cx={scale.px(x)} cy={scale.py(0)} r={11} className="fill-background stroke-foreground/60" />
                  <text x={scale.px(x)} y={scale.py(0) + 5} textAnchor="middle" fontSize={15} className="fill-foreground">{text}</text>
                  <text x={scale.px(x)} y={scale.py(0.95) + 5} textAnchor="middle" fontSize={14} className="fill-foreground font-bold">{format(weights[key])}</text>
                  {view === 1 && <text x={scale.px(x)} y={scale.py(-0.62) + 5} textAnchor="middle" fontSize={13} className="fill-orange-700 font-semibold dark:fill-orange-400">{format(blame, 1)}</text>}
                </g>
              )
            })}
            {values.map(({ x, text, blame }) => (
              <g key={x}>
                <rect x={scale.px(x) - 20} y={scale.py(0) - 13} width={40} height={26} rx={6} strokeWidth={1.5} className="fill-blue-100 stroke-blue-600 dark:fill-blue-950 dark:stroke-blue-400" />
                <text x={scale.px(x)} y={scale.py(0) + 5} textAnchor="middle" fontSize={13} className="fill-foreground font-semibold">{text}</text>
                {view === 1 && blame !== null && <text x={scale.px(x)} y={scale.py(-1.1) + 5} textAnchor="middle" fontSize={13} className="fill-orange-700 dark:fill-orange-400">← {format(blame, 1)}</text>}
              </g>
            ))}
            <text x={scale.px(4.2)} y={scale.py(0) - 6} textAnchor="middle" fontSize={12} className="fill-muted-foreground">querías</text>
            <text x={scale.px(4.2)} y={scale.py(0) + 13} textAnchor="middle" fontSize={15} className="fill-emerald-700 font-bold dark:fill-emerald-400">{GOAL}</text>
          </>
        )}
      </Plot>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={error < 1e-6} onClick={() => { setWeights(correct(weights)); setRounds(rounds + 1) }}>Corregir un poco</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => { setWeights(FIRST); setRounds(0) }}>Volver al principio</Button>
      </div>
      <Stats items={[{ label: "Sale", value: format(y) }, { label: "Error", value: format(error, 3), className: fine ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400" }, { label: "Correcciones", value: rounds }]} />
      <StepNotes
        index={fine ? 2 : view}
        steps={[
          { title: "Se hace la cuenta y se compara", note: "Entra un 2, se multiplica, se suma y se vuelve a multiplicar. Los tres números en negrita son los que se pueden cambiar. ¿Cuál tiene la culpa?" },
          { title: "La culpa vuelve por el mismo camino", note: "En naranja, cuánto cambia el error si se sube un poquito ese número. Negativo quiere decir que hay que subirlo. Al pasar hacia atrás por un «×», la culpa se multiplica; por un «+», pasa igual." },
          { title: "✓ Unas pocas correcciones y ya sale", note: "Cada número se ha movido según su parte de culpa: el que más pesaba, más." },
        ]}
      />
    </AnimationFrame>
  )
}

// Muchas capas seguidas: la culpa que se apaga o se dispara.
export function FadingBlame() {
  const [keep, setKeep] = useState(0.6)
  const list = fading(keep)
  const top = Math.max(...list)
  const first = list[0]
  return (
    <AnimationFrame title={`${LAYERS} capas seguidas`}>
      <div className="flex h-36 items-end gap-0.5 rounded-lg border bg-background p-2" role="img" aria-label={`A la primera capa le llega ${format(first, 4)} veces la culpa del final`}>
        {list.map((value, i) => <span key={i} className={cn("flex-1 rounded-t-sm", i === 0 ? "bg-orange-600 dark:bg-orange-400" : "bg-orange-500/50")} style={{ height: `${Math.max((100 * value) / top, 0.8)}%` }} />)}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground"><span>primera capa</span><span>← la culpa viene de aquí</span></div>
      <Slider label={<>Cada capa deja pasar <strong>×{format(keep)}</strong></>} value={keep} range={[0.3, 1.5]} step={0.05} onChange={setKeep} />
      <Stats items={[{ label: "Le llega a la primera", value: first < 0.0001 ? "casi nada" : `×${format(first, first < 1 ? 4 : 0)}`, className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={keep < 0.95 ? 0 : keep <= 1.05 ? 1 : 2}
        steps={[
          { title: "✗ La culpa se apaga por el camino", note: "Las primeras capas no se enteran de que algo va mal, y no aprenden. Durante años fue el motivo de que las redes profundas no funcionaran." },
          { title: "✓ Llega entera", note: "Es lo que se busca: neuronas que no la frenen, números de partida bien elegidos y atajos que se saltan capas." },
          { title: "✗ La culpa se dispara", note: "Una corrección enorme lo rompe todo. Se suele poner un tope." },
        ]}
      />
    </AnimationFrame>
  )
}
