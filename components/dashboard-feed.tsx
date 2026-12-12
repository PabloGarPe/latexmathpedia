"use client";

import { useEffect, useMemo, useState } from "react";
import ContentCard from "@/components/content-card";
import { PdfFeedbackCard } from "@/components/pdf-feedback-card";
import { PageContainer } from "@/components/page-shell";
import PdfExplorer from "@/components/pdf-explorer";
import PdfRows from "@/components/pdf-rows";
import { StudyStreakCard } from "@/components/streak/streak-card";
import QuizExplorer from "@/components/quiz-explorer";
import QuizRows from "@/components/quiz-rows";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { PDF_ROW_LIMIT, usePdfs, useRecentPdfs, useTopPdfs, useTopRatedPdfs } from "@/hooks/api/use-pdfs";
import {
  QUIZ_ROW_LIMIT,
  usePublicQuizzes,
  useRecentQuizzes,
  useTopQuizzes,
} from "@/hooks/api/use-quizzes";
import type { BlogPostMeta } from "@/lib/content/posts";
import { toDisplayPdf, type ContentItem, type DisplayPdf } from "@/lib/content/types";
import type { QuizDto } from "@/lib/api/quizzes";

type TabKey = "pdf" | "quiz" | "blog";

const TAB_LABEL: Record<TabKey, string> = {
  pdf: "PDFs",
  quiz: "Cuestionarios",
  blog: "Blog",
};

function ContentGrid({
  items,
  isLoading,
  emptyMessage,
}: {
  items: ContentItem[];
  isLoading: boolean;
  emptyMessage: string;
}) {
  return (
    <>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {isLoading
          ? Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="animate-pulse bg-muted rounded-lg h-40"></div>
            ))
          : items.map((item) => (
              <ContentCard
                key={`${item.kind}-${item.kind === "blog" ? item.data.slug : item.data.id}`}
                item={item}
              />
            ))}
      </div>
      {!isLoading && items.length === 0 && (
        <div className="text-center py-8">
          <p className="text-gray-500">{emptyMessage}</p>
        </div>
      )}
    </>
  );
}

export function DashboardFeed({ posts }: { posts: BlogPostMeta[] }) {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<TabKey>("pdf");

  // Prioridad de carga, por pestaña: primero las hileras de arriba (Novedades / Lo más visto /
  // Mejor valorados / Los más hechos, ligeras y lo primero que ve el usuario); el catálogo completo, que
  // alimenta "Explorar todo", espera a que esas resuelvan para no competir por las
  // conexiones. Mismas claves que usan <PdfRows>/<QuizRows>, así que no se duplican
  // peticiones. Solo se pide lo de la pestaña activa.
  const pdfTab = activeTab === "pdf";
  const quizTab = activeTab === "quiz";

  const recentPdfs = useRecentPdfs(PDF_ROW_LIMIT, pdfTab);
  const topPdfs = useTopPdfs(PDF_ROW_LIMIT, pdfTab);
  const topRatedPdfs = useTopRatedPdfs(PDF_ROW_LIMIT, pdfTab);
  const pdfRowsSettled = !recentPdfs.isPending && !topPdfs.isPending && !topRatedPdfs.isPending;

  const recentQuizzes = useRecentQuizzes(QUIZ_ROW_LIMIT, quizTab);
  const topQuizzes = useTopQuizzes(QUIZ_ROW_LIMIT, quizTab);
  const quizRowsSettled = !recentQuizzes.isPending && !topQuizzes.isPending;

  // El catálogo de PDFs es público y solo trae metadatos; el contenido lo pide el visor con
  // sesión. isPending (no isLoading): mientras la query está diferida isLoading es false y la
  // rejilla enseñaría "sin resultados" en vez del esqueleto.
  const pdfsQuery = usePdfs(pdfTab && pdfRowsSettled);
  const pdfsLoading = pdfsQuery.isPending;

  // Mismo endpoint público que usa el catálogo de /cuestionarios, sin depender de auth.
  const quizzesQuery = usePublicQuizzes(quizTab && quizRowsSettled);
  const quizzesLoading = quizzesQuery.isPending;

  useEffect(() => {
    if (pdfsQuery.error) {
      toast.error("Error al cargar los PDFs.");
    }
    if (quizzesQuery.error) {
      toast.error("Error al cargar los cuestionarios.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfsQuery.error, quizzesQuery.error]);

  const allPdfs: DisplayPdf[] = useMemo(
    () => (pdfsQuery.data ?? []).map((pdf, index) => toDisplayPdf(pdf, index)),
    [pdfsQuery.data],
  );

  const allQuizzes: QuizDto[] = useMemo(() => quizzesQuery.data ?? [], [quizzesQuery.data]);

  // La búsqueda vive en el buscador global (Ctrl K); aquí solo quedan las hileras y "Explorar
  // todo", con los filtros propios de cada explorador.
  const blogItems: ContentItem[] = useMemo(
    () => posts.map((data) => ({ kind: "blog" as const, data })),
    [posts],
  );

  return (
    <PageContainer>
      {/* El <h1> de la portada (el visible, «PDFs», es el título de la pestaña activa). */}
      <h1 className="sr-only">MathTexpedia: apuntes de Informática y Matemáticas de la Universidad de Oviedo</h1>
      <PdfFeedbackCard />
      <StudyStreakCard variant="compact" />
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as TabKey)}>
        <div className="flex items-center justify-between mb-4 flex-wrap gap-4">
          <h2 className="text-2xl font-bold">{TAB_LABEL[activeTab]}</h2>
          <TabsList>
            <TabsTrigger value="pdf">PDFs</TabsTrigger>
            <TabsTrigger value="quiz">Cuestionarios</TabsTrigger>
            <TabsTrigger value="blog">Blog</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="pdf">
          <div className="mt-4 space-y-8">
            <PdfRows />
            <PdfExplorer
              pdfs={allPdfs}
              isLoading={pdfsLoading}
              emptyMessage="No se encontraron apuntes para esta categoría"
            />
          </div>
        </TabsContent>
        <TabsContent value="quiz">
          <div className="mt-4 space-y-8">
            <QuizRows />
            <QuizExplorer
              quizzes={allQuizzes}
              isLoading={quizzesLoading}
              emptyMessage="No se encontraron cuestionarios para esta categoría"
            />
          </div>
        </TabsContent>
        <TabsContent value="blog">
          <ContentGrid
            items={blogItems}
            isLoading={false}
            emptyMessage="No se encontraron artículos"
          />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}

export default DashboardFeed;
