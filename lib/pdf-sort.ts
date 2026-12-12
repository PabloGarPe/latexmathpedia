import type { DisplayPdf } from "@/lib/content/types";
import { compareByRating } from "@/lib/pdf-rating";

export type PdfSortKey = "recent" | "popular" | "rating" | "name";

export type PdfSortOption = {
  key: PdfSortKey;
  label: string;
  compare: (a: DisplayPdf, b: DisplayPdf) => number;
};

// Órdenes del catálogo de PDFs, compartidos por "Explorar todo" (cliente) y por la vista Lista de
// `/apuntes` (servidor, ordena por `?orden=`). Módulo puro: vale en ambos lados.
export const PDF_SORT_OPTIONS: PdfSortOption[] = [
  {
    key: "recent",
    label: "Más recientes",
    compare: (a, b) =>
      new Date(b.lastTimeEdited || 0).getTime() - new Date(a.lastTimeEdited || 0).getTime(),
  },
  { key: "popular", label: "Más vistos", compare: (a, b) => b.viewCount - a.viewCount },
  {
    key: "rating",
    label: "Mejor valorados",
    compare: (a, b) => compareByRating(a.rating, b.rating) || b.viewCount - a.viewCount,
  },
  {
    key: "name",
    label: "Nombre (A-Z)",
    compare: (a, b) => a.title.localeCompare(b.title, "es", { sensitivity: "base", numeric: true }),
  },
];
