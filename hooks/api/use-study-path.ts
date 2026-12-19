"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getAdminStudyPath,
  getMyStudyPaths,
  getStudyPath,
  getStudyPathProgress,
  saveClosingStudyPath,
  saveUnitStudyPath,
  type SaveStudyPathStepDto,
} from "@/lib/api/study-path";
import { useMySubscriptions } from "@/hooks/api/use-subscriptions";
import { queryKeys } from "@/lib/query/keys";
import { summarizeRoutes } from "@/lib/study-path";

// Ruta pública de la asignatura (la misma clave que precarga el servidor).
export function useStudyPath(subjectId: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.studyPath.public(subjectId),
    queryFn: () => getStudyPath(subjectId),
    enabled,
  });
}

// Ruta con los pasos de cuestionarios ocultos: solo el admin en modo edición.
export function useAdminStudyPath(subjectId: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.studyPath.admin(subjectId),
    queryFn: () => getAdminStudyPath(subjectId),
    enabled,
  });
}

// Sin reintentos largos: en modo mock el back responde 401 y la ficha simplemente no enseña el progreso.
export function useStudyPathProgress(subjectId: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.studyPath.progress(subjectId),
    queryFn: () => getStudyPathProgress(subjectId),
    enabled,
    retry: false,
  });
}

// Progreso resumido de las rutas de varias asignaturas (las suscritas). Sin ids no se pide; sin reintentos
// porque, si el back no responde, simplemente no se enseña el bloque.
export function useMyStudyPaths(subjectIds: number[], enabled = true) {
  const ids = [...new Set(subjectIds)].sort((a, b) => a - b);
  return useQuery({
    queryKey: queryKeys.studyPath.mine(ids),
    queryFn: () => getMyStudyPaths(ids),
    enabled: enabled && ids.length > 0,
    retry: false,
  });
}

// Rutas de las asignaturas a las que está suscrito el usuario, por id de asignatura (solo las que tienen
// ruta). Vacío sin sesión, sin suscripciones o si el back no responde.
export function useMyRoutes() {
  return useMyRoutesState().routes;
}

// Lo mismo, más si el resumen está pidiéndose (`loading`): Inicio espera a tenerlo para pintar su zona de una vez.
export function useMyRoutesState() {
  const subscriptions = useMySubscriptions();
  const ids = useMemo(
    () => (subscriptions.data ?? []).flatMap((s) => (s.subject?.id != null ? [s.subject.id] : [])),
    [subscriptions.data],
  );
  const summaries = useMyStudyPaths(ids);
  const routes = useMemo(() => summarizeRoutes(summaries.data), [summaries.data]);
  return { routes, loading: summaries.isLoading };
}

// Guardar la ruta de un tema (`unitId`) o el cierre (`unitId` null): reemplaza la actual. Refresca la ruta
// pública, la del admin y el progreso, que depende de los pasos.
export function useSaveStudyPath(subjectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ unitId, steps }: { unitId: number | null; steps: SaveStudyPathStepDto[] }) =>
      unitId == null ? saveClosingStudyPath(subjectId, steps) : saveUnitStudyPath(unitId, steps),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.studyPath.all() }),
  });
}
