import type { QuizAttemptDto, QuizDto } from "@/lib/api/quizzes";

// Lógica pura de /perfil/actividad (#413): agrupa los intentos por cuestionario y calcula el
// progreso por asignatura. Hasta que el backend ofrezca el resumen por cuestionario
// (mathtexpedia-backend#154, `GET /me/quiz-stats`), se calcula en el cliente sobre los intentos
// que se han bajado. Sin React.

export type QuizActivity = {
  quizId: number;
  // Del más reciente al más antiguo.
  attempts: QuizAttemptDto[];
  count: number;
  // Mejor nota sobre 10; null si ningún intento trae nota.
  best: number | null;
  lastAt: string | null;
};

const time = (iso?: string | null) => (iso ? Date.parse(iso) || 0 : 0);

// Un resumen por cuestionario, el de actividad más reciente primero. Los intentos sin `quizId`
// no se pueden agrupar y se ignoran.
export function groupAttempts(attempts: QuizAttemptDto[]): QuizActivity[] {
  const byQuiz = new Map<number, QuizAttemptDto[]>();
  for (const attempt of attempts) {
    if (attempt.quizId == null) continue;
    byQuiz.set(attempt.quizId, [...(byQuiz.get(attempt.quizId) ?? []), attempt]);
  }
  return [...byQuiz.entries()]
    .map(([quizId, list]) => {
      const sorted = [...list].sort((a, b) => time(b.submittedAt) - time(a.submittedAt));
      const scores = sorted.map((attempt) => attempt.score).filter((score): score is number => score != null);
      return {
        quizId,
        attempts: sorted,
        count: sorted.length,
        best: scores.length > 0 ? Math.max(...scores) : null,
        lastAt: sorted[0]?.submittedAt ?? null,
      };
    })
    .sort((a, b) => time(b.lastAt) - time(a.lastAt));
}

export type SubjectProgress = {
  id: number;
  name: string;
  // Cuestionarios públicos de la asignatura con algún intento / cuestionarios públicos.
  done: number;
  total: number;
  lastAt: string | null;
};

// Una fila por asignatura: primero las que tienen actividad (la más reciente arriba) y después las
// suscritas todavía sin ningún intento. Solo cuentan los cuestionarios públicos, así que N nunca
// supera a M. Las asignaturas sin cuestionarios no salen.
export function subjectProgress(
  activity: QuizActivity[],
  publicQuizzes: QuizDto[],
  subscribed: { id: number; name: string }[],
): SubjectProgress[] {
  const subjects = new Map<number, SubjectProgress>();
  for (const quiz of publicQuizzes) {
    const id = quiz.subject?.id;
    if (id == null) continue;
    const entry = subjects.get(id) ?? { id, name: quiz.subject?.name ?? "", done: 0, total: 0, lastAt: null };
    entry.total += 1;
    subjects.set(id, entry);
  }

  const subjectOf = new Map(publicQuizzes.filter((quiz) => quiz.id != null).map((quiz) => [quiz.id!, quiz.subject?.id]));
  for (const item of activity) {
    const entry = subjectOf.get(item.quizId) != null ? subjects.get(subjectOf.get(item.quizId)!) : undefined;
    if (!entry) continue;
    entry.done += 1;
    if (time(item.lastAt) > time(entry.lastAt)) entry.lastAt = item.lastAt;
  }

  const started = [...subjects.values()]
    .filter((entry) => entry.done > 0)
    .sort((a, b) => time(b.lastAt) - time(a.lastAt));
  const startedIds = new Set(started.map((entry) => entry.id));
  const pending = subscribed
    .filter((subject) => !startedIds.has(subject.id) && subjects.has(subject.id))
    .map((subject) => subjects.get(subject.id)!)
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
  return [...started, ...pending];
}
