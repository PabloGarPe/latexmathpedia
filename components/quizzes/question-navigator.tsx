"use client"

import { cn } from "@/lib/utils"

type QuestionNavigatorProps = {
  total: number
  isAnswered: (index: number) => boolean
  isFlagged: (index: number) => boolean
  current: number
  onSelect: (index: number) => void
  className?: string
}

// Rejilla de números del intento: respondida (relleno), marcada para revisar (borde ámbar) y la
// pregunta actual (contorno). Clic = saltar a la pregunta.
export function QuestionNavigator({ total, isAnswered, isFlagged, current, onSelect, className }: QuestionNavigatorProps) {
  return (
    <div className={cn("space-y-3", className)}>
      <div className="grid grid-cols-6 gap-1.5">
        {Array.from({ length: total }, (_, index) => {
          const answered = isAnswered(index)
          const flagged = isFlagged(index)
          const state = [answered ? "respondida" : "sin responder", flagged && "marcada para revisar"]
            .filter(Boolean)
            .join(", ")
          return (
            <button
              key={index}
              type="button"
              onClick={() => onSelect(index)}
              aria-label={`Pregunta ${index + 1}: ${state}`}
              aria-current={index === current ? "step" : undefined}
              className={cn(
                "grid h-8 cursor-pointer place-items-center rounded-md border text-xs font-semibold tabular-nums transition-colors",
                answered
                  ? "border-purple-500 bg-purple-500 text-white hover:bg-purple-600"
                  : "text-muted-foreground hover:bg-muted",
                flagged && (answered ? "ring-2 ring-amber-400 ring-inset" : "border-amber-500 text-amber-700 dark:text-amber-400"),
                index === current && "outline-2 outline-offset-1 outline-foreground",
              )}
            >
              {index + 1}
            </button>
          )
        })}
      </div>
      <ul className="space-y-1 text-xs text-muted-foreground">
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-purple-500" aria-hidden="true" />
          Respondida
        </li>
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-sm border border-amber-500" aria-hidden="true" />
          Marcada para revisar
        </li>
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-sm border" aria-hidden="true" />
          Sin responder
        </li>
      </ul>
    </div>
  )
}
