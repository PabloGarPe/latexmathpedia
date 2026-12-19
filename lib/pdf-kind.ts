// Tipos de documento (#378, backend#159): apuntes, ejercicios resueltos y exámenes. Los tres comparten visor,
// valoraciones, comentarios y nivel de acceso; solo el examen lleva curso, convocatoria y «con solución».
// Lógica pura (imports relativos o ninguno) para poder probarla con `node:test`.

export const PDF_KINDS = ["NOTES", "EXERCISES", "EXAM"] as const
export type PdfKind = (typeof PDF_KINDS)[number]

// Lo mínimo que se mira de un PDFDto: sirve también para los `DisplayPdf` y para los resultados del buscador.
export type KindedPdf = { kind?: PdfKind | null }

export const PDF_KIND_LABELS: Record<PdfKind, { singular: string; plural: string }> = {
  NOTES: { singular: "Apuntes", plural: "Apuntes" },
  EXERCISES: { singular: "Ejercicios resueltos", plural: "Ejercicios resueltos" },
  EXAM: { singular: "Examen", plural: "Exámenes" },
}

// Etiqueta corta de una chapa («Apuntes», «Ejercicios», «Examen»).
export const PDF_KIND_BADGES: Record<PdfKind, string> = {
  NOTES: "Apuntes",
  EXERCISES: "Ejercicios",
  EXAM: "Examen",
}

// Un PDF sin `kind` (un back anterior a #159, que no lo manda) es un apunte, igual que en el back.
export function kindOf(pdf: KindedPdf): PdfKind {
  return pdf.kind ?? "NOTES"
}

// El back sin `kind` da solo apuntes; un back sin el parámetro lo ignora y devuelve el catálogo entero.
// Filtrar también aquí evita que, mientras no esté desplegado, los apuntes se cuelen como exámenes.
export function onlyKind<T extends KindedPdf>(pdfs: readonly T[], kind: PdfKind): T[] {
  return pdfs.filter((pdf) => kindOf(pdf) === kind)
}

export function isPdfKind(value: unknown): value is PdfKind {
  return typeof value === "string" && (PDF_KINDS as readonly string[]).includes(value)
}

// Máximo de la convocatoria (el del back).
export const MAX_EXAM_SESSION_LENGTH = 60

// --- Curso académico («2024-2025») ---

const ACADEMIC_YEAR = /^(\d{4})-(\d{4})$/

// El mismo formato que valida el back: AAAA-AAAA con años consecutivos.
export function isAcademicYear(value: string): boolean {
  const match = ACADEMIC_YEAR.exec(value)
  return match !== null && Number(match[2]) === Number(match[1]) + 1
}

// «2024-2025» -> «Curso 2024-2025». Lo que no tiene el formato se deja tal cual (no debería llegar).
export function formatAcademicYear(value: string): string {
  return `Curso ${value}`
}

// --- Exámenes ---

export type ExamLike = KindedPdf & {
  name?: string | null
  academicYear?: string | null
  examSession?: string | null
  hasSolutions?: boolean | null
}

const collator = new Intl.Collator("es", { numeric: true, sensitivity: "base" })

export type ExamSessionGroup<T> = { session: string | null; exams: T[] }
export type ExamYearGroup<T> = { year: string | null; sessions: ExamSessionGroup<T>[] }

// Agrupa los exámenes por curso (el más reciente primero; «sin curso» al final) y, dentro, por convocatoria
// (por orden alfabético, «sin convocatoria» primero para que no quede perdida tras las demás). Dentro de cada
// grupo, por título. Los textos libres se comparan sin distinguir mayúsculas ni tildes.
export function groupExams<T extends ExamLike>(exams: readonly T[]): ExamYearGroup<T>[] {
  const byYear = new Map<string | null, Map<string | null, T[]>>()
  for (const exam of exams) {
    const year = exam.academicYear?.trim() || null
    const session = exam.examSession?.trim() || null
    const sessions = byYear.get(year) ?? new Map<string | null, T[]>()
    sessions.set(session, [...(sessions.get(session) ?? []), exam])
    byYear.set(year, sessions)
  }
  return [...byYear.entries()]
    .sort(([a], [b]) => (a === b ? 0 : a === null ? 1 : b === null ? -1 : collator.compare(b, a)))
    .map(([year, sessions]) => ({
      year,
      sessions: [...sessions.entries()]
        .sort(([a], [b]) => (a === b ? 0 : a === null ? -1 : b === null ? 1 : collator.compare(a, b)))
        .map(([session, list]) => ({
          session,
          exams: [...list].sort((a, b) => collator.compare(a.name ?? "", b.name ?? "")),
        })),
    }))
}

// «Ordinaria de enero · Con solución»: la línea de meta de una fila de examen. Con `year` también el curso.
export function examMeta(exam: ExamLike, options: { year?: boolean } = {}): string {
  return [
    options.year && exam.academicYear ? formatAcademicYear(exam.academicYear) : null,
    exam.examSession?.trim() || null,
    exam.hasSolutions ? "Con solución" : null,
  ]
    .filter((part): part is string => !!part)
    .join(" · ")
}

// Cuántos exámenes llevan solución (la cifra que se enseña en la ficha y en la página de exámenes).
export function countWithSolutions(exams: readonly ExamLike[]): number {
  return exams.filter((exam) => exam.hasSolutions).length
}
