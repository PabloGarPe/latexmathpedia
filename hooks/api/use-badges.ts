"use client";

import { useQuery } from "@tanstack/react-query";
import { getMyBadges, getUserBadges } from "@/lib/api/badges";
import { queryKeys } from "@/lib/query/keys";

// Sin reintentos largos: en modo mock el back responde 401 y simplemente no se pinta nada.
export function useMyBadges(enabled = true) {
  return useQuery({
    queryKey: queryKeys.badges.me(),
    queryFn: getMyBadges,
    enabled,
    retry: false,
  });
}

export function useUserBadges(userId: number | null | undefined) {
  return useQuery({
    queryKey: queryKeys.badges.user(userId ?? -1),
    queryFn: () => getUserBadges(userId as number),
    enabled: userId != null,
    retry: false,
  });
}
