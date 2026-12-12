import { apiClient } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { ApiError } from "@/lib/api/errors";

export type BadgeDto = components["schemas"]["BadgeDto"];
export type UserBadgesDto = components["schemas"]["UserBadgesDto"];

// Nivel, puntos y TODO el catálogo de insignias con el progreso del usuario autenticado. El back
// concede las insignias al consultarlo (no hay proceso en segundo plano ni aviso de «insignia nueva»),
// así que hay que volver a pedirlo tras lo que puede dar una (entregar un cuestionario, sobre todo).
export async function getMyBadges() {
  const { data, error, response } = await apiClient.GET("/me/badges");
  if (error || !response.ok || data === undefined) throw new ApiError(response.status, "No se pudieron cargar tus insignias");
  return data;
}

// Mismo formato para ver el perfil de otro usuario. Todavía no hay página de perfil público.
export async function getUserBadges(userId: number) {
  const { data, error, response } = await apiClient.GET("/users/{userId}/badges", {
    params: { path: { userId } },
  });
  if (error || !response.ok || data === undefined) throw new ApiError(response.status, "No se pudieron cargar las insignias");
  return data;
}
