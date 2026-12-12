import type { PublicDegree, PublicPdf, PublicQuiz, PublicSubject } from "@/lib/api/server";
import type { BlogPostMeta } from "@/lib/content/posts";
import { formatSemesterLong } from "@/lib/degrees";

// Lógica pura de la portada (#348): se ejecuta en el servidor y deja los datos ya reducidos
// (recuentos por asignatura, 6 novedades, top 5), de modo que el componente cliente no recibe los
// catálogos enteros.

export type HomeSubject = {
  id: number;
  name: string;
  semester: number | null;
  pdfs: number;
  quizzes: number;
};

export type HomeCourse = { year: number; subjects: HomeSubject[] };

export type HomeDegree = { id: number; name: string; courses: HomeCourse[] };

export type HomeNewsItem = {
  kind: "pdf" | "quiz" | "post";
  key: string;
  href: string;
  title: string;
  subject?: string;
  // ISO con hora (PDF, cuestionario) o día del calendario (post).
  date: string;
};

export type HomeTopItem = { id: number; title: string; subject?: string; views: number };

export type HomeBlogItem = {
  slug: string;
  title: string;
  description: string;
  subject?: string;
  subjectId?: number;
};

// Apuntes y cuestionarios por asignatura (id -> [apuntes, cuestionarios]), para "Mis asignaturas".
export type HomeSubjectStats = Record<number, [pdfs: number, quizzes: number]>;

export const HOME_NEWS_LIMIT = 6;
export const HOME_TOP_LIMIT = 5;
export const HOME_BLOG_LIMIT = 3;
// Novedades de las asignaturas del usuario: artículos que se mezclan con apuntes y cuestionarios.
export const HOME_PERSONAL_POSTS = 12;

// "Grado en Matemáticas" -> "Matemáticas". El nombre completo está en el plan de estudios.
export function degreeShortName(name: string): string {
  return name.replace(/^Grado en\s+/i, "").trim() || name;
}

// "1 apunte" / "5 apuntes · 2 tests"; los tests solo se nombran si los hay.
export function countsLabel(pdfs: number, quizzes: number): string {
  const parts = [`${pdfs} ${pdfs === 1 ? "apunte" : "apuntes"}`];
  if (quizzes > 0) parts.push(`${quizzes} ${quizzes === 1 ? "test" : "tests"}`);
  return parts.join(" · ");
}

export function subjectMeta(subject: Pick<HomeSubject, "semester" | "pdfs" | "quizzes">): string {
  return `${formatSemesterLong(subject.semester)} · ${countsLabel(subject.pdfs, subject.quizzes)}`;
}

export function subjectStats(pdfs: PublicPdf[], quizzes: PublicQuiz[]): HomeSubjectStats {
  const stats: HomeSubjectStats = {};
  for (const pdf of pdfs) {
    const id = pdf.subject?.id;
    if (id == null) continue;
    (stats[id] ??= [0, 0])[0] += 1;
  }
  for (const quiz of quizzes) {
    const id = quiz.subject?.id;
    if (id == null) continue;
    (stats[id] ??= [0, 0])[1] += 1;
  }
  return stats;
}

// Todos los grados, con todos sus cursos (también los vacíos) y las asignaturas colocadas en cada
// uno. Dentro de un curso: anuales, 1.er y 2.º cuatrimestre, y por nombre.
export function buildHomeDegrees(
  degrees: PublicDegree[],
  subjects: PublicSubject[],
  stats: HomeSubjectStats,
): HomeDegree[] {
  const built = degrees
    .filter((degree): degree is PublicDegree & { id: number; name: string } => degree.id != null && !!degree.name)
    .map((degree) => {
      const years = Math.max(0, degree.years ?? 0);
      const courses: HomeCourse[] = Array.from({ length: years }, (_, index) => ({ year: index + 1, subjects: [] }));
      for (const subject of subjects) {
        if (subject.id == null || !subject.name) continue;
        for (const placement of subject.placements ?? []) {
          if (placement.degreeId !== degree.id || placement.year == null) continue;
          const course = courses[placement.year - 1];
          if (!course) continue;
          const [pdfs, quizzes] = stats[subject.id] ?? [0, 0];
          course.subjects.push({
            id: subject.id,
            name: subject.name,
            semester: placement.semester === 1 || placement.semester === 2 ? placement.semester : null,
            pdfs,
            quizzes,
          });
        }
      }
      for (const course of courses) {
        course.subjects.sort(
          (a, b) => (a.semester ?? 0) - (b.semester ?? 0) || a.name.localeCompare(b.name, "es"),
        );
      }
      return { id: degree.id, name: degree.name, courses };
    });
  // El grado preseleccionado va el primero de las píldoras; el resto, en el orden del backend.
  const first = defaultDegreeId(built);
  return [...built.filter((d) => d.id === first), ...built.filter((d) => d.id !== first)];
}

// Grado preseleccionado: Matemáticas (el grado "puro", no los PCEO) o, si no está, el primero.
export function defaultDegreeId(degrees: HomeDegree[]): number | undefined {
  const maths = degrees.find((degree) => /^(grado en )?matem[aá]ticas$/i.test(degree.name.trim()));
  return (maths ?? degrees[0])?.id;
}

const time = (iso: string) => {
  const value = Date.parse(iso);
  return Number.isNaN(value) ? 0 : value;
};

export function pdfNews(pdf: PublicPdf): HomeNewsItem | null {
  if (pdf.id == null || !pdf.name) return null;
  return {
    kind: "pdf",
    key: `pdf-${pdf.id}`,
    href: `/apuntes/${pdf.id}`,
    title: pdf.name,
    subject: pdf.subject?.name,
    date: pdf.lastTimeEdited ?? "",
  };
}

export function quizNews(quiz: PublicQuiz): HomeNewsItem | null {
  if (quiz.id == null || !quiz.name) return null;
  return {
    kind: "quiz",
    key: `quiz-${quiz.id}`,
    href: `/cuestionarios/${quiz.id}`,
    title: quiz.name,
    subject: quiz.subject?.name,
    date: quiz.lastTimeEdited ?? "",
  };
}

export function postNews(post: BlogPostMeta): HomeNewsItem {
  return {
    kind: "post",
    key: `post-${post.slug}`,
    href: `/blog/${post.slug}`,
    title: post.title,
    subject: post.subject,
    date: post.date,
  };
}

// Mezcla de tipos, de más reciente a más antiguo.
export function mergeNews(items: (HomeNewsItem | null)[], limit: number): HomeNewsItem[] {
  return items
    .filter((item): item is HomeNewsItem => item != null && item.date !== "")
    .sort((a, b) => time(b.date) - time(a.date))
    .slice(0, limit);
}

export function topItems(pdfs: PublicPdf[], limit: number): HomeTopItem[] {
  return pdfs
    .filter((pdf) => pdf.id != null && !!pdf.name)
    .slice(0, limit)
    .map((pdf) => ({ id: pdf.id as number, title: pdf.name as string, subject: pdf.subject?.name, views: pdf.viewCount ?? 0 }));
}

export function blogItems(posts: BlogPostMeta[], subjects: PublicSubject[], limit: number): HomeBlogItem[] {
  const idByName = new Map(subjects.map((subject) => [subject.name, subject.id]));
  return posts.slice(0, limit).map((post) => ({
    slug: post.slug,
    title: post.title,
    description: post.description,
    subject: post.subject,
    subjectId: post.subject ? (idByName.get(post.subject) ?? undefined) : undefined,
  }));
}

// Herramientas que llegarán con #380: de momento tarjetas sin enlace con "próximamente".
export const HOME_TOOLS: { title: string; description: string; subject?: string }[] = [
  {
    title: "Distribuciones",
    description: "Binomial, Poisson, Normal: probabilidades y cuantiles.",
    subject: "Probabilidad y Estadística",
  },
  { title: "Editor de LaTeX", description: "Escribe fórmulas y míralas renderizadas al momento." },
  {
    title: "Simulador de autómatas",
    description: "AFD y AFN paso a paso, con cadenas de prueba.",
    subject: "Autómatas y Matemáticas Discretas",
  },
  {
    title: "Métodos numéricos",
    description: "Bisección, Newton y sistemas lineales con cada iteración.",
    subject: "Métodos Numéricos",
  },
];
