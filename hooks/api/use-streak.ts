"use client";

import { useQuery } from "@tanstack/react-query";
import { getMyStreak } from "@/lib/api/streak";
import { queryKeys } from "@/lib/query/keys";

// Sin reintentos largos: en modo mock el back responde 401 y la tarjeta simplemente no se pinta.
export function useMyStreak(enabled = true) {
  return useQuery({
    queryKey: queryKeys.streak.me(),
    queryFn: getMyStreak,
    enabled,
    retry: false,
  });
}
