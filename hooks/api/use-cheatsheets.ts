"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteCheatsheet,
  getAllCheatsheets,
  getCheatsheetAsAdmin,
  getCheatsheetContent,
  getCheatsheets,
  importCheatsheet,
  setCheatsheetVisibility,
  updateCheatsheet,
  type ImportCheatsheetDto,
  type UpdateCheatsheetDto,
} from "@/lib/api/cheatsheets";
import { queryKeys } from "@/lib/query/keys";

// Chuletas visibles de una asignatura (pública; llega precargada del servidor en la ficha de asignatura).
export function useSubjectCheatsheets(subjectId: number | null | undefined) {
  return useQuery({
    queryKey: queryKeys.cheatsheets.ofSubject(subjectId ?? -1),
    queryFn: () => getCheatsheets(subjectId as number),
    enabled: subjectId != null,
  });
}

// Todas las visibles (el buscador). Un back sin chuletas da 404: simplemente no hay resultados de este tipo.
export function useCheatsheetCatalog(enabled = true) {
  return useQuery({
    queryKey: queryKeys.cheatsheets.catalog(),
    queryFn: () => getCheatsheets(),
    enabled,
    retry: false,
  });
}

// Con las ocultas, solo para el admin en modo edición.
export function useAdminSubjectCheatsheets(subjectId: number | null | undefined, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.cheatsheets.adminOfSubject(subjectId ?? -1),
    queryFn: () => getAllCheatsheets(subjectId as number),
    enabled: subjectId != null && enabled,
  });
}

// Contenido completo. `admin` usa el endpoint que también ve las ocultas. Sin reintentos: un 401/403/404 es una
// respuesta, no un fallo de red.
export function useCheatsheetContent(id: number, { enabled = true, admin = false }: { enabled?: boolean; admin?: boolean } = {}) {
  return useQuery({
    queryKey: admin ? queryKeys.cheatsheets.adminContent(id) : queryKeys.cheatsheets.content(id),
    queryFn: () => (admin ? getCheatsheetAsAdmin(id) : getCheatsheetContent(id)),
    enabled,
    retry: false,
  });
}

function useInvalidateCheatsheets() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.cheatsheets.all() });
}

export function useImportCheatsheet() {
  const invalidate = useInvalidateCheatsheets();
  return useMutation({ mutationFn: (body: ImportCheatsheetDto) => importCheatsheet(body), onSuccess: invalidate });
}

export function useUpdateCheatsheet() {
  const invalidate = useInvalidateCheatsheets();
  return useMutation({ mutationFn: ({ id, body }: { id: number; body: UpdateCheatsheetDto }) => updateCheatsheet(id, body), onSuccess: invalidate });
}

export function useSetCheatsheetVisibility() {
  const invalidate = useInvalidateCheatsheets();
  return useMutation({ mutationFn: ({ id, visible }: { id: number; visible: boolean }) => setCheatsheetVisibility(id, visible), onSuccess: invalidate });
}

export function useDeleteCheatsheet() {
  const invalidate = useInvalidateCheatsheets();
  return useMutation({ mutationFn: (id: number) => deleteCheatsheet(id), onSuccess: invalidate });
}
