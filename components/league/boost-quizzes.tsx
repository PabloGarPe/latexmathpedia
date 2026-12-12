"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { useAttemptsHistory } from "@/hooks/api/use-quizzes"
import { useSubjectQuizzes } from "@/hooks/api/use-subjects"
import { boostQuizzes, formatBoostScore } from "@/lib/league"

// «Para sumar puntos este mes» (#425): hasta tres cuestionarios de la asignatura, primero los que no se
// han hecho este mes y después los de nota más baja (la nota ponderada, que es la que puntúa). Sale del
// historial de intentos (el mismo de Actividad). Si ya está todo al máximo, o no hay cuestionarios, no
// pinta nada.
export function BoostQuizzes({ subjectId, month }: { subjectId: number; month: string }) {
  const quizzes = useSubjectQuizzes(subjectId)
  const history = useAttemptsHistory()

  // Con el historial a medias saldrían como pendientes cuestionarios que ya se han hecho.
  if (quizzes.isLoading || history.isLoading || !(history.complete || history.truncated || history.isError)) {
    return <Skeleton className="h-40 rounded-xl" aria-hidden="true" />
  }
  if (quizzes.isError) return null

  const items = boostQuizzes(quizzes.data ?? [], history.attempts, month)
  if (items.length === 0) return null

  return (
    <section aria-labelledby="league-boost" className="space-y-3 rounded-xl border p-4">
      <h2 id="league-boost" className="font-semibold">
        Para sumar puntos este mes
      </h2>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={`/cuestionarios/${item.id}`}
              className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 hover:bg-muted/50"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{item.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {item.best == null ? "Aún no lo has hecho este mes" : `Tu mejor nota este mes: ${formatBoostScore(item.best)}/10`}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-sm font-medium">
                {item.best == null ? "Hacer" : "Mejorar"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">Repetir un cuestionario solo suma si mejoras tu nota.</p>
    </section>
  )
}
