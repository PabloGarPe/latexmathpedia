import { apiClient } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { ApiError } from "@/lib/api/errors";

export type LeagueEntryDto = components["schemas"]["LeagueEntryDto"];
export type PageLeagueEntryDto = components["schemas"]["PageLeagueEntryDto"];
export type LeagueStandingDto = components["schemas"]["LeagueStandingDto"];

// Liga mensual de una asignatura (requiere JWT). `month` es "yyyy-MM" (hora de Madrid); sin él, el mes
// en curso. Solo aparecen los usuarios que han elegido participar (PUT /me/leaderboard).
export async function getLeague(subjectId: number, month: string | undefined, page: number, size: number) {
  const { data, error, response } = await apiClient.GET("/subject/{subjectId}/league", {
    params: {
      path: { subjectId },
      query: { month, pageable: { page, size } },
    },
    querySerializer: (query: { month?: string; pageable?: { page?: number; size?: number } }) => {
      const search = new URLSearchParams();
      if (query.month) search.set("month", query.month);
      if (query.pageable?.page != null) search.set("page", String(query.pageable.page));
      if (query.pageable?.size != null) search.set("size", String(query.pageable.size));
      return search.toString();
    },
  });
  if (error || !response.ok || data === undefined) throw new ApiError(response.status, "No se pudo cargar la liga");
  return data;
}

// Mi puesto y mis puntos en la liga, y cuándo se reinicia. Si no participo, `participating` es false.
export async function getMyLeagueStanding(subjectId: number, month: string | undefined) {
  const { data, error, response } = await apiClient.GET("/subject/{subjectId}/league/me", {
    params: { path: { subjectId }, query: { month } },
  });
  if (error || !response.ok || data === undefined) throw new ApiError(response.status, "No se pudo cargar tu puesto en la liga");
  return data;
}
