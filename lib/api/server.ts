import "server-only";

import type { components } from "@/lib/api/schema";
import { sortUnits } from "@/lib/api/subjects";
import { API_URL } from "@/lib/env";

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
  return sortUnits((await fetchPublic<Schemas["SubjectUnitDto"][]>(`/public/subject/${id}/units`)) ?? []);
}

export async function getSubjectPdfs(id: number) {
  return (await fetchPublic<PublicPdf[]>(`/public/subject/${id}/pdfs`)) ?? [];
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

export async function getPublicPdfs() {
  return (await fetchPublic<PublicPdf[]>("/public/pdf/no-link")) ?? [];
}

// Plan de estudios completo (todos los años, también los vacíos), como `useCurriculum` sin filtros.
export async function getCurriculum(id: number) {
  return fetchPublic<Schemas["CurriculumDto"]>(`/public/degree/${id}/curriculum`);
}

// Hileras del feed (mismos endpoints y límites que los hooks de `use-pdfs` / `use-quizzes`).
export async function getRecentPdfs(limit: number) {
  return (await fetchPublic<PublicPdf[]>(`/public/pdf/recent?limit=${limit}`)) ?? [];
}

export async function getTopPdfs(limit: number) {
  return (await fetchPublic<PublicPdf[]>(`/public/pdf/top?limit=${limit}`)) ?? [];
}

export async function getTopRatedPdfs(limit: number) {
  return (await fetchPublic<PublicPdf[]>(`/public/pdf/top-rated?limit=${limit}`)) ?? [];
}

export async function getRecentQuizzes(limit: number) {
  return (await fetchPublic<PublicQuiz[]>(`/public/quiz/recent?limit=${limit}`)) ?? [];
}

export async function getTopQuizzes(limit: number) {
  return (await fetchPublic<PublicQuiz[]>(`/public/quiz/top?limit=${limit}`)) ?? [];
}

export async function getPublicQuizzes() {
  return (await fetchPublic<PublicQuiz[]>("/public/quiz")) ?? [];
}

// Un PDF o cuestionario por id, sacado de los listados públicos (que ya están en la caché de datos
// de Next: no suman peticiones). Es un apaño hasta que el backend tenga `GET /public/pdf/{id}` y
// `GET /public/quiz/{id}` (mathtexpedia-backend#158, #396): sirve para enriquecer (datos
// estructurados, imagen de vista previa), no para decidir si la página existe.
export async function findPublicPdf(id: number) {
  return (await getPublicPdfs()).find((pdf) => pdf.id === id) ?? null;
}

export async function findPublicQuiz(id: number) {
  return (await getPublicQuizzes()).find((quiz) => quiz.id === id) ?? null;
}
