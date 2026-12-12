import type { Metadata } from "next";
import { DashboardFeed } from "@/components/dashboard-feed";
import { ServerHydration } from "@/components/providers/server-hydration";
import { getPublicPdfs, getRecentPdfs, getTopPdfs, getTopRatedPdfs } from "@/lib/api/server";
import { getAllBlogPosts } from "@/lib/content/posts";
import { PDF_ROW_LIMIT } from "@/lib/feed";
import { queryKeys } from "@/lib/query/keys";
import { prefetchQueries } from "@/lib/query/server";
import { JsonLd } from "@/components/seo/json-ld"
import { siteJsonLd } from "@/lib/seo/json-ld";

// Título y descripción de la portada vienen del layout raíz; aquí solo el canonical propio.
export const metadata: Metadata = { alternates: { canonical: "/" } };

// Se renderiza en cada petición (el HTML lleva los PDFs reales), pero los datos salen de la caché de
// `fetch` de lib/api/server.ts: el backend no recibe una petición por visita. Con una página
// estática, `next build` necesitaría el backend, y si fallaba quedaba la portada vacía en la caché.
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const posts = getAllBlogPosts();

  // Pestaña PDFs (la de entrada): las tres hileras y el catálogo de "Explorar todo". Lo que
  // depende de la sesión (novedades de mis asignaturas, "¿te sirvieron?") se pide en el cliente.
  const state = await prefetchQueries([
    [queryKeys.pdfs.recent(PDF_ROW_LIMIT), () => getRecentPdfs(PDF_ROW_LIMIT)],
    [queryKeys.pdfs.top(PDF_ROW_LIMIT), () => getTopPdfs(PDF_ROW_LIMIT)],
    [queryKeys.pdfs.topRated(PDF_ROW_LIMIT), () => getTopRatedPdfs(PDF_ROW_LIMIT)],
    [queryKeys.pdfs.all(), getPublicPdfs],
  ]);

  return (
    <>
      <JsonLd data={siteJsonLd()} />
      <ServerHydration state={state}>
        <DashboardFeed posts={posts} />
      </ServerHydration>
    </>
  );
}
