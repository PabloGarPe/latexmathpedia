"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createPdf,
  deletePdf,
  getMyPdfVotes,
  getMyRecentPdfs,
  getPdfContent,
  getPdfPreview,
  getPdfById,
  getPdfs,
  getRecentPdfs,
  getPdfRating,
  getRecentSubscribedPdfs,
  getTopPdfs,
  getTopRatedPdfs,
  ratePdf,
  removePdfRating,
  updatePdf,
  type CreatePDFDto,
  type PdfRatingDto,
  type PdfVote,
  type UpdatePDFDto,
  type UploadProgress,
} from "@/lib/api/pdfs";
import { useAuth } from "@/contexts/auth-context";
import { ApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query/keys";
import { PDF_ROW_LIMIT } from "@/lib/feed";
import type { PdfKind } from "@/lib/pdf-kind";

// Se re-exporta para no tocar a quien ya lo importa de aquí.
export { PDF_ROW_LIMIT };

// Las hileras públicas cambian despacio: 2 min de staleTime evita refetch al cambiar de pestaña.
const ROW_STALE_TIME = 2 * 60 * 1000;

export function useRecentPdfs(limit = PDF_ROW_LIMIT, enabled = true) {
  return useQuery({
    queryKey: queryKeys.pdfs.recent(limit),
    queryFn: () => getRecentPdfs(limit),
    enabled,
    staleTime: ROW_STALE_TIME,
  });
}

export function useTopPdfs(limit = PDF_ROW_LIMIT, enabled = true) {
  return useQuery({
    queryKey: queryKeys.pdfs.top(limit),
    queryFn: () => getTopPdfs(limit),
    enabled,
    staleTime: ROW_STALE_TIME,
  });
}

// Hilera "Mejor valorados" (pública); [] si ningún PDF llega al umbral de votos.
export function useTopRatedPdfs(limit = PDF_ROW_LIMIT, enabled = true) {
  return useQuery({
    queryKey: queryKeys.pdfs.topRated(limit),
    queryFn: () => getTopRatedPdfs(limit),
    enabled,
    staleTime: ROW_STALE_TIME,
  });
}

// Apuntes abiertos, del más reciente al más antiguo, con `lastViewedAt` (#506). Solo con sesión. Los comparten
// «Sigue donde lo dejaste» y «¿Te sirvieron?» de Inicio, así que piden siempre lo mismo (`RECENT_PDFS_LIMIT`) y
// es una sola petición. Abrir un PDF la invalida (`useInvalidatePdfViews`, que cubre todo ["pdfs"]).
export const RECENT_PDFS_LIMIT = 20;
export function useMyRecentPdfs(enabled = true) {
  const { isAuthenticated, email } = useAuth();
  return useQuery({
    queryKey: queryKeys.pdfs.recentMe(email, RECENT_PDFS_LIMIT),
    queryFn: () => getMyRecentPdfs(RECENT_PDFS_LIMIT),
    enabled: enabled && isAuthenticated,
    staleTime: ROW_STALE_TIME,
    retry: 1,
  });
}

// Hilera "Novedades de mis asignaturas" (solo con sesión; [] si no hay suscripciones).
export function useRecentSubscribedPdfs(limit = PDF_ROW_LIMIT, enabled = true) {
  const { isAuthenticated, email } = useAuth();
  return useQuery({
    queryKey: queryKeys.pdfs.recentSubscribed(email, limit),
    queryFn: () => getRecentSubscribedPdfs(limit),
    enabled: enabled && isAuthenticated,
    staleTime: ROW_STALE_TIME,
    retry: 1,
  });
}

// Tras abrir un PDF cambian viewCount y las hileras. Se invalida todo lo que cuelga de
// ["pdfs"] salvo el binario (["pdfs", id, "content"]), que está activo en el visor y se
// volvería a pedir (contando otra vista), y la valoración (["pdfs", id, "rating"]): el visor
// la activa justo al llegar el binario (se pediría dos veces) y tras votar ya se gestiona aparte.
export function useInvalidatePdfViews() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({
      queryKey: queryKeys.pdfs.all(),
      predicate: (query) => query.queryKey[2] !== "content" && query.queryKey[2] !== "rating",
    });
    queryClient.invalidateQueries({ queryKey: queryKeys.subjects.all() });
  };
}

export function usePdfs(enabled = true) {
  return useQuery({
    queryKey: queryKeys.pdfs.all(),
    queryFn: () => getPdfs(),
    enabled,
  });
}

// Catálogo de un tipo (#378). Los apuntes comparten clave con `usePdfs`; los otros dos tienen la suya.
export function usePdfsOfKind(kind: PdfKind, enabled = true) {
  return useQuery({
    queryKey: kind === "NOTES" ? queryKeys.pdfs.all() : queryKeys.pdfs.catalog(kind),
    queryFn: () => getPdfs(kind),
    enabled,
  });
}

// Apuntes, ejercicios resueltos y exámenes juntos (el buscador y el listado del admin). `data` sale cuando han
// llegado los apuntes (lo que antes era todo el catálogo) y se completa con los otros tipos a medida que llegan;
// un fallo de ejercicios o exámenes (un back sin #159) no tumba lo demás.
export function useAllPdfs(enabled = true) {
  const notes = usePdfsOfKind("NOTES", enabled);
  const exercises = usePdfsOfKind("EXERCISES", enabled);
  const exams = usePdfsOfKind("EXAM", enabled);
  const data = useMemo(
    () => (notes.data ? [...notes.data, ...(exercises.data ?? []), ...(exams.data ?? [])] : undefined),
    [notes.data, exercises.data, exams.data],
  );
  return {
    data,
    isPending: notes.isPending,
    isLoading: notes.isLoading,
    isError: notes.isError,
    refetch: () => Promise.all([notes.refetch(), exercises.refetch(), exams.refetch()]),
  };
}

// Un PDF de cualquier tipo por su id. Para quien lo busca en el catálogo de apuntes y no lo encuentra (#378).
export function usePdfById(pdfId: number | null | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.pdfs.detail(pdfId ?? -1),
    queryFn: () => getPdfById(pdfId as number),
    enabled: enabled && pdfId != null,
  });
}

// Vista previa pública (ficha del PDF sin sesión).
export function usePdfPreview(pdfId: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.pdfs.preview(pdfId),
    queryFn: () => getPdfPreview(pdfId),
    enabled,
    staleTime: ROW_STALE_TIME,
  });
}

// El binario no se cachea más allá de la vista: gcTime 0 lo suelta en cuanto se desmonta
// el visor, para no dejar copias del PDF en memoria del QueryClient.
export function usePdfContent(pdfId: number, enabled = true) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: queryKeys.pdfs.content(pdfId),
    queryFn: async () => {
      const content = await getPdfContent(pdfId);
      // Pedir el binario con sesión registra la vista, y abrir un PDF cuenta como estudio de hoy
      void queryClient.invalidateQueries({ queryKey: queryKeys.streak.all() });
      // Y da por leído el paso de la ruta de estudio.
      void queryClient.invalidateQueries({ queryKey: queryKeys.studyPath.progressAll(), predicate: (query) => query.queryKey[2] === "progress" });
      // Los apuntes abiertos cuentan para las insignias (se conceden al consultarlas).
      void queryClient.invalidateQueries({ queryKey: queryKeys.badges.all() });
      return content;
    },
    enabled: enabled && Number.isFinite(pdfId),
    gcTime: 0,
    staleTime: Infinity,
  });
}

// Valoración del PDF y mi voto (requiere sesión). Se activa solo cuando ha llegado el binario:
// GET /public/pdf/{pdfId}/content (con sesión) es lo que registra la vista y, si rating se
// pidiera antes, llegaría con cannotVoteReason NOT_VIEWED. Sin reintentos largos: en modo mock
// el back responde 401.
export function usePdfRating(pdfId: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.pdfs.rating(pdfId),
    queryFn: () => getPdfRating(pdfId),
    enabled: enabled && Number.isFinite(pdfId),
    retry: 1,
  });
}

// Mis votos (solo los PDFs votados) en un lote de ids.
export function useMyPdfVotes(pdfIds: number[], enabled = true) {
  const { isAuthenticated, email } = useAuth();
  const idsKey = [...new Set(pdfIds)].sort((a, b) => a - b).join(",");
  return useQuery({
    queryKey: queryKeys.pdfs.myVotes(email, idsKey),
    queryFn: () => getMyPdfVotes(idsKey.split(",").map(Number)),
    enabled: enabled && isAuthenticated && idsKey !== "",
    retry: 1,
  });
}

// Voto 👍/👎: `vote` null retira el voto (DELETE); si no, PUT (vota o cambia). Actualización
// optimista del contador y de myVote; `score` se deja como estaba hasta que responda el back.
export function useVotePdf(pdfId: number) {
  const queryClient = useQueryClient();
  const invalidateViews = useInvalidatePdfViews();
  const key = queryKeys.pdfs.rating(pdfId);
  return useMutation({
    mutationFn: async (vote: PdfVote | null): Promise<PdfRatingDto | undefined> => {
      if (vote !== null) return ratePdf(pdfId, vote);
      await removePdfRating(pdfId);
    },
    onMutate: async (vote) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<PdfRatingDto>(key);
      if (previous) {
        const old = previous.myVote;
        const likeCount = (previous.rating?.likeCount ?? 0) - (old === "LIKE" ? 1 : 0) + (vote === "LIKE" ? 1 : 0);
        const dislikeCount =
          (previous.rating?.dislikeCount ?? 0) - (old === "DISLIKE" ? 1 : 0) + (vote === "DISLIKE" ? 1 : 0);
        queryClient.setQueryData<PdfRatingDto>(key, {
          ...previous,
          myVote: vote,
          rating: { ...previous.rating, likeCount, dislikeCount },
        });
      }
      return { previous };
    },
    onError: (error, _vote, context) => {
      queryClient.setQueryData(key, context?.previous);
      // 403: ya no puede votar (autor o PDF no abierto); se relee para obtener cannotVoteReason.
      if (error instanceof ApiError && error.status === 403) queryClient.invalidateQueries({ queryKey: key });
    },
    onSuccess: (data) => {
      if (data) queryClient.setQueryData(key, data);
      // El 204 del DELETE no trae el resumen recalculado.
      else queryClient.invalidateQueries({ queryKey: key });
      // Votar cuenta para las insignias.
      queryClient.invalidateQueries({ queryKey: queryKeys.badges.all() });
    },
    // Las listas llevan el `rating` de cada PDF, que acaba de cambiar.
    onSettled: invalidateViews,
  });
}

function useInvalidatePdfQueries() {
  const queryClient = useQueryClient();
  return () => {
    // Los prefijos son jerárquicos: esto invalida también los PDFs/temas por asignatura.
    queryClient.invalidateQueries({ queryKey: queryKeys.pdfs.all() });
    queryClient.invalidateQueries({ queryKey: queryKeys.subjects.all() });
  };
}

export function useCreatePdf() {
  const invalidate = useInvalidatePdfQueries();
  return useMutation({
    mutationFn: ({ data, file, onProgress }: { data: CreatePDFDto; file: File; onProgress?: UploadProgress }) =>
      createPdf(data, file, onProgress),
    onSuccess: invalidate,
  });
}

export function useUpdatePdf() {
  const invalidate = useInvalidatePdfQueries();
  return useMutation({
    mutationFn: ({
      pdfId,
      data,
      file,
      onProgress,
    }: {
      pdfId: number;
      data: UpdatePDFDto;
      file?: File;
      onProgress?: UploadProgress;
    }) => updatePdf(pdfId, data, file, onProgress),
    onSuccess: invalidate,
  });
}

export function useDeletePdf() {
  const invalidate = useInvalidatePdfQueries();
  return useMutation({
    mutationFn: (pdfId: number) => deletePdf(pdfId),
    onSuccess: invalidate,
  });
}
