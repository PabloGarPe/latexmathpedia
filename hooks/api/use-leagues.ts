"use client";

import { keepPreviousData, useQueries, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { useMe } from "@/hooks/api/use-profile";
import { useMySubscriptions } from "@/hooks/api/use-subscriptions";
import { getLeague, getMyLeagueStanding } from "@/lib/api/leagues";
import type { LeagueEntryDto } from "@/lib/api/leagues";
import { currentMonth, pickZone, sortLeagueRows, zonePages } from "@/lib/league";
import type { MyLeagueRow } from "@/lib/league";
import { queryKeys } from "@/lib/query/keys";

export function useLeague(
  subjectId: number | null | undefined,
  month: string | undefined,
  page: number,
  size = 10,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.leagues.page(subjectId ?? -1, month, page, size),
    queryFn: () => getLeague(subjectId as number, month, page, size),
    enabled: enabled && subjectId != null,
    // Al cambiar de mes o de página se sigue viendo la anterior hasta que llega la nueva.
    placeholderData: keepPreviousData,
  });
}

export function useMyLeagueStanding(subjectId: number | null | undefined, month: string | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.leagues.me(subjectId ?? -1, month),
    queryFn: () => getMyLeagueStanding(subjectId as number, month),
    enabled: enabled && subjectId != null,
  });
}

// Mi puesto en la liga de varias asignaturas a la vez (una petición por asignatura; comparten caché con
// `useMyLeagueStanding`). Para «Tus ligas» y la tarjeta de Inicio, hasta que el back ofrezca un
// `GET /me/leagues`. El orden de `results` es el de `subjectIds`.
export function useMyLeagueStandings(subjectIds: number[], month: string, enabled = true) {
  return useQueries({
    queries: subjectIds.map((subjectId) => ({
      queryKey: queryKeys.leagues.me(subjectId, month),
      queryFn: () => getMyLeagueStanding(subjectId, month),
      enabled,
      retry: 1,
    })),
  });
}

// El de delante, yo y el de detrás cuando estoy más abajo de la primera página: se piden las páginas
// que contienen mi puesto (y la contigua si estoy en el borde), con las mismas claves que la tabla.
export function useLeagueZone(
  subjectId: number,
  month: string,
  rank: number | null | undefined,
  totalParticipants: number | undefined,
  size: number,
  enabled = true,
) {
  const pages = rank != null && totalParticipants != null ? zonePages(rank, size, totalParticipants) : [];
  const results = useQueries({
    queries: pages.map((page) => ({
      queryKey: queryKeys.leagues.page(subjectId, month, page, size),
      queryFn: () => getLeague(subjectId, month, page, size),
      enabled,
    })),
  });
  const entries: LeagueEntryDto[] = results.flatMap((result) => result.data?.content ?? []);
  return {
    zone: rank != null ? pickZone(entries, rank) : [],
    isLoading: results.some((result) => result.isLoading),
  };
}

// Mis ligas del mes en curso: una fila por asignatura suscrita (hasta `MAX_LEAGUES`), con mi puesto si
// participo y he puntuado. Sin participar no se piden los puestos (el back no los da).
const MAX_LEAGUES = 20;

export function useMyLeagues() {
  const { isAuthenticated } = useAuth();
  const subscriptions = useMySubscriptions();
  const me = useMe(isAuthenticated);
  const month = currentMonth();
  const participating = me.data?.leaderboardVisible === true;

  const subjects = (subscriptions.data ?? [])
    .flatMap(({ subject }) => (subject?.id != null && subject.name ? [{ id: subject.id, name: subject.name }] : []))
    .slice(0, MAX_LEAGUES);
  const results = useMyLeagueStandings(
    subjects.map((subject) => subject.id),
    month,
    participating,
  );

  const rows: MyLeagueRow[] = subjects.map((subject, index) => {
    const standing = results[index]?.data;
    return {
      id: subject.id,
      name: subject.name,
      rank: standing?.participating ? (standing.rank ?? null) : null,
      total: standing?.totalParticipants ?? 0,
      score: standing?.score ?? 0,
    };
  });
  return {
    month,
    rows: sortLeagueRows(rows),
    // Se sabe si participa y qué asignaturas sigue.
    ready: me.isSuccess && subscriptions.isSuccess,
    participating,
    hasUsername: !!me.data?.username?.trim(),
    loadingStandings: participating && results.some((result) => result.isLoading),
  };
}
