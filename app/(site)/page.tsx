import type { Metadata } from "next";
import { HomeDegrees } from "@/components/home/home-degrees";
import { HomeHero } from "@/components/home/home-hero";
import { HomeNews } from "@/components/home/home-news";
import { HomeEntry } from "@/components/home/home-personal";
import { BlogSection, CatalogLinks, SectionHeader, ToolsSection, TopList } from "@/components/home/home-sections";
import { JsonLd } from "@/components/seo/json-ld";
import {
  getPublicDegrees,
  getPublicPdfs,
  getPublicQuizzes,
  getPublicSubjects,
  getRecentPdfs,
  getRecentQuizzes,
  getTopPdfs,
} from "@/lib/api/server";
import { apuntesHref } from "@/lib/apuntes";
import { getAllBlogPosts } from "@/lib/content/posts";
import {
  blogItems,
  buildHomeDegrees,
  HOME_BLOG_LIMIT,
  HOME_NEWS_LIMIT,
  HOME_PERSONAL_POSTS,
  HOME_TOP_LIMIT,
  mergeNews,
  pdfNews,
  postNews,
  quizNews,
  subjectStats,
  topItems,
} from "@/lib/home";
import { siteJsonLd } from "@/lib/seo/json-ld";
import {
  HOME_FEATURED_TOOLS,
  TOOL_CATEGORY_LABELS,
  TOOLS,
  toolShortTitle,
  type ToolCategory,
} from "@/lib/tools/registry";

// Título y descripción de la portada vienen del layout raíz; aquí solo el canonical propio.
export const metadata: Metadata = { alternates: { canonical: "/" } };

// Se renderiza en cada petición (el HTML lleva las asignaturas y las novedades reales), pero los
// datos salen de la caché de `fetch` de lib/api/server.ts: el backend no recibe una petición por
// visita. Con una página estática, `next build` necesitaría el backend, y si fallaba quedaba la
// portada vacía en la caché.
export const dynamic = "force-dynamic";

// Si el backend falla, la portada sale igualmente (sin los bloques que dependen de ese dato) en
// vez de dar un 500: es la puerta de entrada del sitio.
const orEmpty = <T,>(request: Promise<T[]>) => request.catch((): T[] => []);

// La portada es el punto de entrada por grado → curso → asignatura (#348); el catálogo completo
// vive en /apuntes (#410). El servidor calcula aquí recuentos y bloques y al componente cliente
// solo le llegan ya reducidos (no los catálogos enteros). Lo que depende de la sesión se pide en
// el cliente: el servidor pinta la versión sin sesión.
export default async function HomePage() {
  const posts = getAllBlogPosts();
  const [subjects, degrees, pdfs, quizzes, recentPdfs, recentQuizzes, topPdfs] = await Promise.all([
    orEmpty(getPublicSubjects()),
    orEmpty(getPublicDegrees()),
    orEmpty(getPublicPdfs()),
    orEmpty(getPublicQuizzes()),
    orEmpty(getRecentPdfs(HOME_NEWS_LIMIT)),
    orEmpty(getRecentQuizzes(HOME_NEWS_LIMIT)),
    orEmpty(getTopPdfs(HOME_TOP_LIMIT)),
  ]);

  const stats = subjectStats(pdfs, quizzes);
  const news = mergeNews(
    [...recentPdfs.map(pdfNews), ...recentQuizzes.map(quizNews), ...posts.map(postNews)],
    HOME_NEWS_LIMIT,
  );
  const top = topItems(topPdfs, HOME_TOP_LIMIT);
  const counts = { subjects: subjects.length, pdfs: pdfs.length, quizzes: quizzes.length, posts: posts.length };
  const subjectNameById: Record<number, string> = Object.fromEntries(
    subjects.flatMap((subject) => (subject.id != null && subject.name ? [[subject.id, subject.name]] : [])),
  );

  // A los componentes cliente solo llega lo mínimo de cada herramienta, no el registro (#463).
  const homeTools = TOOLS.map((tool) => ({
    slug: tool.slug,
    title: toolShortTitle(tool.title),
    category: tool.category,
    subjectIds: tool.subjectIds,
  }));
  const toolAreas = (Object.keys(TOOL_CATEGORY_LABELS) as ToolCategory[]).flatMap((category) => {
    const count = TOOLS.filter((tool) => tool.category === category).length;
    return count > 0 ? [{ category, label: TOOL_CATEGORY_LABELS[category], count }] : [];
  });

  return (
    <>
      <JsonLd data={siteJsonLd()} />
      <div className="mx-auto flex w-full max-w-280 flex-col gap-9 px-4 pt-6 pb-12 md:gap-14 md:px-8 md:pt-10 md:pb-18">
        <HomeEntry
          stats={stats}
          anon={
            <>
              <HomeHero counts={counts} />
              <HomeDegrees degrees={buildHomeDegrees(degrees, subjects, stats)} />
            </>
          }
        />

        <section aria-label="Novedades y lo más visto" className="grid gap-8 md:grid-cols-[repeat(auto-fit,minmax(320px,1fr))]">
          <HomeNews general={news} posts={posts.slice(0, HOME_PERSONAL_POSTS).map(postNews)} />
          {top.length > 0 && (
            <div className="flex flex-col gap-3">
              <SectionHeader title="Lo más visto" href={apuntesHref({ vista: "lista", orden: "popular" })} />
              <TopList items={top} />
            </div>
          )}
        </section>

        <ToolsSection
          tools={homeTools}
          featured={[...HOME_FEATURED_TOOLS]}
          areas={toolAreas}
          total={TOOLS.length}
          subjectNameById={subjectNameById}
        />
        <BlogSection items={blogItems(posts, subjects, HOME_BLOG_LIMIT)} total={posts.length} />
        <CatalogLinks counts={counts} />
      </div>
    </>
  );
}
