"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getAdminStudyPath,
  getStudyPath,
  getStudyPathProgress,
  saveClosingStudyPath,
  saveUnitStudyPath,
  type SaveStudyPathStepDto,
} from "@/lib/api/study-path";
import { queryKeys } from "@/lib/query/keys";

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
