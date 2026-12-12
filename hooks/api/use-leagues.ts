"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getLeague, getMyLeagueStanding } from "@/lib/api/leagues";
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
