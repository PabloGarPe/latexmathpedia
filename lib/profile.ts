import type { DegreeDto } from "@/lib/api/degrees";
import type { SubjectDetailDto } from "@/lib/api/subjects";
import { formatSemesterLong, formatYearLong } from "@/lib/degrees";
import { countsLabel, type SubjectCounts } from "@/lib/subject-stats";

// Lógica pura de las pantallas del perfil (ficha lateral, "Mis asignaturas"). Sin React.

// "Grado en Matemáticas" → "Matemáticas"; "PCEO Física y Matemáticas" se queda igual.
export function degreeShortName(name: string): string {
  return name.replace(/^grado\s+(en|de)\s+/i, "").trim() || name;
}

// "Matemáticas · 3.er curso"; sin curso, solo el grado; sin grado, null.
export function studyLabel(
  degree: Pick<DegreeDto, "name"> | null | undefined,
  year: number | null | undefined,
): string | null {
  if (!degree?.name) return null;
  const name = degreeShortName(degree.name);
  return year != null ? `${name} · ${formatYearLong(year)}` : name;
}

export type SubscribedSubject = {
  id: number;
  name: string;
  // Curso y cuatrimestre en el grado del perfil; null = no está colocada en él.
  year: number | null;
  semester: number | null;
  counts: [pdfs: number, quizzes: number] | null;
};

export type SubjectGroup = {
  // null = "Otras" (no colocadas en el grado del perfil) o la lista única sin grado.
  year: number | null;
  subjects: SubscribedSubject[];
};

// Anuales, 1.er y 2.º cuatrimestre; después por nombre.
const semesterRank = (semester: number | null) => (semester === 1 ? 1 : semester === 2 ? 2 : 0);

export function compareSubjects(a: SubscribedSubject, b: SubscribedSubject): number {
  return semesterRank(a.semester) - semesterRank(b.semester) || a.name.localeCompare(b.name, "es");
}

// Cruza las asignaturas suscritas con el catálogo (que sí trae las colocaciones) y las agrupa por
// curso del grado del perfil. Sin grado, un único grupo sin curso. Los cursos van en orden y
// "Otras" al final.
export function groupSubscribed(
  subscribed: { id: number; name: string }[],
  catalog: SubjectDetailDto[] | undefined,
  degreeId: number | null,
  counts: SubjectCounts | undefined,
): SubjectGroup[] {
  const detail = new Map((catalog ?? []).map((subject) => [subject.id, subject]));
  const items: SubscribedSubject[] = subscribed.map(({ id, name }) => {
    const placement =
      degreeId == null ? undefined : detail.get(id)?.placements?.find((p) => p.degreeId === degreeId);
    return {
      id,
      name,
      year: placement?.year ?? null,
      semester: placement ? (placement.semester ?? null) : null,
      counts: counts ? (counts[id] ?? [0, 0]) : null,
    };
  });

  const byYear = new Map<number | null, SubscribedSubject[]>();
  for (const item of items) byYear.set(item.year, [...(byYear.get(item.year) ?? []), item]);

  return [...byYear.entries()]
    .sort(([a], [b]) => (a == null ? 1 : b == null ? -1 : a - b))
    .map(([year, subjects]) => ({ year, subjects: subjects.sort(compareSubjects) }));
}

// "1.er cuatrimestre · 8 apuntes · 7 tests". El cuatrimestre solo se conoce si la asignatura está
// en el grado del perfil; los recuentos, cuando los catálogos ya han llegado.
export function subscribedMeta(subject: SubscribedSubject): string {
  const parts: string[] = [];
  if (subject.year != null) parts.push(formatSemesterLong(subject.semester));
  if (subject.counts) parts.push(countsLabel(subject.counts[0], subject.counts[1]));
  return parts.join(" · ");
}
