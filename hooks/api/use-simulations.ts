"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getMySimulations,
  startSimulation,
  submitSimulation,
  type StartSimulationDto,
  type SubmitQuizAttemptDto,
} from "@/lib/api/simulations";
import { useAuth } from "@/contexts/auth-context";
import { queryKeys } from "@/lib/query/keys";

// Historial de simulacros entregados (de una asignatura o de todas). Sin reintentos: si el back aún no
// tiene el endpoint (404), las secciones que lo usan simplemente no se pintan.
export function useMySimulations(subjectId?: number, enabled = true) {
  const { isAuthenticated, email } = useAuth();
  return useQuery({
    // El email separa la caché de dos sesiones seguidas en la misma pestaña.
    queryKey: [...queryKeys.simulations.mine(subjectId), email],
    queryFn: () => getMySimulations(subjectId),
    enabled: enabled && isAuthenticated,
    retry: false,
  });
}

// Empezar no se cachea ni invalida nada: el simulacro no cuenta hasta que se entrega.
export function useStartSimulation() {
  return useMutation({ mutationFn: (body: StartSimulationDto) => startSimulation(body) });
}

export function useSubmitSimulation(simulationId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SubmitQuizAttemptDto) => submitSimulation(simulationId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.simulations.all() });
      // No cuenta para ligas ni estadísticas (por eso no se tocan `leagues` ni `attempts`). Racha e insignias
      // se refrescan por si el back las mueve: es barato y las insignias se conceden al consultarlas.
      queryClient.invalidateQueries({ queryKey: queryKeys.streak.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.badges.all() });
      // Sí mueve el paso de simulacro de la ruta de estudio (#460): hecho con un simulacro en tiempo y con nota ≥ la mínima.
      queryClient.invalidateQueries({ queryKey: queryKeys.studyPath.progressAll(), predicate: (query) => query.queryKey[2] === "progress" });
    },
  });
}
