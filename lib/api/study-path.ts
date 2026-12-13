import { apiClient } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { ApiError } from "@/lib/api/errors";

export type StudyPathDto = components["schemas"]["StudyPathDto"];
export type StudyPathStepDto = components["schemas"]["StudyPathStepDto"];
export type StudyPathProgressDto = components["schemas"]["StudyPathProgressDto"];
export type StudyPathSummaryDto = components["schemas"]["StudyPathSummaryDto"];
export type SaveStudyPathStepDto = components["schemas"]["SaveStudyPathStepDto"];

// Ruta de estudio de una asignatura (#391): la monta el admin tema a tema y el back calcula el progreso.
// Pública: sin los pasos de cuestionarios ocultos, y los temas sin ruta no salen. Se precarga en el servidor.
export async function getStudyPath(subjectId: number) {
  const { data, error, response } = await apiClient.GET("/public/subject/{subjectId}/study-path", {
    params: { path: { subjectId } },
  });
  if (error || !response.ok || data === undefined) throw new ApiError(response.status, "No se pudo cargar la ruta de estudio");
  return data;
}

// Lo mismo, con los pasos de cuestionarios ocultos (el front los marca «Oculto»). Requiere ADMIN.
export async function getAdminStudyPath(subjectId: number) {
  const { data, error, response } = await apiClient.GET("/subject/{subjectId}/study-path", {
    params: { path: { subjectId } },
  });
  if (error || !response.ok || data === undefined) throw new ApiError(response.status, "No se pudo cargar la ruta de estudio");
  return data;
}

// Progreso del usuario autenticado en la ruta. Los pasos sin actividad no vienen: están pendientes.
export async function getStudyPathProgress(subjectId: number) {
  const { data, error, response } = await apiClient.GET("/me/subject/{subjectId}/study-path/progress", {
    params: { path: { subjectId } },
  });
  if (error || !response.ok || data === undefined) throw new ApiError(response.status, "No se pudo cargar tu progreso en la ruta");
  return data;
}

// Resumen de la ruta de varias asignaturas a la vez (Inicio y «Mis asignaturas»): una entrada por cada una que
// tenga ruta. Solo con sesión.
export async function getMyStudyPaths(subjectIds: number[]) {
  const { data, error, response } = await apiClient.GET("/me/study-paths", {
    params: { query: { subjectIds } },
  });
  if (error || !response.ok || data === undefined) throw new ApiError(response.status, "No se pudo cargar tu progreso en las rutas");
  return data;
}

// Un 400 trae `{ field, message }` con el campo que falla; se deja el mensaje del back.
function saveError(error: unknown, status: number) {
  const message = (error as { message?: unknown } | undefined)?.message;
  const field = (error as { field?: unknown } | undefined)?.field;
  const detail = typeof message === "string" && message ? message : "No se pudo guardar la ruta";
  return new ApiError(status, status === 400 && typeof field === "string" ? `${detail} (${field})` : detail);
}

// Reemplaza la ruta de un tema (el orden es el de la lista; `[]` la quita). Devuelve la ruta guardada.
export async function saveUnitStudyPath(unitId: number, steps: SaveStudyPathStepDto[]) {
  const { data, error, response } = await apiClient.PUT("/subject/unit/{unitId}/study-path", {
    params: { path: { unitId } },
    body: { steps },
  });
  if (error || !response.ok || data === undefined) throw saveError(error, response.status);
  return data;
}

// Reemplaza el cierre de la asignatura (pasos después del último tema).
export async function saveClosingStudyPath(subjectId: number, steps: SaveStudyPathStepDto[]) {
  const { data, error, response } = await apiClient.PUT("/subject/{subjectId}/study-path/closing", {
    params: { path: { subjectId } },
    body: { steps },
  });
  if (error || !response.ok || data === undefined) throw saveError(error, response.status);
  return data;
}
