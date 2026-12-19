import { z } from "zod"
import { isAcademicYear, MAX_EXAM_SESSION_LENGTH, PDF_KINDS, type PdfKind } from "./pdf-kind.ts"

// Campos de tipo de documento de los formularios del admin (#378): el tipo y, solo en un examen, curso,
// convocatoria y «con solución». Las mismas reglas que valida el back (si no, 400 sin cuerpo útil).
// Los campos son texto sin más: solo se validan si el documento es un examen (`examIssues`), porque con otro
// tipo no se ven y un error escondido bloquearía el envío.
export const academicYearSchema = z.string()
export const examSessionSchema = z.string()

export const kindSchema = z.enum(PDF_KINDS)

export type ExamValues = { academicYear: string; examSession: string; hasSolutions: boolean }

// Alta: el tipo y, si es examen, lo que se haya rellenado (lo vacío no se manda). Con otro tipo no se manda
// ningún dato de examen: el back da 400.
export function examCreatePayload(kind: PdfKind, exam: ExamValues) {
  if (kind !== "EXAM") return { kind }
  return {
    kind,
    academicYear: exam.academicYear.trim() || undefined,
    examSession: exam.examSession.trim() || undefined,
    hasSolutions: exam.hasSolutions,
  }
}

// Edición: lo omitido no cambia y una cadena vacía borra, así que en un examen se mandan siempre los tres
// (vaciar un campo lo borra). Si deja de ser examen basta con el tipo: el back borra sus datos.
export function examUpdatePayload(kind: PdfKind, exam: ExamValues) {
  if (kind !== "EXAM") return { kind }
  return { kind, academicYear: exam.academicYear.trim(), examSession: exam.examSession.trim(), hasSolutions: exam.hasSolutions }
}

export const ACADEMIC_YEAR_MESSAGE = "Formato AAAA-AAAA con años consecutivos, p. ej. 2024-2025"

// Errores de los datos de examen: solo si el tipo es EXAM. Cada uno con el campo al que pertenece.
export function examIssues(kind: PdfKind, exam: ExamValues): { field: "academicYear" | "examSession"; message: string }[] {
  if (kind !== "EXAM") return []
  const issues: { field: "academicYear" | "examSession"; message: string }[] = []
  const year = exam.academicYear.trim()
  if (year !== "" && !isAcademicYear(year)) issues.push({ field: "academicYear", message: ACADEMIC_YEAR_MESSAGE })
  if (exam.examSession.trim().length > MAX_EXAM_SESSION_LENGTH) {
    issues.push({ field: "examSession", message: `Máximo ${MAX_EXAM_SESSION_LENGTH} caracteres` })
  }
  return issues
}
