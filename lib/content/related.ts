import type { BlogPostMeta } from "@/lib/content/posts";

// Enlazado interno entre asignaturas, posts, PDFs y cuestionarios (#377). Los posts guardan el
// nombre de su asignatura en el frontmatter (`subject`), sin id: se enlazan por nombre.

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();

export function sameSubjectName(a: string | null | undefined, b: string | null | undefined) {
  return !!a && !!b && normalize(a) === normalize(b);
}

// Posts de una asignatura (más recientes primero, que es como llegan), sin el actual.
export function postsOfSubject(posts: BlogPostMeta[], subjectName: string | null | undefined, excludeSlug?: string) {
  return posts.filter((post) => post.slug !== excludeSlug && sameSubjectName(post.subject, subjectName));
}
