// Recuentos de apuntes y cuestionarios por asignatura, calculados en el cliente a partir de los
// catálogos públicos que ya están en caché (usePdfs, usePublicQuizzes), hasta que el backend
// los ofrezca (PabloGarPe/mathtexpedia-backend#95). Lógica pura, sin React.

type WithSubject = { subject?: { id?: number | null } | null };

// [apuntes, cuestionarios] por id de asignatura.
export type SubjectCounts = Record<number, [pdfs: number, quizzes: number]>;

export function subjectCounts(pdfs: WithSubject[], quizzes: WithSubject[]): SubjectCounts {
  const counts: SubjectCounts = {};
  for (const pdf of pdfs) {
    const id = pdf.subject?.id;
    if (id != null) (counts[id] ??= [0, 0])[0] += 1;
  }
  for (const quiz of quizzes) {
    const id = quiz.subject?.id;
    if (id != null) (counts[id] ??= [0, 0])[1] += 1;
  }
  return counts;
}

// "8 apuntes · 7 tests"; los tests se omiten si no hay ninguno.
export function countsLabel(pdfs: number, quizzes: number): string {
  const parts = [`${pdfs} ${pdfs === 1 ? "apunte" : "apuntes"}`];
  if (quizzes > 0) parts.push(`${quizzes} ${quizzes === 1 ? "test" : "tests"}`);
  return parts.join(" · ");
}
