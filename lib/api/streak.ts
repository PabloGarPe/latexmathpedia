import { apiClient } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { ApiError } from "@/lib/api/errors";

export type StudyStreakDto = components["schemas"]["StudyStreakDto"];

// Racha de estudio del usuario autenticado (requiere JWT): días seguidos, en hora de Madrid, con algún
// cuestionario entregado o algún PDF abierto. Cuenta también la actividad anterior a esta función.
export async function getMyStreak() {
  const { data, error, response } = await apiClient.GET("/me/streak");
  if (error || !response.ok || data === undefined) throw new ApiError(response.status, "No se pudo cargar tu racha de estudio");
  return data;
}
