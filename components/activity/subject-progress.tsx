"use client"

import Link from "next/link"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ReviewButton } from "@/components/quizzes/review-button"
import type { SubjectProgress } from "@/lib/activity"
import { getSubjectTheme } from "@/lib/subject-theme"

const VISIBLE = 5

// «N de M cuestionarios hechos» por asignatura, con una barra en el color de la asignatura que
// enlaza a su ficha. Se ven 5; el resto, con «Ver todas».
export function SubjectProgressList({ items }: { items: SubjectProgress[] }) {
  const [all, setAll] = useState(false)
  if (items.length === 0) return null
  const shown = all ? items : items.slice(0, VISIBLE)

  return (
    <section aria-labelledby="activity-by-subject" className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="activity-by-subject" className="text-lg font-semibold">
          Por asignatura
        </h2>
        {items.length > VISIBLE && (
          <Button
            type="button"
            variant="link"
            className="h-auto cursor-pointer p-0 text-[13px] text-muted-foreground"
            aria-expanded={all}
            onClick={() => setAll((value) => !value)}
          >
            {all ? "Ver menos" : `Ver todas (${items.length})`}
          </Button>
        )}
      </div>
      <ul className="rounded-xl border px-4.5 py-1.5">
        {shown.map((item) => {
          const hex = getSubjectTheme(item.id).hex
          const text = `${item.done} de ${item.total} ${item.total === 1 ? "cuestionario hecho" : "cuestionarios hechos"}`
          return (
            <li key={item.id} className="flex items-center gap-3 border-b last:border-b-0">
              <Link href={`/asignaturas/${item.id}`} className="flex min-w-0 flex-1 flex-col gap-2 py-3 hover:opacity-80">
                <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  <span aria-hidden className="size-2 shrink-0 self-center rounded-full" style={{ backgroundColor: hex }} />
                  <span className="min-w-0 flex-1 basis-40 font-medium">{item.name}</span>
                  <span className="text-[13px] text-muted-foreground">{text}</span>
                </span>
                <span
                  role="img"
                  aria-label={text}
                  className="block h-1.5 overflow-hidden rounded-full bg-muted"
                >
                  <span
                    className="block h-full rounded-full"
                    style={{ width: `${Math.round((item.done * 100) / Math.max(item.total, 1))}%`, backgroundColor: hex }}
                  />
                </span>
              </Link>
              {/* Fuera del enlace: un botón no puede ir dentro de un <a>. Solo si ya hay algún intento. */}
              {item.done > 0 && (
                <ReviewButton
                  subjectId={item.id}
                  subjectName={item.name}
                  label="Repasar fallos"
                  variant="ghost"
                  className="shrink-0"
                />
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
