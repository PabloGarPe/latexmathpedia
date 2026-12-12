import type { PublicPdf, PublicQuiz, PublicSubject } from "@/lib/api/server";
import { toDisplayPdf, type DisplayPdf } from "@/lib/content/types";
import { PDF_SORT_OPTIONS, type PdfSortKey } from "@/lib/pdf-sort";

// Lógica pura de `/apuntes` (catálogo paginado, #410): lee la query de la URL, filtra, agrupa por
// asignatura y tema y corta la página. Se ejecuta en el servidor, de modo que el componente solo
// recibe los bloques o apuntes de la página y no el catálogo entero.

export const SUBJECTS_PER_PAGE = 6;
export const LIST_PER_PAGE = 24;
// Temas que se muestran por asignatura en la vista "Por asignatura"; el resto se ve en su ficha.
export const MAX_UNITS_PER_SUBJECT = 6;

export type ApuntesView = "asignaturas" | "lista";
export const DEFAULT_SORT: PdfSortKey = "recent";

export type ApuntesQuery = {
  grado?: number;
  // Solo con `grado` (un curso no tiene sentido sin grado).
  curso?: number;
  asignatura?: number;
  orden: PdfSortKey;
  vista: ApuntesView;
  pagina: number;
};

type RawParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

function positiveInt(value: string | undefined): number | undefined {
  if (value == null || !/^\d+$/.test(value)) return undefined;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : undefined;
}

// Un valor desconocido de `grado`, `curso`, `orden` o `vista` se ignora como si no estuviera.
// Una `pagina` presente pero que no es un entero positivo no existe: `null` (la página da 404).
export function parseApuntesQuery(raw: RawParams): ApuntesQuery | null {
  const paginaRaw = first(raw.pagina);
  const pagina = paginaRaw === undefined ? 1 : positiveInt(paginaRaw);
  if (pagina === undefined) return null;

  const grado = positiveInt(first(raw.grado));
  const orden = PDF_SORT_OPTIONS.find((option) => option.key === first(raw.orden))?.key ?? DEFAULT_SORT;
  return {
    grado,
    curso: grado != null ? positiveInt(first(raw.curso)) : undefined,
    asignatura: positiveInt(first(raw.asignatura)),
    orden,
    vista: first(raw.vista) === "lista" ? "lista" : "asignaturas",
    pagina,
  };
}

// URL de una combinación de filtros, sin los valores por defecto (`/apuntes` limpio).
export function apuntesHref(query: Partial<ApuntesQuery>): string {
  const params = new URLSearchParams();
  if (query.grado != null) params.set("grado", String(query.grado));
  if (query.grado != null && query.curso != null) params.set("curso", String(query.curso));
  if (query.asignatura != null) params.set("asignatura", String(query.asignatura));
  if (query.vista === "lista") params.set("vista", "lista");
  if (query.vista === "lista" && query.orden && query.orden !== DEFAULT_SORT) params.set("orden", query.orden);
  if (query.pagina != null && query.pagina > 1) params.set("pagina", String(query.pagina));
  const search = params.toString();
  return search ? `/apuntes?${search}` : "/apuntes";
}

// Canonical de una página: lleva `vista` y `pagina` (cada una lista un conjunto distinto de
// apuntes) pero no los filtros ni el orden, como el resto del catálogo (#377).
export function apuntesCanonical(query: ApuntesQuery): string {
  return apuntesHref({ vista: query.vista, pagina: query.pagina });
}

export const hasFilters = (query: ApuntesQuery) =>
  query.grado != null || query.curso != null || query.asignatura != null;

export type SubjectOption = {
  id: number;
  name: string;
  placements: { degreeId: number; year?: number }[];
};

// Una asignatura encaja con el grado (y curso) si está colocada ahí.
export function matchesPlacement(subject: SubjectOption, grado?: number, curso?: number): boolean {
  if (grado == null) return true;
  return subject.placements.some(
    (placement) => placement.degreeId === grado && (curso == null || placement.year === curso),
  );
}

export type UnitGroup = { id: number | null; name: string; pdfs: DisplayPdf[] };

export type SubjectBlock = {
  id: number;
  name: string;
  // Primera colocación ("Matemáticas · 2.º") y cuántas más tiene la asignatura.
  placements: { label: string; more: number };
  pdfCount: number;
  quizCount: number;
  // «General» (sin tema) primero y luego los temas por posición; como mucho MAX_UNITS_PER_SUBJECT temas.
  units: UnitGroup[];
  hiddenUnits: number;
};

export type ApuntesPage = {
  query: ApuntesQuery;
  totalPages: number;
  // Totales del catálogo completo (para la introducción) y de lo filtrado.
  catalog: { pdfs: number; subjects: number };
  matches: { pdfs: number; subjects: number };
  // Para los selectores: solo asignaturas con apuntes.
  subjectOptions: SubjectOption[];
  blocks: SubjectBlock[];
  list: DisplayPdf[];
};

const collator = new Intl.Collator("es", { sensitivity: "base", numeric: true });

// "Informática · 3.º": el grado sin el «Grado en» (la cabecera es corta) y el curso.
function placementLabel(subject: PublicSubject | undefined, grado?: number, curso?: number) {
  const seen = new Set<string>();
  const labels: string[] = [];
  for (const placement of subject?.placements ?? []) {
    if (grado != null && placement.degreeId !== grado) continue;
    if (curso != null && placement.year !== curso) continue;
    const label = [placement.degreeName?.replace(/^Grado en /i, ""), placement.year != null ? `${placement.year}.º` : null]
      .filter(Boolean)
      .join(" · ");
    if (label && !seen.has(label)) {
      seen.add(label);
      labels.push(label);
    }
  }
  return { label: labels[0] ?? "", more: Math.max(0, labels.length - 1) };
}

function groupUnits(pdfs: DisplayPdf[]): UnitGroup[] {
  const general: DisplayPdf[] = [];
  const byUnit = new Map<number, UnitGroup & { position: number }>();
  for (const pdf of pdfs) {
    if (pdf.subjectUnitId == null) {
      general.push(pdf);
      continue;
    }
    const group = byUnit.get(pdf.subjectUnitId) ?? {
      id: pdf.subjectUnitId,
      name: pdf.subjectUnitName ?? "Tema",
      position: pdf.subjectUnitPosition ?? 0,
      pdfs: [],
    };
    group.pdfs.push(pdf);
    byUnit.set(pdf.subjectUnitId, group);
  }
  // Por `position` y, a igualdad, por id (orden de creación), igual que `sortUnits`.
  const units = [...byUnit.values()].sort((a, b) => a.position - b.position || (a.id ?? 0) - (b.id ?? 0));
  const byName = (a: DisplayPdf, b: DisplayPdf) => collator.compare(a.title, b.title);
  return [
    ...(general.length > 0 ? [{ id: null, name: "General", pdfs: general.sort(byName) }] : []),
    ...units.map(({ id, name, pdfs: unitPdfs }) => ({ id, name, pdfs: unitPdfs.sort(byName) })),
  ];
}

export function buildApuntesPage(
  data: { pdfs: PublicPdf[]; subjects: PublicSubject[]; quizzes: PublicQuiz[] },
  query: ApuntesQuery,
): ApuntesPage {
  const display = data.pdfs.map((pdf, index) => toDisplayPdf(pdf, index));
  const subjectsById = new Map(data.subjects.map((subject) => [subject.id, subject]));

  const pdfsBySubject = new Map<number, DisplayPdf[]>();
  for (const pdf of display) {
    if (pdf.subjectId == null) continue;
    const list = pdfsBySubject.get(pdf.subjectId) ?? [];
    list.push(pdf);
    pdfsBySubject.set(pdf.subjectId, list);
  }
  const quizzesBySubject = new Map<number, number>();
  for (const quiz of data.quizzes) {
    const id = quiz.subject?.id;
    if (id != null) quizzesBySubject.set(id, (quizzesBySubject.get(id) ?? 0) + 1);
  }

  const subjectOptions: SubjectOption[] = [...pdfsBySubject].map(([id, pdfs]) => ({
    id,
    name: subjectsById.get(id)?.name ?? pdfs[0].subjectName ?? "Asignatura",
    placements: (subjectsById.get(id)?.placements ?? []).flatMap((placement) =>
      placement.degreeId != null ? [{ degreeId: placement.degreeId, year: placement.year }] : [],
    ),
  }));
  subjectOptions.sort((a, b) => collator.compare(a.name, b.name));

  const visibleSubjects = subjectOptions.filter(
    (subject) =>
      (query.asignatura == null || subject.id === query.asignatura) &&
      matchesPlacement(subject, query.grado, query.curso),
  );
  const visibleIds = new Set(visibleSubjects.map((subject) => subject.id));
  const matchingPdfs = display.filter((pdf) => pdf.subjectId != null && visibleIds.has(pdf.subjectId));

  const base = {
    query,
    catalog: { pdfs: display.length, subjects: subjectOptions.length },
    matches: { pdfs: matchingPdfs.length, subjects: visibleSubjects.length },
    subjectOptions,
  };

  if (query.vista === "lista") {
    const compare = (PDF_SORT_OPTIONS.find((option) => option.key === query.orden) ?? PDF_SORT_OPTIONS[0]).compare;
    const sorted = [...matchingPdfs].sort(compare);
    const start = (query.pagina - 1) * LIST_PER_PAGE;
    return {
      ...base,
      totalPages: Math.max(1, Math.ceil(sorted.length / LIST_PER_PAGE)),
      blocks: [],
      list: sorted.slice(start, start + LIST_PER_PAGE),
    };
  }

  const start = (query.pagina - 1) * SUBJECTS_PER_PAGE;
  const blocks = visibleSubjects.slice(start, start + SUBJECTS_PER_PAGE).map((subject): SubjectBlock => {
    const pdfs = pdfsBySubject.get(subject.id) ?? [];
    const groups = groupUnits(pdfs);
    const general = groups.filter((group) => group.id == null);
    const units = groups.filter((group) => group.id != null);
    return {
      id: subject.id,
      name: subject.name,
      placements: placementLabel(subjectsById.get(subject.id), query.grado, query.curso),
      pdfCount: pdfs.length,
      quizCount: quizzesBySubject.get(subject.id) ?? 0,
      units: [...general, ...units.slice(0, MAX_UNITS_PER_SUBJECT)],
      hiddenUnits: Math.max(0, units.length - MAX_UNITS_PER_SUBJECT),
    };
  });
  return {
    ...base,
    totalPages: Math.max(1, Math.ceil(visibleSubjects.length / SUBJECTS_PER_PAGE)),
    blocks,
    list: [],
  };
}
