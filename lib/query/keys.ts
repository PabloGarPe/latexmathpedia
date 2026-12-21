import type { PdfKind } from "@/lib/pdf-kind";

// Query keys centralizadas para TanStack Query.
// Las claves son jerárquicas: invalidar un prefijo (p. ej. ["subjects"]) invalida también
// las claves más específicas que cuelgan de él (p. ej. ["subjects", 3, "units"]).
export const queryKeys = {
  subjects: {
    all: () => ["subjects"] as const,
    // Catálogo filtrado (GET /public/subject con degreeId/year/semester/unassigned). Sin filtros
    // se usa `all()`. Cuelga de ["subjects"]: lo cubren las invalidaciones de asignaturas.
    filtered: (filters: { degreeId?: number; year?: number; semester?: number; unassigned?: boolean }) =>
      ["subjects", "filtered", filters] as const,
    detail: (subjectId: number) => ["subjects", subjectId] as const,
    units: (subjectId: number) => ["subjects", subjectId, "units"] as const,
    // Apuntes (sin tipo, la clave de siempre) o, con `kind` (#378), ejercicios resueltos o exámenes: cada tipo es
    // su propia consulta y la raíz `["subjects", id, "pdfs"]` las invalida todas.
    pdfs: (subjectId: number, kind: PdfKind = "NOTES") =>
      kind === "NOTES"
        ? (["subjects", subjectId, "pdfs"] as const)
        : (["subjects", subjectId, "pdfs", kind] as const),
    quizzes: (subjectId: number) => ["subjects", subjectId, "quizzes"] as const,
    publicQuizzes: (subjectId: number) => ["subjects", subjectId, "quizzes", "public"] as const,
  },
  // Grados y planes de estudio (públicos). El plan embebe SubjectDto, así que los cambios de
  // asignatura invalidan también ["degrees"].
  degrees: {
    all: () => ["degrees"] as const,
    detail: (degreeId: number) => ["degrees", degreeId] as const,
    curriculum: (degreeId: number, filters: { year?: number; semester?: number } = {}) =>
      ["degrees", degreeId, "curriculum", filters] as const,
  },
  pdfs: {
    all: () => ["pdfs"] as const,
    // Catálogo de ejercicios resueltos o exámenes (#378); el de apuntes es `all()`. Cuelgan de ["pdfs"].
    catalog: (kind: PdfKind) => ["pdfs", "catalog", kind] as const,
    // Ficha de un PDF de cualquier tipo (GET /public/pdf/{id}).
    detail: (pdfId: number) => ["pdfs", pdfId] as const,
    content: (pdfId: number) => ["pdfs", pdfId, "content"] as const,
    preview: (pdfId: number) => ["pdfs", pdfId, "preview"] as const,
    // Hileras del feed.
    recent: (limit: number) => ["pdfs", "recent", limit] as const,
    // De mis asignaturas (por usuario). Cuelga de ["pdfs"]: lo cubren las invalidaciones de vistas.
    recentSubscribed: (userKey: string, limit: number) => ["pdfs", "recent-subscribed", userKey, limit] as const,
    top: (limit: number) => ["pdfs", "top", limit] as const,
    // Apuntes abiertos por el usuario (`/pdf/recent/me`, #506). Lleva el email en la clave para no servir la
    // caché de otra sesión y cuelga de ["pdfs"]: abrir un PDF la invalida.
    recentMe: (userKey: string, limit: number) => ["pdfs", "recent-me", userKey, limit] as const,
    // Hilera "Mejor valorados" (pública). Cuelga de ["pdfs"]: la cubren las invalidaciones de listas.
    topRated: (limit: number) => ["pdfs", "top-rated", limit] as const,
    // Valoración del PDF y mi voto (visor). Se gestiona aparte de las listas: ver useVotePdf.
    rating: (pdfId: number) => ["pdfs", pdfId, "rating"] as const,
    // Mis votos en un lote (tarjeta "¿Te sirvieron?" de Inicio). Cuelga de ["pdfs"]: votar la refresca.
    myVotes: (userKey: string, idsKey: string) => ["pdfs", "my-votes", userKey, idsKey] as const,
  },
  // Chuletas (#379). Todo cuelga de ["cheatsheets"]: publicar, ocultar, editar, importar o borrar la invalidan.
  cheatsheets: {
    all: () => ["cheatsheets"] as const,
    catalog: () => ["cheatsheets", "catalog"] as const,
    // Listado público de una asignatura (solo visibles) y el del admin (con las ocultas).
    ofSubject: (subjectId: number) => ["cheatsheets", "subject", subjectId] as const,
    adminOfSubject: (subjectId: number) => ["cheatsheets", "admin", subjectId] as const,
    // Contenido completo. El del admin (GET /cheatsheet/{id}, también ocultas) es distinto del público.
    content: (id: number) => ["cheatsheets", id, "content"] as const,
    adminContent: (id: number) => ["cheatsheets", id, "admin-content"] as const,
  },
  quizzes: {
    all: () => ["quizzes"] as const,
    // Catálogo completo del admin (GET /quiz, incluye ocultos); distinto del público.
    catalog: () => ["quizzes", "catalog"] as const,
    // Hileras del feed (públicas, sin clave por usuario).
    recent: (limit: number) => ["quizzes", "recent", limit] as const,
    recentSubscribed: (userKey: string, limit: number) => ["quizzes", "recent-subscribed", userKey, limit] as const,
    top: (limit: number) => ["quizzes", "top", limit] as const,
    detail: (quizId: number) => ["quizzes", quizId] as const,
    attempt: (quizId: number) => ["quizzes", quizId, "attempt"] as const,
    questions: (quizId: number) => ["quizzes", quizId, "questions"] as const,
    stats: (quizId: number) => ["quizzes", quizId, "stats"] as const,
    // Estadísticas de acierto por pregunta (admin, #490). Es distinta de `stats` (las del alumno). La raíz
    // sin id sirve para invalidarlas todas: las mutaciones de opciones no saben a qué cuestionario pertenecen.
    questionStatsAll: () => ["quizzes", "question-stats"] as const,
    questionStats: (quizId: number) => ["quizzes", "question-stats", quizId] as const,
    leaderboard: (quizId: number, page: number, size: number) => ["quizzes", quizId, "leaderboard", page, size] as const,
  },
  // Ligas mensuales por asignatura (requieren sesión). `month` undefined = mes en curso.
  leagues: {
    all: () => ["leagues"] as const,
    page: (subjectId: number, month: string | undefined, page: number, size: number) =>
      ["leagues", subjectId, "page", month ?? "current", page, size] as const,
    me: (subjectId: number, month: string | undefined) => ["leagues", subjectId, "me", month ?? "current"] as const,
  },
  // Racha de estudio del usuario (requiere sesión). Se refresca al entregar un cuestionario o abrir un PDF.
  streak: {
    all: () => ["streak"] as const,
    me: () => ["streak", "me"] as const,
  },
  // Insignias y nivel (requieren sesión). Se refrescan al entregar un cuestionario, abrir o votar un PDF.
  // Ruta de estudio por asignatura (#391). `progress` es el del usuario (requiere sesión) y se refresca al
  // entregar un cuestionario o abrir un PDF; `progressAll` los cubre todos.
  studyPath: {
    all: () => ["study-path"] as const,
    public: (subjectId: number) => ["study-path", subjectId, "public"] as const,
    admin: (subjectId: number) => ["study-path", subjectId, "admin"] as const,
    progress: (subjectId: number) => ["study-path", subjectId, "progress"] as const,
    progressAll: () => ["study-path"] as const,
    // Resumen de varias asignaturas. El tercer elemento es «progress» para que lo invalide lo mismo que al progreso.
    mine: (subjectIds: number[]) => ["study-path", "mine", "progress", subjectIds.join(",")] as const,
  },
  badges: {
    all: () => ["badges"] as const,
    me: () => ["badges", "me"] as const,
    user: (userId: number) => ["badges", "user", userId] as const,
  },
  // Repaso de fallos (requiere sesión). Raíz propia para que ninguna invalidación de intentos o
  // cuestionarios lo refresque con el repaso a medias: `round` cambia al pedir «Otro repaso».
  review: {
    questions: (subjectId: number | null, mode: string, limit: number, round: number) =>
      ["review", subjectId, mode, limit, round] as const,
  },
  // Simulacros de examen (#390, requieren sesión). `mine(undefined)` = el historial de todas las asignaturas.
  simulations: {
    all: () => ["simulations"] as const,
    mine: (subjectId?: number) => ["simulations", "mine", subjectId ?? "all"] as const,
  },
  questions: {
    options: (questionId: number) => ["questions", questionId, "options"] as const,
  },
  attempts: {
    all: () => ["attempts"] as const,
    stats: () => ["attempts", "stats"] as const,
    // Estado personal por cuestionario (`GET /me/quiz-stats`, #505). Cuelga de `["attempts"]`, así que
    // entregar un cuestionario (que invalida `all()`) lo refresca junto al resto.
    quizStats: (subjectId?: number, quizIds?: number[]) =>
      ["attempts", "quiz-stats", subjectId ?? "all", quizIds?.join(",") ?? "all"] as const,
    // Intentos de un cuestionario (`GET /quiz/{id}/attempts`).
    ofQuiz: (quizId: number) => ["attempts", "quiz", quizId] as const,
  },
  profile: {
    me: () => ["profile", "me"] as const,
  },
  // Foto de perfil (blob). La versión (avatarUpdatedAt) va en la clave: al cambiar se descarga
  // de nuevo. Invalidar ["avatar", userId] cubre todas las versiones de un usuario.
  avatars: {
    user: (userId: number) => ["avatar", userId] as const,
    version: (userId: number, version: string) => ["avatar", userId, version] as const,
  },
  // Asignaturas suscritas del usuario de la sesión (se vacía con queryClient.clear() al salir).
  subscriptions: {
    all: () => ["me", "subscriptions"] as const,
    // Cuelga de `all()`: invalidar las suscripciones a asignaturas refresca también las de curso.
    courses: () => ["me", "subscriptions", "courses"] as const,
  },
  // Por usuario: al cerrar sesión se vacía la caché (queryClient.clear()).
  notifications: {
    all: () => ["notifications"] as const,
    unreadCount: () => ["notifications", "unread-count"] as const,
    // Prefijo de todos los listados (desplegable y página completa).
    lists: () => ["notifications", "list"] as const,
    list: (unreadOnly: boolean, size: number) => ["notifications", "list", unreadOnly, size] as const,
    // Página completa (scroll infinito).
    infinite: (unreadOnly: boolean, category?: string) =>
      ["notifications", "list", "infinite", unreadOnly, category ?? null] as const,
    preferences: () => ["notifications", "preferences"] as const,
  },
  // Comentarios de PDFs. Todo lo público de un PDF cuelga de pdf(pdfId): invalidarlo refresca
  // raíces, respuestas y "mis comentarios" de ese PDF a la vez (pdfs() = el de todos los PDFs).
  // Fuera de esa rama: contexto (por comentario), likes (por usuario), config y admin (cola +
  // estado de moderación). Las de usuario llevan su email (como topMe) para no mezclar sesiones.
  comments: {
    all: () => ["comments"] as const,
    pdfs: () => ["comments", "pdf"] as const,
    pdf: (pdfId: number) => ["comments", "pdf", pdfId] as const,
    // Raíces paginadas (infinita), una consulta por orden (#507: «recent» y «top» no mezclan páginas). `roots`
    // es el prefijo de las dos: sirve para invalidarlas juntas.
    roots: (pdfId: number) => ["comments", "pdf", pdfId, "roots"] as const,
    rootsSorted: (pdfId: number, sort: "recent" | "top") => ["comments", "pdf", pdfId, "roots", sort] as const,
    // Respuestas de una raíz (infinita). Prefijo: replies(pdfId) cubre todas las del PDF.
    replies: (pdfId: number) => ["comments", "pdf", pdfId, "replies"] as const,
    repliesOf: (pdfId: number, rootId: number) => ["comments", "pdf", pdfId, "replies", rootId] as const,
    mine: (userKey: string, pdfId: number) => ["comments", "pdf", pdfId, "mine", userKey] as const,
    // Comentario destacado ({ root, target }); público.
    context: (commentId: number) => ["comments", "context", commentId] as const,
    config: () => ["comments", "config"] as const,
    // Ids que le gustan al usuario. Prefijo likes(userKey) cubre todas las consultas del usuario;
    // `idsKey` son los ids pedidos, ordenados y unidos por comas.
    likes: (userKey: string) => ["comments", "likes", userKey] as const,
    likesFor: (userKey: string, idsKey: string) => ["comments", "likes", userKey, idsKey] as const,
    // Prefijo de la cola y del estado de moderación (invalidarlo refresca ambos).
    admin: () => ["comments", "admin"] as const,
    // `statusesKey`: estados ordenados y unidos por comas.
    adminQueue: (statusesKey: string) => ["comments", "admin", "queue", statusesKey] as const,
    moderationStatus: () => ["comments", "admin", "moderation-status"] as const,
  },
  users: {
    search: (term: string) => ["users", "search", term] as const,
  },
  tools: {
    index: () => ["tools", "index"] as const,
  },
  blog: {
    index: () => ["blog", "index"] as const,
  },
} as const;
