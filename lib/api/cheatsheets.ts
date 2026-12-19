import { apiClient } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";
import { fieldLabel } from "@/lib/cheatsheet";

// Chuletas (#379, backend#160). El listado y la ficha pública llevan solo metadatos (`sectionCount`, e `index`
// la ficha); el contenido, `getCheatsheetContent`.
export type CheatsheetDto = components["schemas"]["CheatSheetDto"];
export type ImportCheatsheetDto = components["schemas"]["ImportCheatSheetDto"];
export type UpdateCheatsheetDto = components["schemas"]["UpdateCheatSheetDto"];

// Listado público (solo visibles), por asignatura y, opcional, por tema.
export async function getCheatsheets(subjectId?: number, subjectUnitId?: number) {
  const { data, response } = await apiClient.GET("/public/cheatsheet", { params: { query: { subjectId, subjectUnitId } } });
  if (!response.ok || !data) throw new ApiError(response.status, "No se pudieron cargar las chuletas");
  return data;
}

// Listado del admin, con las ocultas.
export async function getAllCheatsheets(subjectId?: number) {
  const { data, response } = await apiClient.GET("/cheatsheet", { params: { query: { subjectId } } });
  if (!response.ok || !data) throw new ApiError(response.status, "No se pudieron cargar las chuletas");
  return data;
}

// Chuleta completa con JWT opcional: PUBLIC se lee sin sesión; REGISTERED pide sesión (401); PREMIUM, plan
// (403 con `code` PLAN_REQUIRED). No distingue ocultas: para el admin está `getCheatsheetAsAdmin`.
export async function getCheatsheetContent(id: number) {
  const { data, error, response } = await apiClient.GET("/public/cheatsheet/{id}/content", { params: { path: { id } } });
  if (!response.ok || !data) {
    throw new ApiError(response.status, "No se pudo cargar la chuleta", (error as { code?: string } | undefined)?.code);
  }
  return data;
}

// Lectura completa con sesión; para un admin también las ocultas (para los demás, 404).
export async function getCheatsheetAsAdmin(id: number) {
  const { data, error, response } = await apiClient.GET("/cheatsheet/{id}", { params: { path: { id } } });
  if (!response.ok || !data) {
    throw new ApiError(response.status, "No se pudo cargar la chuleta", (error as { code?: string } | undefined)?.code);
  }
  return data;
}

// Los 400 de chuletas llegan con cuerpo `{ field, message }` (a diferencia de los de cuestionarios): se
// muestra el campo, con la ruta traducida a «Sección 3 · bloque 1 · contenido».
function mutationError(status: number, error: unknown, fallback: string): ApiError {
  if (status === 400) {
    const body = error as { field?: string; message?: string } | undefined;
    if (body?.field || body?.message) {
      return new ApiError(400, [body.field ? fieldLabel(body.field) : null, body.message].filter(Boolean).join(": "));
    }
  }
  if (status === 401 || status === 403) return new ApiError(status, "Tu sesión no tiene permiso. Vuelve a iniciar sesión.");
  if (status === 404) return new ApiError(404, "No existe la chuleta, la asignatura o el tema.");
  return new ApiError(status, fallback);
}

export async function importCheatsheet(body: ImportCheatsheetDto) {
  const { data, error, response } = await apiClient.POST("/cheatsheet/import", { body });
  if (!response.ok || !data) throw mutationError(response.status, error, "No se pudo importar la chuleta.");
  return data;
}

export async function updateCheatsheet(id: number, body: UpdateCheatsheetDto) {
  const { data, error, response } = await apiClient.PUT("/cheatsheet/{id}", { params: { path: { id } }, body });
  if (!response.ok || !data) throw mutationError(response.status, error, "No se pudo guardar la chuleta.");
  return data;
}

export async function setCheatsheetVisibility(id: number, visible: boolean) {
  const { data, error, response } = await apiClient.PATCH("/cheatsheet/{id}/visibility", { params: { path: { id } }, body: { visible } });
  if (!response.ok || !data) throw mutationError(response.status, error, "No se pudo cambiar la visibilidad.");
  return data;
}

export async function deleteCheatsheet(id: number) {
  const { error, response } = await apiClient.DELETE("/cheatsheet/{id}", { params: { path: { id } } });
  if (!response.ok) throw mutationError(response.status, error, "No se pudo eliminar la chuleta.");
}
