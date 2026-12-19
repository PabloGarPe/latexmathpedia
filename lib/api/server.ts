import "server-only";

import type { components } from "@/lib/api/schema";
import { sortUnits } from "@/lib/api/subjects";
import { API_URL } from "@/lib/env";
import { onlyKind, type PdfKind } from "@/lib/pdf-kind";

// Lectura de los endpoints públicos desde Server Components, sitemap y generateMetadata.
// Sin token (son públicos) y con la caché de datos de Next: una petición al backend por
// recurso cada hora, no una por visita. Next deduplica los `fetch` iguales dentro de un mismo
// render, así que `generateMetadata` y la página comparten la petición.
// El cliente (hooks de TanStack Query + lib/api/*.ts) sigue usando `apiClient`; esto es solo para el servidor.

// 10 min: lo bastante poco para que una edición del admin se vea pronto en el HTML del servidor,
// lo bastante para que el backend reciba una petición por recurso cada 10 min y no una por visita.
export const SERVER_REVALIDATE_SECONDS = 600;

type Schemas = components["schemas"];
export type PublicSubject = Schemas["SubjectDetailDto"];
export type PublicDegree = Schemas["DegreeDto"];
export type PublicPdf = Schemas["PDFDto"];
export type PublicQuiz = Schemas["QuizDto"];
export type PublicCheatsheet = Schemas["CheatSheetDto"];
export type PublicQuizDetail = Schemas["QuizDetailDto"];

// null si el recurso no existe (404), para poder llamar a notFound(). Cualquier otro fallo
// (backend caído, 5xx) lanza: así Next no cachea una página de error como si fuera definitiva.
async function fetchPublic<T>(path: string): Promise<T | null> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: SERVER_REVALIDATE_SECONDS },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GET ${path} respondió ${response.status}`);
  return (await response.json()) as T;
}

// Un id de la URL solo vale si es un entero positivo: evita pedir `/public/subject/abc`.
export function parseId(raw: string): number | null {
  return /^\d+$/.test(raw) && Number(raw) > 0 && Number.isSafeInteger(Number(raw)) ? Number(raw) : null;
}

export async function getSubject(id: number) {
  return fetchPublic<PublicSubject>(`/public/subject/${id}`);
}

export async function getSubjectUnits(id: number) {
  // Mismo orden que `getSubjectUnits` del cliente: la caché hidratada ha de ser idéntica.
  return sortUnits((await fetchPublic<Schemas["SubjectUnitDetailDto"][]>(`/public/subject/${id}/units`)) ?? []);
}

// Documentos de un tipo (#378): lo mismo que `getSubjectPdfs` del cliente (sin `kind` para los apuntes y con el
// filtro por si el back no distingue tipos), para que la caché hidratada sea idéntica.
export async function getSubjectPdfs(id: number, kind: PdfKind = "NOTES") {
  const query = kind === "NOTES" ? "" : `?kind=${kind}`;
  return onlyKind((await fetchPublic<PublicPdf[]>(`/public/subject/${id}/pdfs${query}`)) ?? [], kind);
}

// Temas en los que está una herramienta (#441), ordenados por asignatura y posición; vacío si no está en
// ninguno (o si el back aún no tiene el endpoint: la ficha sigue como antes).
export async function getToolUnits(slug: string) {
  return (await fetchPublic<Schemas["ToolUnitDto"][]>(`/public/tools/${encodeURIComponent(slug)}/units`)) ?? [];
}

// Ruta de estudio pública (#391), la misma que `useStudyPath`; null si la asignatura no existe.
export async function getStudyPath(id: number) {
  return fetchPublic<Schemas["StudyPathDto"]>(`/public/subject/${id}/study-path`);
}

export async function getPdf(id: number) {
  return fetchPublic<PublicPdf>(`/public/pdf/${id}`);
}

// Ficha pública de un cuestionario (metadatos y nº de preguntas, sin preguntas ni respuestas). 404 si no
// existe o está oculto (también para el admin: en el cliente lo ve desde el editor de `/admin`).
export async function getQuiz(id: number) {
  return fetchPublic<PublicQuizDetail>(`/public/quiz/${id}`);
}

// Ficha pública de una chuleta (metadatos e índice, sin contenido; #379). 404 si no existe o está oculta.
export async function getCheatsheet(id: number) {
  return fetchPublic<PublicCheatsheet>(`/public/cheatsheet/${id}`);
}

// Chuleta entera sin sesión: solo la sirve el back si es PUBLIC (401 si no). null si no se puede leer así.
export async function getCheatsheetContent(id: number) {
  const response = await fetch(`${API_URL}/public/cheatsheet/${id}/content`, {
    headers: { Accept: "application/json" },
    next: { revalidate: SERVER_REVALIDATE_SECONDS },
  });
  return response.ok ? ((await response.json()) as PublicCheatsheet) : null;
}

// Chuletas visibles, de una asignatura o (sin id) todas. Un back anterior a #160 da 404: sin chuletas.
export async function getPublicCheatsheets(subjectId?: number) {
  const query = subjectId != null ? `?subjectId=${subjectId}` : "";
  return (await fetchPublic<PublicCheatsheet[]>(`/public/cheatsheet${query}`)) ?? [];
}

export async function getDegree(id: number) {
  return fetchPublic<PublicDegree>(`/public/degree/${id}`);
}

export async function getPublicSubjects() {
  return (await fetchPublic<PublicSubject[]>("/public/subject")) ?? [];
}

export async function getPublicDegrees() {
  return (await fetchPublic<PublicDegree[]>("/public/degree")) ?? [];
}

// Catálogo de un tipo (#378): sin `kind` el back da solo apuntes (misma URL de siempre); el filtro por si no
// distingue tipos y devuelve todo.
export async function getPublicPdfs(kind: PdfKind = "NOTES") {
  const query = kind === "NOTES" ? "" : `?kind=${kind}`;
  return onlyKind((await fetchPublic<PublicPdf[]>(`/public/pdf/no-link${query}`)) ?? [], kind);
}

// Plan de estudios completo (todos los años, también los vacíos), como `useCurriculum` sin filtros.
export async function getCurriculum(id: number) {
  return fetchPublic<Schemas["CurriculumDto"]>(`/public/degree/${id}/curriculum`);
}

// Novedades y lo más visto de la portada (los mismos endpoints que los hooks de `use-pdfs` / `use-quizzes`).
export async function getRecentPdfs(limit: number) {
  return (await fetchPublic<PublicPdf[]>(`/public/pdf/recent?limit=${limit}`)) ?? [];
}

export async function getTopPdfs(limit: number) {
  return (await fetchPublic<PublicPdf[]>(`/public/pdf/top?limit=${limit}`)) ?? [];
}

export async function getRecentQuizzes(limit: number) {
  return (await fetchPublic<PublicQuiz[]>(`/public/quiz/recent?limit=${limit}`)) ?? [];
}

export async function getPublicQuizzes() {
  return (await fetchPublic<PublicQuiz[]>("/public/quiz")) ?? [];
}
