"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useOpenedPdfs } from "@/components/pdf-feedback-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/auth-context";
import { useMyBadges } from "@/hooks/api/use-badges";
import { useMyLeagues } from "@/hooks/api/use-leagues";
import { useRecentSubscribedPdfs } from "@/hooks/api/use-pdfs";
import { useMe } from "@/hooks/api/use-profile";
import { useMyQuizStats, usePublicQuizzes, useRecentSubscribedQuizzes } from "@/hooks/api/use-quizzes";
import { useMyStreak } from "@/hooks/api/use-streak";
import { useMySubscriptions } from "@/hooks/api/use-subscriptions";
import { useMyRoutesState } from "@/hooks/api/use-study-path";
import { activityFromStats } from "@/lib/activity";
import { saveHomeZoneHeight, type HomeZoneName } from "@/lib/session-mark";
import { cn } from "@/lib/utils";

// Zonas de la portada con sesión (#526). Cada bloque personal pedía sus datos por su cuenta y aparecía cuando
// le llegaban: cinco saltos en medio segundo. Ahora la portada tiene dos zonas, «cabecera personal» (saludo,
// aviso de valoración, racha y liga) y «para seguir» (ruta, «Sigue donde lo dejaste» y «Mis asignaturas»); cada
// una enseña un esqueleto del tamaño de lo que sustituye hasta tener TODOS sus datos y aparece entera de una
// vez. Los componentes de dentro siguen decidiendo si se pintan (devuelven `null` sin datos), pero ahora lo
// deciden antes de que se vea. Se usa el estado de las consultas de siempre en lugar de `useSuspenseQuery`:
// varias son dependientes o condicionales (ligas por suscripción, cuestionarios del catálogo solo si hay
// intentos) y cualquier fallo del back debe dejar la zona como estaba (sin el bloque), no lanzar un error.

// Si algo no responde, la zona se enseña igualmente pasado este tiempo.
const GIVE_UP_MS = 4000;

function useGiveUp() {
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setGaveUp(true), GIVE_UP_MS);
    return () => clearTimeout(timer);
  }, []);
  return gaveUp;
}

// Qué zonas ya tienen todos sus datos. Llama a los mismos hooks que los bloques de dentro (comparten caché, no
// añade peticiones): las consultas dependientes ya figuran como «cargando» en el mismo render en que se
// habilitan, así que no hay un fotograma intermedio con la zona lista a medias.
export function useHomeReady() {
  const { isAuthenticated } = useAuth();
  const gaveUp = useGiveUp();

  const me = useMe(isAuthenticated);
  const subscriptions = useMySubscriptions();
  const streak = useMyStreak(isAuthenticated);
  // Lo pide la racha (siguiente insignia); no se ve en Inicio, pero que no llegue después da igual.
  useMyBadges(isAuthenticated);
  const leagues = useMyLeagues();
  const feedback = useOpenedPdfs();

  const routes = useMyRoutesState();
  const quizStats = useMyQuizStats();
  const hasQuizzes = activityFromStats(quizStats.data).length > 0;
  const quizCatalog = usePublicQuizzes(hasQuizzes);
  const recentPdfs = useRecentSubscribedPdfs();
  const recentQuizzes = useRecentSubscribedQuizzes();

  const head =
    !me.isPending &&
    !subscriptions.isPending &&
    leagues.ready &&
    !leagues.loadingStandings &&
    !streak.isLoading &&
    !feedback.loading;
  const follow =
    !subscriptions.isPending &&
    !routes.loading &&
    !quizStats.isLoading &&
    !quizCatalog.isLoading &&
    !feedback.loading &&
    !recentPdfs.isLoading &&
    !recentQuizzes.isLoading;

  return { head: head || gaveUp, follow: follow || gaveUp };
}

// Una zona: el esqueleto hasta que está lista y después el contenido, con un fundido corto como acabado (nunca
// para tapar un salto; sin él con `prefers-reduced-motion`). Recuerda su altura para que el esqueleto de la
// próxima visita mida lo mismo.
export function HomeZone({
  name,
  ready,
  skeleton,
  className,
  children,
}: {
  name: HomeZoneName;
  ready: boolean;
  skeleton: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!ready || !element) return;
    const save = () => saveHomeZoneHeight(name, element.getBoundingClientRect().height);
    save();
    const observer = new ResizeObserver(save);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ready, name]);

  if (!ready) return <>{skeleton}</>;
  return (
    <div ref={ref} data-home-zone={name} className={cn("motion-safe:animate-in motion-safe:fade-in duration-150", className)}>
      {children}
    </div>
  );
}

// --- Esqueletos, con las medidas de lo que sustituyen ---
// La altura sale de la variable que deja el script del `<head>` (la de la última visita en este tamaño de
// pantalla); sin ella, la de una persona con grado y racha (cabecera) o con tres «Sigue donde lo dejaste» y
// cuatro asignaturas (para seguir).

// Saludo (título y línea del grado) y tarjeta de la racha.
export function HomeHeadSkeleton() {
  return (
    <div
      className="flex h-[var(--home-head-h,220px)] flex-col gap-5 max-md:h-[var(--home-head-h,277px)]"
      aria-hidden="true"
      data-home-skeleton="head"
    >
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-9 w-64 max-w-full md:h-10" />
        <Skeleton className="h-6 w-72 max-w-full" />
      </div>
      <Skeleton className="mb-6 min-h-0 flex-1 rounded-xl" />
    </div>
  );
}

// «Sigue donde lo dejaste» (tres tarjetas) y «Mis asignaturas» (cuatro).
export function HomeFollowSkeleton() {
  const grid = "grid gap-3 md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))]";
  return (
    <div
      className="flex h-[var(--home-follow-h,318px)] flex-col gap-9 max-md:h-[var(--home-follow-h,794px)] md:gap-14"
      aria-hidden="true"
      data-home-skeleton="follow"
    >
      <div className="flex flex-col gap-3.5">
        <Skeleton className="h-7 w-52" />
        <div className={grid}>
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-[98px] rounded-xl" />
          ))}
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-hidden">
        <Skeleton className="h-7 w-44 shrink-0" />
        <div className="grid gap-3 md:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-24 rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
