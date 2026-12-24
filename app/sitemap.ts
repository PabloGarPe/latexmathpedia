import type { MetadataRoute } from "next";
import {
  getPublicCheatsheets,
  getPublicDegrees,
  getPublicPdfs,
  getPublicQuizzes,
  getPublicSubjects,
} from "@/lib/api/server";
import { getAllBlogPosts } from "@/lib/content/posts";
import { SITE_URL } from "@/lib/env";
import { toolHref, TOOLS } from "@/lib/tools/registry";

// Se regenera como mucho cada hora (menos si bajan los `fetch` de lib/api/server.ts, que caducan
// a los 10 min): una petición por listado al backend, no una por rastreo.
export const revalidate = 3600;

// Páginas públicas con contenido propio, en lista explícita (no se recorre `app/`). Nada de
// perfil, admin, auth, notificaciones, facturación ni intentos: son privadas y van con noindex.
// Sin `lastModified` en las fijas: una fecha inventada (la del build) es peor que ninguna.
const STATIC_PATHS: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/asignaturas", priority: 0.9 },
  { path: "/apuntes", priority: 0.9 },
  { path: "/grados", priority: 0.8 },
  { path: "/herramientas", priority: 0.8 },
  { path: "/cuestionarios", priority: 0.8 },
  { path: "/blog", priority: 0.8 },
  { path: "/blog/curiosidades", priority: 0.7 },
  { path: "/blog/apuntes", priority: 0.7 },
  { path: "/blog/ejercicios", priority: 0.7 },
  { path: "/preguntas-frecuentes", priority: 0.5 },
  { path: "/sobre-nosotros", priority: 0.4 },
  { path: "/contacto", priority: 0.4 },
  { path: "/legal/privacidad", priority: 0.2 },
  { path: "/legal/cookies", priority: 0.2 },
  { path: "/legal/terminos", priority: 0.2 },
];

const url = (path: string) => (path === "/" ? SITE_URL : `${SITE_URL}${path}`);

// Si el backend falla, el sitemap sale igualmente con lo que haya (como mínimo, las páginas fijas).
async function safe<T>(label: string, load: () => Promise<T[]>): Promise<T[]> {
  try {
    return await load();
  } catch (error) {
    console.warn(`sitemap: no se pudieron cargar ${label}`, error);
    return [];
  }
}

// Fecha válida o `undefined`: un `lastModified` roto invalidaría todo el XML.
function toDate(value?: string): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

// Un fichero de sitemap admite 50.000 URLs. Hoy hay unas 300; si se acercara habría que partirlo
// con `generateSitemaps` (ver docs de Next).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [subjects, degrees, pdfs, exercises, exams, cheatsheets, quizzes] = await Promise.all([
    safe("las asignaturas", getPublicSubjects),
    safe("los grados", getPublicDegrees),
    safe("los PDFs", () => getPublicPdfs()),
    safe("los ejercicios resueltos", () => getPublicPdfs("EXERCISES")),
    safe("los exámenes", () => getPublicPdfs("EXAM")),
    safe("las chuletas", () => getPublicCheatsheets()),
    safe("los cuestionarios", getPublicQuizzes),
  ]);

  const entries: MetadataRoute.Sitemap = STATIC_PATHS.map(({ path, priority }) => ({
    url: url(path),
    priority,
  }));

  for (const post of getAllBlogPosts()) {
    entries.push({ url: url(`/blog/${post.slug}`), lastModified: toDate(post.updated ?? post.date), priority: 0.7 });
  }
  for (const tool of TOOLS) {
    entries.push({ url: url(toolHref(tool.slug)), lastModified: toDate(tool.updated), priority: 0.7 });
  }
  for (const degree of degrees) {
    if (degree.id != null) entries.push({ url: url(`/grados/${degree.id}`), priority: 0.7 });
  }
  for (const subject of subjects) {
    if (subject.id != null) entries.push({ url: url(`/asignaturas/${subject.id}`), priority: 0.8 });
  }
  // Ejercicios resueltos y exámenes (#378) tienen su ficha como los apuntes, y cada asignatura con exámenes,
  // la página «Exámenes resueltos de …».
  const examSubjects = new Set(exams.flatMap((exam) => (exam.subject?.id != null ? [exam.subject.id] : [])));
  for (const subjectId of examSubjects) {
    entries.push({ url: url(`/asignaturas/${subjectId}/examenes`), priority: 0.7 });
  }
  for (const pdf of [...pdfs, ...exercises, ...exams]) {
    if (pdf.id != null) {
      entries.push({ url: url(`/apuntes/${pdf.id}`), lastModified: toDate(pdf.lastTimeEdited), priority: 0.6 });
    }
  }
  // Chuletas (#379): cada una con su ficha (las PUBLIC, además, con todo el contenido).
  for (const cheatsheet of cheatsheets) {
    if (cheatsheet.id != null) {
      entries.push({ url: url(`/chuletas/${cheatsheet.id}`), lastModified: toDate(cheatsheet.lastTimeEdited), priority: 0.6 });
    }
  }
  for (const quiz of quizzes) {
    if (quiz.id != null) {
      entries.push({ url: url(`/cuestionarios/${quiz.id}`), lastModified: toDate(quiz.lastTimeEdited), priority: 0.6 });
    }
  }

  return entries;
}
