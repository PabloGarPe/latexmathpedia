"use client";

import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { groupAttempts } from "@/lib/activity";
import {
  createQuiz,
  deleteQuiz,
  getAllQuizzes,
  getMyAttempts,
  getPublicQuizzes,
  getQuiz,
  getRecentQuizzes,
  getRecentSubscribedQuizzes,
  getTopQuizzes,
  getQuizForAttempt,
  getMyStats,
  getQuizLeaderboard,
  getQuizQuestions,
  getQuizStats,
  getQuizQuestionStats,
  getReviewQuestions,
  importQuestions,
  importQuiz,
  setQuizVisibility,
  submitQuizAttempt,
  submitReview,
  updateQuiz,
  type CreateQuizDto,
  type QuestionExportableDto,
  type QuizExportableDto,
  type SubmitQuizAttemptDto,
  type UpdateQuizDto,
} from "@/lib/api/quizzes";
import { useAuth } from "@/contexts/auth-context";
import { queryKeys } from "@/lib/query/keys";
import { QUIZ_ROW_LIMIT } from "@/lib/feed";

// Se re-exporta para no tocar a quien ya lo importa de aquí.
export { QUIZ_ROW_LIMIT };

// Las hileras públicas cambian despacio: 2 min de staleTime evita refetch al cambiar de pestaña.
const ROW_STALE_TIME = 2 * 60 * 1000;

export function useRecentQuizzes(limit = QUIZ_ROW_LIMIT, enabled = true) {
  return useQuery({
    queryKey: queryKeys.quizzes.recent(limit),
    queryFn: () => getRecentQuizzes(limit),
    enabled,
    staleTime: ROW_STALE_TIME,
  });
}

// Hilera "Novedades de mis asignaturas" (solo con sesión; [] si no hay suscripciones).
export function useRecentSubscribedQuizzes(limit = QUIZ_ROW_LIMIT, enabled = true) {
  const { isAuthenticated, email } = useAuth();
  return useQuery({
    queryKey: queryKeys.quizzes.recentSubscribed(email, limit),
    queryFn: () => getRecentSubscribedQuizzes(limit),
    enabled: enabled && isAuthenticated,
    staleTime: ROW_STALE_TIME,
    retry: 1,
  });
}

export function useTopQuizzes(limit = QUIZ_ROW_LIMIT, enabled = true) {
  return useQuery({
    queryKey: queryKeys.quizzes.top(limit),
    queryFn: () => getTopQuizzes(limit),
    enabled,
    staleTime: ROW_STALE_TIME,
  });
}

export function usePublicQuizzes(enabled = true) {
  return useQuery({
    queryKey: queryKeys.quizzes.all(),
    queryFn: getPublicQuizzes,
    enabled,
  });
}

// Listado del admin (incluye ocultos). Clave propia para no mezclarse con el público.
export function useAllQuizzes(enabled = true) {
  return useQuery({
    queryKey: queryKeys.quizzes.catalog(),
    queryFn: getAllQuizzes,
    enabled,
  });
}

export function useQuiz(id: number | null | undefined) {
  return useQuery({
    queryKey: queryKeys.quizzes.detail(id ?? -1),
    queryFn: () => getQuiz(id as number),
    enabled: id != null,
  });
}

export function useQuizForAttempt(id: number | null | undefined) {
  return useQuery({
    queryKey: queryKeys.quizzes.attempt(id ?? -1),
    queryFn: () => getQuizForAttempt(id as number),
    enabled: id != null,
  });
}

export function useSubmitQuizAttempt(quizId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SubmitQuizAttemptDto) => submitQuizAttempt(quizId, body),
    // El intento ya está guardado cuando responde el back, así que refrescar ahora trae el
    // attemptCount actualizado sin carrera. Se excluye ["quizzes", id, "attempt"]: está activo
    // en la pantalla de resultado y volver a pedirlo cambiaría las preguntas bajo los pies.
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.attempts.all() });
      queryClient.invalidateQueries({
        queryKey: queryKeys.quizzes.all(),
        predicate: (query) => query.queryKey[2] !== "attempt",
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.subjects.all() });
      // Entregar un cuestionario cuenta como estudio de hoy
      queryClient.invalidateQueries({ queryKey: queryKeys.streak.all() });
      // Y mueve el progreso de la ruta de estudio (mejor nota ≥ la mínima del paso).
      queryClient.invalidateQueries({ queryKey: queryKeys.studyPath.progressAll(), predicate: (query) => query.queryKey[2] === "progress" });
      // Y puede dar insignias (se conceden al consultarlas): `BadgeWatcher` avisa de las nuevas.
      queryClient.invalidateQueries({ queryKey: queryKeys.badges.all() });
      // Y mueve las ligas del mes (tu puesto y la clasificación).
      queryClient.invalidateQueries({ queryKey: queryKeys.leagues.all() });
    },
  });
}

// Preguntas de un repaso de fallos. Cada repaso pide preguntas nuevas: sin caché entre visitas
// (`gcTime` 0) y sin refetch mientras se responde (cambiaría las preguntas bajo los pies; en
// «al azar» saldrían otras). Para «Otro repaso» se cambia `round`.
export function useReviewQuestions(
  params: { subjectId: number | null; mode: "MOST_FAILED" | "ANY_FAILED"; limit: number },
  round: number,
  enabled: boolean,
) {
  return useQuery({
    queryKey: queryKeys.review.questions(params.subjectId, params.mode, params.limit, round),
    queryFn: () =>
      getReviewQuestions({ subjectId: params.subjectId ?? undefined, mode: params.mode, limit: params.limit }),
    enabled,
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });
}

// Corregir el repaso no guarda nada en el back, así que no hay nada que invalidar.
export function useSubmitReview() {
  return useMutation({ mutationFn: (body: SubmitQuizAttemptDto) => submitReview(body) });
}

export function useMyAttempts(page: number, size = 10) {
  return useQuery({
    queryKey: queryKeys.attempts.page(page, size),
    queryFn: () => getMyAttempts(page, size),
    // Al cambiar de página se sigue viendo la anterior hasta que llega la nueva (sin parpadeo).
    placeholderData: keepPreviousData,
  });
}

// Historial completo para agrupar por cuestionario (/perfil/actividad, #413). El back solo
// pagina, así que se bajan las páginas una tras otra hasta el tope: 10 × 50 intentos. Pasado el
// tope `truncated` avisa de que faltan los más antiguos. Provisional: lo sustituye el resumen por
// cuestionario del back (mathtexpedia-backend#154).
export const ATTEMPTS_HISTORY_PAGE_SIZE = 50;
export const ATTEMPTS_HISTORY_MAX_PAGES = 10;

// `enabled` en false (sin sesión: la ficha de asignatura es pública) no pide nada.
export function useAttemptsHistory(enabled = true) {
  const query = useInfiniteQuery({
    enabled,
    queryKey: [...queryKeys.attempts.all(), "history", ATTEMPTS_HISTORY_PAGE_SIZE],
    queryFn: ({ pageParam }) => getMyAttempts(pageParam, ATTEMPTS_HISTORY_PAGE_SIZE),
    initialPageParam: 0,
    getNextPageParam: (last, pages) =>
      pages.length < ATTEMPTS_HISTORY_MAX_PAGES && pages.length < (last.totalPages ?? 0) ? pages.length : undefined,
  });
  const { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = query;
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage]);

  const pages = query.data?.pages;
  const attempts = useMemo(() => pages?.flatMap((page) => page.content ?? []) ?? [], [pages]);
  const total = query.data?.pages[0]?.totalElements ?? 0;
  return {
    attempts,
    // Todos los intentos están cargados: las cifras agrupadas son exactas.
    complete: query.isSuccess && !hasNextPage && !isFetchNextPageError && attempts.length >= total,
    truncated: query.isSuccess && !hasNextPage && attempts.length < total,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

// Estado personal de cada cuestionario (intentos y mejor nota). Provisional: sale de agrupar el historial
// de intentos en el cliente, igual que /perfil/actividad, hasta que exista `GET /me/quiz-stats`
// (mathtexpedia-backend#154); entonces solo cambia este hook. `status` no tiene entrada de un cuestionario
// sin intentos. Si el historial viene truncado se usa lo que hay.
export type QuizStatus = { best: number | null; count: number };

export function useQuizStatus(enabled = true) {
  const { attempts, isLoading, isError, truncated } = useAttemptsHistory(enabled);
  const status = useMemo(
    () => new Map<number, QuizStatus>(groupAttempts(attempts).map((item) => [item.quizId, { best: item.best, count: item.count }])),
    [attempts],
  );
  return { status, isLoading: enabled && isLoading, isError, truncated };
}

export function useMyStats(enabled = true) {
  return useQuery({
    queryKey: queryKeys.attempts.stats(),
    queryFn: getMyStats,
    enabled,
  });
}

export function useQuizStats(quizId: number | null | undefined) {
  return useQuery({
    queryKey: queryKeys.quizzes.stats(quizId ?? -1),
    queryFn: () => getQuizStats(quizId as number),
    enabled: quizId != null,
  });
}

export function useQuizLeaderboard(quizId: number | null | undefined, page: number, size = 10) {
  return useQuery({
    queryKey: queryKeys.quizzes.leaderboard(quizId ?? -1, page, size),
    queryFn: () => getQuizLeaderboard(quizId as number, page, size),
    enabled: quizId != null,
  });
}

// --- Administración (T-17 parte 2) ---

export function useQuizQuestions(quizId: number | null | undefined) {
  return useQuery({
    queryKey: queryKeys.quizzes.questions(quizId ?? -1),
    queryFn: () => getQuizQuestions(quizId as number),
    enabled: quizId != null,
  });
}

// Solo con admin. El back no las da hasta tenerlas desplegadas: si el endpoint falla, el editor sigue sin ellas.
export function useQuizQuestionStats(quizId: number | null | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.quizzes.questionStats(quizId ?? -1),
    queryFn: () => getQuizQuestionStats(quizId as number),
    enabled: quizId != null && enabled,
    retry: false,
  });
}

export function useCreateQuiz() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateQuizDto) => createQuiz(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.quizzes.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.subjects.all() });
    },
  });
}

export function useUpdateQuiz() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: UpdateQuizDto }) => updateQuiz(id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.quizzes.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.subjects.all() });
    },
  });
}

export function useDeleteQuiz() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteQuiz(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.quizzes.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.subjects.all() });
    },
  });
}

// Importa un cuestionario completo. Con `publish` true queda visible (y el back notifica a todos);
// con false, oculto. Invalida como las demás mutaciones de cuestionarios: listados (admin y
// públicos), hileras del feed y las asignaturas (cada una lista sus cuestionarios).
export function useImportQuiz() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      subjectId,
      subjectUnitId,
      publish,
      body,
    }: {
      subjectId: number;
      subjectUnitId: number | null;
      publish: boolean;
      body: QuizExportableDto;
    }) => importQuiz(subjectId, subjectUnitId, publish, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.quizzes.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.subjects.all() });
    },
  });
}

// Añade preguntas (con sus opciones) al final de un cuestionario existente, todo o nada. Invalida
// las preguntas del quiz y el quiz entero (["quizzes", id] cubre también el "para intento", así el
// alumno ve las nuevas) y las asignaturas. Las opciones de las preguntas nuevas aún no están en
// caché (["questions", id, "options"]), así que no hay nada que refrescar ahí.
export function useImportQuestions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ quizId, questions }: { quizId: number; questions: QuestionExportableDto[] }) =>
      importQuestions(quizId, questions),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.quizzes.questions(variables.quizId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.quizzes.detail(variables.quizId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.quizzes.questionStats(variables.quizId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.subjects.all() });
    },
  });
}

// Cambia el estado de publicación. Invalida todo lo de cuestionarios (listados, hileras y
// asignaturas) porque lo que ve el alumno cambia.
export function useSetQuizVisibility() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, visible }: { id: number; visible: boolean }) => setQuizVisibility(id, visible),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.quizzes.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.subjects.all() });
    },
  });
}
