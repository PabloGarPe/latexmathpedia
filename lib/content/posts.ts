import fs from "fs";
import path from "path";
import matter from "gray-matter";

// Server-only: usa `fs`/`path`, así que solo se puede importar desde Server Components
// (p.ej. app/(site)/blog/page.tsx, app/(site)/page.tsx), nunca desde un "use client".

export type BlogPostMeta = {
  slug: string;
  title: string;
  description: string;
  date: string;
  // Última revisión de fondo (frontmatter `updated`); sin él, el post no se ha tocado desde `date`.
  updated?: string;
  estimatedReadTime: string;
  tags: string[];
  // Palabras clave solo para el buscador (frontmatter `keywords`, #365): abreviaturas, variantes… No se pintan.
  keywords: string[];
  // Nombre exacto de la asignatura del catálogo (frontmatter `subject`); sin él, post general.
  subject?: string;
  // Serie a la que pertenece (frontmatter `series`, `seriesTitle` y `part`, que ordena las partes).
  series?: { id: string; title: string; part: number };
};

// Los posts no cambian con el servidor en marcha, y la portada (renderizada en cada petición) los
// lista siempre: en producción se leen del disco una sola vez. En desarrollo, siempre frescos.
let cachedPosts: BlogPostMeta[] | undefined;

export function getAllBlogPosts(): BlogPostMeta[] {
  if (process.env.NODE_ENV !== "production") return readAllBlogPosts();
  return (cachedPosts ??= readAllBlogPosts());
}

function readAllBlogPosts(): BlogPostMeta[] {
  const postsDir = path.join(process.cwd(), "content/posts");
  const filenames = fs.readdirSync(postsDir);

  const posts = filenames.map((file): BlogPostMeta => {
    const slug = file.replace(/\.mdx?$/, "");
    const filePath = path.join(postsDir, file);
    const fileContent = fs.readFileSync(filePath, "utf-8");
    const { data, content } = matter(fileContent);

    // Calcular tiempo estimado de lectura (promedio 200 palabras/minuto)
    const wordCount = content.split(/\s+/).length;
    const estimatedReadTime = `${Math.ceil(wordCount / 80)} min`;

    return {
      slug,
      title: data.title as string,
      description: (data.description as string) || "",
      date: data.date as string,
      ...(typeof data.updated === "string" && { updated: data.updated }),
      estimatedReadTime,
      tags: (data.tags as string[]) || [],
      keywords: Array.isArray(data.keywords) ? data.keywords.filter((keyword): keyword is string => typeof keyword === "string") : [],
      ...(typeof data.subject === "string" && { subject: data.subject }),
      ...(typeof data.series === "string" && {
        series: {
          id: data.series,
          title: typeof data.seriesTitle === "string" ? data.seriesTitle : data.series,
          part: Number(data.part) || 0,
        },
      }),
    };
  });

  return posts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}
