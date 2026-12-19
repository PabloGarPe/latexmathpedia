"use client"

import Link from "next/link"
import { useMemo } from "react"
import { ArrowRight } from "lucide-react"
import { useMyQuizStats, useMyQuizzesAttempts } from "@/hooks/api/use-quizzes"
import { useSubjectQuizzes } from "@/hooks/api/use-subjects"
import { boostCandidates, boostQuizzes, formatBoostScore, type BoostItem } from "@/lib/league"

// «Para sumar puntos este mes» (#425): hasta tres cuestionarios de la asignatura, primero los que no se
// han hecho este mes y después los de nota más baja (la nota ponderada, que es la que puntúa). La nota
// ponderada solo viene en cada intento, así que se piden los intentos de los cuestionarios de la asignatura
// que `GET /me/quiz-stats` dice que se hicieron en ese mes o después (`lastAttemptAt`): el resto no puede
// tener intentos en él. Si ya está todo al máximo, o no hay cuestionarios, no hay nada que pintar.
//
// Los datos se piden en `LeagueView` (con `useBoostItems`), no aquí: la liga espera a tenerlos para pintar de
// una vez «tu posición», esta tarjeta y la tabla, en vez de dejar un esqueleto que desaparece y mueve lo de
// debajo si no hay nada que enseñar (#526).
export function useBoostItems(subjectId: number, month: string, enabled: boolean) {
  const quizzes = useSubjectQuizzes(subjectId, enabled)
  const quizStats = useMyQuizStats(enabled)
  const candidates = useMemo(
    () => (quizzes.data && quizStats.data ? boostCandidates(quizzes.data, quizStats.data, month) : []),
    [quizzes.data, quizStats.data, month],
  )
  const history = useMyQuizzesAttempts(candidates, enabled && quizzes.isSuccess && quizStats.isSuccess)

  const loading = enabled && (quizzes.isLoading || quizStats.isLoading || history.isLoading)
  const failed = quizzes.isError || quizStats.isError || history.isError
  const items = useMemo(
    () => (enabled && !loading && !failed ? boostQuizzes(quizzes.data ?? [], history.attempts, month) : []),
    [enabled, loading, failed, quizzes.data, history.attempts, month],
  )
  return { loading, items }
}

export function BoostQuizzes({ items }: { items: BoostItem[] }) {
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
