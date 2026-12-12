// Repaso de fallos (GET/POST /attempts/review, backend#77): parámetros de la URL y su traducción
// al back. Lógica pura, sin React.

export const REVIEW_MODES = ["mas-falladas", "al-azar"] as const;
export type ReviewMode = (typeof REVIEW_MODES)[number];

export const REVIEW_SIZES = [10, 20, 30] as const;
export type ReviewSize = (typeof REVIEW_SIZES)[number];

export const DEFAULT_REVIEW_MODE: ReviewMode = "mas-falladas";
export const DEFAULT_REVIEW_SIZE: ReviewSize = 10;

export const REVIEW_MODE_LABEL: Record<ReviewMode, string> = {
  "mas-falladas": "Las que más fallo",
  "al-azar": "Al azar",
};

export const REVIEW_MODE_HINT: Record<ReviewMode, string> = {
  "mas-falladas": "Primero las que has fallado más veces.",
  "al-azar": "Una selección al azar de las que has fallado alguna vez.",
};

export const REVIEW_MODE_API: Record<ReviewMode, "MOST_FAILED" | "ANY_FAILED"> = {
  "mas-falladas": "MOST_FAILED",
  "al-azar": "ANY_FAILED",
};

export type ReviewParams = {
  // null = fallos de todas las asignaturas.
  subjectId: number | null;
  mode: ReviewMode;
  size: ReviewSize;
};

export const REVIEW_PATH = "/cuestionarios/repaso";

export function reviewHref({ subjectId, mode = DEFAULT_REVIEW_MODE, size = DEFAULT_REVIEW_SIZE }: Partial<ReviewParams> = {}) {
  const search = new URLSearchParams();
  if (subjectId != null) search.set("asignatura", String(subjectId));
  search.set("modo", mode);
  search.set("n", String(size));
  return `${REVIEW_PATH}?${search.toString()}`;
}

// Lee `asignatura`, `modo` y `n` de la URL; lo que no sea válido cae al valor por defecto.
export function parseReviewParams(get: (key: string) => string | null): ReviewParams {
  const rawSubject = get("asignatura");
  const subjectId = rawSubject != null && /^\d+$/.test(rawSubject) ? Number(rawSubject) : null;
  const rawMode = get("modo");
  const mode = REVIEW_MODES.find((value) => value === rawMode) ?? DEFAULT_REVIEW_MODE;
  const rawSize = Number(get("n"));
  const size = REVIEW_SIZES.find((value) => value === rawSize) ?? DEFAULT_REVIEW_SIZE;
  return { subjectId, mode, size };
}

export const REVIEW_NOT_COUNTED = "El repaso no cuenta para la clasificación, la liga ni la racha.";
