import "server-only";

import type { components } from "@/lib/api/schema";
import { API_URL } from "@/lib/env";

// Lectura de los endpoints públicos desde Server Components, sitemap y generateMetadata.
// Sin token (son públicos) y con la caché de datos de Next: una petición al backend por
// recurso cada hora, no una por visita. Next deduplica los `fetch` iguales dentro de un mismo
// render, así que `generateMetadata` y la página comparten la petición.
// El cliente (hooks de TanStack Query + lib/api/*.ts) sigue usando `apiClient`; esto es solo para el servidor.

export const SERVER_REVALIDATE_SECONDS = 3600;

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
  return (await fetchPublic<Schemas["SubjectUnitDto"][]>(`/public/subject/${id}/units`)) ?? [];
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

export async function getPublicQuizzes() {
  return (await fetchPublic<PublicQuiz[]>("/public/quiz")) ?? [];
}
