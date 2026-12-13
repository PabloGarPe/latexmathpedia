"use client";

import { useMemo, type ReactNode } from "react";
import Link from "next/link";
import { HomeLeagueCard } from "@/components/league/home-league-card";
import { PdfFeedbackCard } from "@/components/pdf-feedback-card";
import { RouteProgressLine } from "@/components/subjects/study-path";
import { StudyStreakCard } from "@/components/streak/streak-card";
import { useAuth } from "@/contexts/auth-context";
import { useMyTopPdfs, useRecentSubscribedPdfs } from "@/hooks/api/use-pdfs";
import { useMe } from "@/hooks/api/use-profile";
import { useMyAttempts, usePublicQuizzes, useRecentSubscribedQuizzes } from "@/hooks/api/use-quizzes";
import { useMySubscriptions } from "@/hooks/api/use-subscriptions";
import { useMyRoutes } from "@/hooks/api/use-study-path";
import { formatYearLong } from "@/lib/degrees";
import { countsLabel, type HomeSubjectStats } from "@/lib/home";
import { formatScore } from "@/lib/quiz-score";
import { routesInProgress } from "@/lib/study-path";
import { getSubjectTheme } from "@/lib/subject-theme";
import { cn } from "@/lib/utils";

const CONTINUE_LIMIT = 3;
const NEW_DAYS = 7;

const CARD = "flex flex-col gap-1.5 rounded-xl border p-3.5 hover:bg-muted/50";

// Con sesión la portada cambia de cabecera (#348): saludo, "Sigue donde lo dejaste" y "Mis
// asignaturas". Lo que depende de la sesión se pide aquí, en el cliente; el servidor solo pinta la
// versión sin sesión. Sin sesión pinta lo que recibe en `anon` (la cabecera y el plan por cursos).
export function HomeEntry({ anon, stats }: { anon: ReactNode; stats: HomeSubjectStats }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <>{anon}</>;
  return (
    <>
      <div className="flex flex-col gap-5">
        <Greeting />
        <PdfFeedbackCard />
        <div className="mb-6 flex flex-col gap-3">
          <StudyStreakCard variant="compact" className="mb-0" />
          <HomeLeagueCard />
        </div>
      </div>
      <RouteSection />
      <ContinueSection />
      <MySubjects stats={stats} />
    </>
  );
}

function Greeting() {
  const { displayName } = useAuth();
  const me = useMe();
  const name = me.data?.username || displayName;
  const degree = me.data?.degree;
  const year = me.data?.currentYear;

  return (
    <section className="flex flex-col gap-1.5">
      <h1 className="text-[28px] font-bold tracking-tight md:text-[32px]">Hola de nuevo{name ? `, ${name}` : ""}</h1>
      {degree?.name ? (
        <p className="text-[15px] text-muted-foreground">
          {degree.name}
          {year != null && ` · ${formatYearLong(year)}`} ·{" "}
          <Link href="/perfil" className="underline underline-offset-4 hover:text-foreground">
            cambiar
          </Link>
        </p>
      ) : (
        me.isSuccess && (
          <Link href="/grados" className={cn(CARD, "mt-3 max-w-md")}>
            <span className="font-semibold">Elige tu grado y curso</span>
            <span className="text-[13px] text-muted-foreground">
              Verás tu plan de estudios y podrás suscribirte a tus asignaturas de un golpe.
            </span>
          </Link>
        )
      )}
    </section>
  );
}

// «Sigue tu ruta» (#391): hasta tres asignaturas suscritas con la ruta a medias, la más avanzada primero. Cada
// tarjeta abre el tema donde toca seguir. Sin rutas por terminar, o si el back no responde, no se pinta.
function RouteSection() {
  const subscriptions = useMySubscriptions();
  const routes = useMyRoutes();
  const names = useMemo(
    () => new Map((subscriptions.data ?? []).flatMap((s) => (s.subject?.id != null && s.subject.name ? [[s.subject.id, s.subject.name] as const] : []))),
    [subscriptions.data],
  );
  const pending = useMemo(() => routesInProgress(routes.values()).filter((route) => names.has(route.subjectId)), [routes, names]);

  if (pending.length === 0) return null;
  return (
    <section aria-labelledby="home-route-title" className="flex flex-col gap-3.5">
      <h2 id="home-route-title" className="text-xl font-semibold">
        Sigue tu ruta
      </h2>
      <ul className="grid list-none gap-3 md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))]">
        {pending.map((route) => (
          <li key={route.subjectId}>
            <Link href={route.href} className={cn(CARD, "h-full gap-2.5")}>
              <span className="flex items-center gap-2">
                <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", getSubjectTheme(route.subjectId).accent)} />
                <span className="leading-snug font-semibold">{names.get(route.subjectId)}</span>
              </span>
              <RouteProgressLine route={route} linked={false} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

type ContinueCard = { key: string; href: string; label: string; subjectId?: number; title: string; foot: string };

// Hasta tres tarjetas: apuntes más vistos por el usuario (hasta que exista GET /pdf/recent/me,
// mathtexpedia-backend#155, no hay fecha de apertura) y cuestionarios con su mejor nota, sacados
// de sus intentos. Sin historial, no se pinta la sección.
function ContinueSection() {
  const pdfs = useMyTopPdfs(2);
  const attempts = useMyAttempts(0, 20);
  const attemptList = useMemo(() => attempts.data?.content ?? [], [attempts.data]);
  const quizzes = usePublicQuizzes(attemptList.length > 0);

  const cards = useMemo<ContinueCard[]>(() => {
    const pdfCards: ContinueCard[] = (pdfs.data ?? [])
      .filter((pdf) => pdf.id != null && pdf.name)
      .map((pdf) => ({
        key: `pdf-${pdf.id}`,
        href: `/apuntes/${pdf.id}`,
        label: `${pdf.subject?.name ?? "Apunte"}${pdf.subject?.name ? " · Apunte" : ""}`,
        subjectId: pdf.subject?.id,
        title: pdf.name as string,
        foot: "Entre tus apuntes más vistos",
      }));

    // Mejor nota por cuestionario, del intento más reciente al más antiguo.
    const byQuiz = new Map<number, { best: number; last: number }>();
    for (const attempt of attemptList) {
      if (attempt.quizId == null) continue;
      const at = Date.parse(attempt.submittedAt ?? "") || 0;
      const seen = byQuiz.get(attempt.quizId);
      byQuiz.set(attempt.quizId, {
        best: Math.max(seen?.best ?? 0, attempt.score ?? 0),
        last: Math.max(seen?.last ?? 0, at),
      });
    }
    const catalog = new Map((quizzes.data ?? []).map((quiz) => [quiz.id, quiz]));
    const quizCards: ContinueCard[] = [...byQuiz.entries()]
      .sort((a, b) => b[1].last - a[1].last)
      .flatMap(([quizId, { best }]) => {
        const quiz = catalog.get(quizId);
        if (!quiz?.name) return [];
        return [
          {
            key: `quiz-${quizId}`,
            href: `/cuestionarios/${quizId}`,
            label: `${quiz.subject?.name ?? "Cuestionario"}${quiz.subject?.name ? " · Cuestionario" : ""}`,
            subjectId: quiz.subject?.id,
            title: quiz.name,
            foot: `Tu mejor nota: ${formatScore(best)}/10 · Reintentar →`,
          },
        ];
      });

    // Hasta dos apuntes y el resto cuestionarios, alternados (apunte, cuestionario, apunte…).
    const pdfPart = pdfCards.slice(0, 2);
    const quizPart = quizCards.slice(0, CONTINUE_LIMIT - pdfPart.length);
    const result: ContinueCard[] = [];
    for (let i = 0; i < Math.max(pdfPart.length, quizPart.length); i++) {
      if (pdfPart[i]) result.push(pdfPart[i]);
      if (quizPart[i]) result.push(quizPart[i]);
    }
    return result;
  }, [pdfs.data, attemptList, quizzes.data]);

  if (cards.length === 0) return null;
  return (
    <section aria-labelledby="home-continue-title" className="flex flex-col gap-3.5">
      <h2 id="home-continue-title" className="text-xl font-semibold">
        Sigue donde lo dejaste
      </h2>
      <ul className="grid list-none gap-3 md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))]">
        {cards.map((card) => (
          <li key={card.key}>
            <Link href={card.href} className={cn(CARD, "h-full")}>
              <span className={cn("text-xs font-medium", getSubjectTheme(card.subjectId).text)}>{card.label}</span>
              <span className="leading-snug font-semibold">{card.title}</span>
              <span className="text-xs text-muted-foreground">{card.foot}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Tarjetas de las suscripciones, con lo publicado en la última semana.
function MySubjects({ stats }: { stats: HomeSubjectStats }) {
  const subscriptions = useMySubscriptions();
  const recentPdfs = useRecentSubscribedPdfs();
  const recentQuizzes = useRecentSubscribedQuizzes();

  const news = useMemo(() => {
    const since = Date.now() - NEW_DAYS * 86_400_000;
    const bySubject = new Map<number, number>();
    for (const item of [...(recentPdfs.data ?? []), ...(recentQuizzes.data ?? [])]) {
      const id = item.subject?.id;
      if (id == null || (Date.parse(item.lastTimeEdited ?? "") || 0) < since) continue;
      bySubject.set(id, (bySubject.get(id) ?? 0) + 1);
    }
    return bySubject;
  }, [recentPdfs.data, recentQuizzes.data]);

  if (subscriptions.isError) return null;
  const mine = (subscriptions.data ?? []).flatMap((s) => (s.subject?.id != null && s.subject.name ? [s.subject] : []));

  return (
    <section aria-labelledby="home-mine-title" className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="home-mine-title" className="text-xl font-semibold">
          Mis asignaturas
        </h2>
        <Link href="/perfil/asignaturas" className="text-sm text-muted-foreground hover:text-foreground">
          Gestionar →
        </Link>
      </div>

      {subscriptions.isPending ? (
        <div className="grid gap-3 md:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]" aria-hidden="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-24 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : mine.length === 0 ? (
        <Link href="/asignaturas" className={cn(CARD, "max-w-xl")}>
          <span className="font-semibold">Suscríbete a las asignaturas que cursas</span>
          <span className="text-[13px] text-muted-foreground">
            Las tendrás aquí con sus novedades y recibirás un aviso cuando se publique algo nuevo.
          </span>
        </Link>
      ) : (
        <ul className="grid list-none gap-3 md:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
          {mine.map((subject) => {
            const [pdfs, quizzes] = stats[subject.id as number] ?? [0, 0];
            const fresh = news.get(subject.id as number) ?? 0;
            return (
              <li key={subject.id}>
                <Link href={`/asignaturas/${subject.id}`} className={cn(CARD, "h-full gap-2.5")}>
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={cn("size-2.5 shrink-0 rounded-full", getSubjectTheme(subject.id).accent)}
                    />
                    <span className="leading-snug font-semibold">{subject.name}</span>
                  </span>
                  <span className="text-[13px] text-muted-foreground">{countsLabel(pdfs, quizzes)}</span>
                  {fresh > 0 && (
                    <span className="self-start rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      {fresh} {fresh === 1 ? "nuevo" : "nuevos"}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
