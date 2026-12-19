import { apiClient } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { ApiError } from "@/lib/api/errors";

export type StartSimulationDto = components["schemas"]["StartSimulationDto"];
export type SimulationStartDto = components["schemas"]["SimulationStartDto"];
export type SimulationResultDto = components["schemas"]["SimulationResultDto"];
export type SimulationSummaryDto = components["schemas"]["SimulationSummaryDto"];
export type SimulationTopicResultDto = components["schemas"]["SimulationTopicResultDto"];
export type SubmitQuizAttemptDto = components["schemas"]["SubmitQuizAttemptDto"];

// Simulacros de examen (#390, backend#161). Todos requieren sesión. El back documenta el cuerpo del
// 400 como `{ field, message }` pero el OpenAPI lo tipa con el DTO de éxito, así que se lee a mano.
function errorMessage(error: unknown, fallback: string) {
  const message = (error as { message?: unknown } | null | undefined)?.message;
  return typeof message === "string" && message.trim() ? message : fallback;
}

// Empieza un simulacro. 400 trae el motivo (p. ej. «hay 14 preguntas visibles y pides 20»): se
// muestra tal cual. 404 si el back aún no lo tiene desplegado (o la asignatura no existe).
export async function startSimulation(body: StartSimulationDto) {
  const { data, error, response } = await apiClient.POST("/simulation", { body });
  if (response.status === 400) throw new ApiError(400, errorMessage(error, "No se pudo preparar el simulacro con esos datos"));
  if (!response.ok || !data) throw new ApiError(response.status, "No se pudo empezar el simulacro");
  return {
    ...data,
    // El back no ordena por `position`: se aplica aquí, como en `getQuizForAttempt`.
    questions: [...(data.questions ?? [])]
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
      .map((question) => ({
        ...question,
        options: [...(question.options ?? [])].sort((a, b) => (a.position ?? 0) - (b.position ?? 0)),
      })),
  };
}

// Entrega y corrige. Solo una vez: 409 si ya se entregó, 404 si no es del usuario.
export async function submitSimulation(id: number, body: SubmitQuizAttemptDto) {
  const { data, response } = await apiClient.POST("/simulation/{id}/submit", {
    params: { path: { id } },
    body,
  });
  if (!response.ok || !data) throw new ApiError(response.status, "No se pudo entregar el simulacro");
  return data;
}

// Historial de simulacros entregados, del más reciente al más antiguo (hasta 100).
export async function getMySimulations(subjectId?: number) {
  const { data, response } = await apiClient.GET("/simulation/me", {
    params: { query: { subjectId } },
  });
  if (!response.ok || data === undefined) throw new ApiError(response.status, "No se pudo cargar tu historial de simulacros");
  return data;
}
