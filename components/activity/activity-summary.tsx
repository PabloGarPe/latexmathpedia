import type { QuizAttemptStatsDto } from "@/lib/api/quizzes"
import { formatScore } from "@/lib/quiz-score"

// Cuatro cifras en una fila (dos por fila en móvil). «Finalización» y «Mejor nota» ya no van aquí:
// la mejor nota está en cada fila de la tabla.
export function ActivitySummary({
  stats,
  quizzesDone,
}: {
  stats: QuizAttemptStatsDto
  // Cuestionarios distintos con algún intento (null mientras llega el resumen por cuestionario).
  quizzesDone: number | null
}) {
  const items: { label: string; value: string }[] = [
    {
      label: "Cuestionarios hechos",
      value: quizzesDone != null ? String(quizzesDone) : "-",
    },
    { label: "Intentos", value: String(stats.totalAttempts ?? 0) },
    { label: "Nota media", value: stats.averageScore != null ? formatScore(stats.averageScore) : "-" },
    { label: "Aciertos", value: stats.accuracyPercentage != null ? `${Math.round(stats.accuracyPercentage)}%` : "-" },
  ]

  return (
    <section aria-label="Resumen" className="grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col gap-1 rounded-xl border p-3.5">
          <span className="text-[13px] text-muted-foreground">{item.label}</span>
          <span className="text-[26px] leading-tight font-bold tracking-tight tabular-nums">{item.value}</span>
        </div>
      ))}
    </section>
  )
}
