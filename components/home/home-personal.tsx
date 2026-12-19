"use client";

import { useMemo, type ReactNode } from "react";
import Link from "next/link";
import { HomeLeagueCard } from "@/components/league/home-league-card";
import { PdfFeedbackCard } from "@/components/pdf-feedback-card";
import { RouteProgressLine } from "@/components/subjects/study-path";
import { HomeFollowSkeleton, HomeHeadSkeleton, HomeZone, useHomeReady } from "@/components/home/home-zones";
import { StudyStreakCard } from "@/components/streak/streak-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/auth-context";
import { useMyRecentPdfs, useRecentSubscribedPdfs } from "@/hooks/api/use-pdfs";
import { useMe } from "@/hooks/api/use-profile";
import { useUserName } from "@/hooks/use-user-name";
import { useMyQuizStats, usePublicQuizzes, useRecentSubscribedQuizzes } from "@/hooks/api/use-quizzes";
import { useMySubscriptions } from "@/hooks/api/use-subscriptions";
import { useMyRoutes } from "@/hooks/api/use-study-path";
import { activityFromStats } from "@/lib/activity";
import { formatYearLong } from "@/lib/degrees";
import { CONTINUE_LIMIT, continueFoot, mostRecent, parseTime, type ContinueEntry } from "@/lib/continue";
import { countsLabel, type HomeSubjectStats } from "@/lib/home";
import { formatScore } from "@/lib/quiz-score";
import { routesInProgress } from "@/lib/study-path";
import { getSubjectTheme } from "@/lib/subject-theme";
import { cn } from "@/lib/utils";

const NEW_DAYS = 7;

const CARD = "flex flex-col gap-1.5 rounded-xl border p-3.5 hover:bg-muted/50";

// Con sesión la portada cambia de cabecera (#348): saludo, "Sigue donde lo dejaste" y "Mis
// asignaturas". Lo que depende de la sesión se pide aquí, en el cliente; el servidor solo pinta la
// versión sin sesión. Sin sesión pinta lo que recibe en `anon` (la cabecera y el plan por cursos) y, oculto,
// el esqueleto de la versión con sesión: si la última vez había sesión (`data-session` en `<html>`, #526) el
// CSS enseña ese esqueleto desde el primer fotograma y oculta la cabecera pública, así que no hay un cambio
// de una a otra al llegar la sesión. Google no tiene la marca y ve la versión pública. Con sesión, dos zonas
// (`home-zones.tsx`) que aparecen enteras cuando tienen todos sus datos.
export function HomeEntry({ anon, stats }: { anon: ReactNode; stats: HomeSubjectStats }) {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <PersonalHome stats={stats} />;
  return (
    <>
      {/* `contents`: los hijos siguen siendo hijos directos del contenedor flex (mismo espacio entre ellos). */}
      <div className="contents in-data-[session=1]:hidden">{anon}</div>
      <div className="hidden in-data-[session=1]:contents" aria-hidden="true">
        <HomeHeadSkeleton />
        <HomeFollowSkeleton />
      </div>
    </>
  );
}

function PersonalHome({ stats }: { stats: HomeSubjectStats }) {
  const ready = useHomeReady();
  return (
    <>
      <HomeZone name="head" ready={ready.head} skeleton={<HomeHeadSkeleton />} className="flex flex-col gap-5">
        <Greeting />
        <PdfFeedbackCard />
        <div className="mb-6 flex flex-col gap-3">
          <StudyStreakCard variant="compact" className="mb-0" />
          <HomeLeagueCard />
        </div>
      </HomeZone>
      <HomeZone name="follow" ready={ready.follow} skeleton={<HomeFollowSkeleton />} className="flex flex-col gap-9 md:gap-14">
        <RouteSection />
        <ContinueSection />
        <MySubjects stats={stats} />
      </HomeZone>
    </>
  );
}

function Greeting() {
  const me = useMe();
  // El mismo nombre que el menú lateral; hasta que llega `/me`, un hueco del mismo alto (#526).
  const { name, pending: namePending } = useUserName();
  const degree = me.data?.degree;
  const year = me.data?.currentYear;

  return (
    <section className="flex flex-col gap-1.5">
      <h1 className="text-[28px] font-bold tracking-tight md:text-[32px]">
        Hola de nuevo
        {namePending ? (
          <>
            {", "}
            <Skeleton className="inline-block h-[0.8em] w-32 align-baseline" aria-label="Cargando tu nombre" />
          </>
        ) : name ? (
          `, ${name}`
        ) : (
          ""
        )}
      </h1>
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

// Las tres cosas más recientes que el usuario ha abierto o hecho (#506): apuntes con la fecha de su última
// apertura (`GET /pdf/recent/me`) y cuestionarios con la de su último intento, mezclados por fecha. En el pie,
// «Abierto hace 2 horas» / «Hecho hace 3 días». Es solo de cliente (datos con sesión), así que el «hace…» no
// entra en el HTML del servidor. Sin historial, no se pinta la sección.
function ContinueSection() {
  const pdfs = useMyRecentPdfs();
  // Un resumen por cuestionario intentado, con la mejor nota y la fecha del último intento (#505).
  const quizStats = useMyQuizStats();
  const activity = useMemo(() => activityFromStats(quizStats.data), [quizStats.data]);
  const quizzes = usePublicQuizzes(activity.length > 0);

  const cards = useMemo<ContinueCard[]>(() => {
    const now = Date.now();
    const entries: ContinueEntry<ContinueCard>[] = [];

    for (const pdf of pdfs.data ?? []) {
      const at = parseTime(pdf.lastViewedAt);
      if (pdf.id == null || !pdf.name || at == null) continue;
      entries.push({
        at,
        item: {
          key: `pdf-${pdf.id}`,
          href: `/apuntes/${pdf.id}`,
          label: `${pdf.subject?.name ?? "Apunte"}${pdf.subject?.name ? " · Apunte" : ""}`,
          subjectId: pdf.subject?.id,
          title: pdf.name,
          foot: continueFoot("Abierto", at, now),
        },
      });
    }

    const catalog = new Map((quizzes.data ?? []).map((quiz) => [quiz.id, quiz]));
    for (const { quizId, best, lastAt } of activity) {
      const last = parseTime(lastAt);
      const quiz = catalog.get(quizId);
      if (last == null || !quiz?.name) continue;
      entries.push({
        at: last,
        item: {
          key: `quiz-${quizId}`,
          href: `/cuestionarios/${quizId}`,
          label: `${quiz.subject?.name ?? "Cuestionario"}${quiz.subject?.name ? " · Cuestionario" : ""}`,
          subjectId: quiz.subject?.id,
          title: quiz.name,
          foot: `${continueFoot("Hecho", last, now)} · Mejor nota: ${formatScore(best)}/10`,
        },
      });
    }

    return mostRecent(entries, CONTINUE_LIMIT).map((entry) => entry.item);
  }, [pdfs.data, activity, quizzes.data]);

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
