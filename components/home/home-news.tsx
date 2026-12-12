"use client";

import { useMemo } from "react";
import { NewsList, SectionHeader } from "@/components/home/home-sections";
import { useAuth } from "@/contexts/auth-context";
import { useRecentSubscribedPdfs } from "@/hooks/api/use-pdfs";
import { useRecentSubscribedQuizzes } from "@/hooks/api/use-quizzes";
import { useMySubscriptions } from "@/hooks/api/use-subscriptions";
import { apuntesHref } from "@/lib/apuntes";
import { HOME_NEWS_LIMIT, mergeNews, pdfNews, quizNews, type HomeNewsItem } from "@/lib/home";

// «Novedades»: la lista general (la del servidor, que es la que ven los buscadores) o, con sesión y
// si hay algo, «Novedades de tus asignaturas». Mismas queries que usaban las hileras de antes.
export function HomeNews({ general, posts }: { general: HomeNewsItem[]; posts: HomeNewsItem[] }) {
  const { isAuthenticated } = useAuth();
  const subscriptions = useMySubscriptions();
  const recentPdfs = useRecentSubscribedPdfs();
  const recentQuizzes = useRecentSubscribedQuizzes();

  const personal = useMemo(() => {
    if (!isAuthenticated) return [];
    const names = new Set((subscriptions.data ?? []).map((s) => s.subject?.name).filter(Boolean));
    return mergeNews(
      [
        ...(recentPdfs.data ?? []).map(pdfNews),
        ...(recentQuizzes.data ?? []).map(quizNews),
        ...posts.filter((post) => post.subject && names.has(post.subject)),
      ],
      HOME_NEWS_LIMIT,
    );
  }, [isAuthenticated, subscriptions.data, recentPdfs.data, recentQuizzes.data, posts]);

  const mine = personal.length > 0;
  return (
    <div className="flex flex-col gap-3">
      <SectionHeader
        title={mine ? "Novedades de tus asignaturas" : "Novedades"}
        href={apuntesHref({ vista: "lista" })}
      />
      <NewsList items={mine ? personal : general} ariaLabel={mine ? "Novedades de tus asignaturas" : "Novedades"} />
    </div>
  );
}
