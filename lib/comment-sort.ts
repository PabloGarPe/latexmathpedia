// Orden de los comentarios de un PDF (#507). Lógica pura: qué orden se ofrece y cuál va por defecto.
export type CommentSortChoice = "recent" | "top"

// Con tan pocos comentarios no hay nada que ordenar: sin selector.
export const SORT_MIN_COMMENTS = 2
// A partir de aquí «Más útiles» es el orden por defecto: con menos, los me gusta aún no dicen nada.
export const TOP_DEFAULT_MIN_COMMENTS = 5

export const COMMENT_SORT_OPTIONS: { value: CommentSortChoice; label: string }[] = [
  { value: "top", label: "Más útiles" },
  { value: "recent", label: "Recientes" },
]

// `total` = raíces publicadas (las respuestas no cuentan). Mientras no se sabe, «Recientes», que es el orden del back
// por defecto y el que ya está pidiendo la página.
export function defaultCommentSort(total: number | undefined): CommentSortChoice {
  return total !== undefined && total >= TOP_DEFAULT_MIN_COMMENTS ? "top" : "recent"
}

export function showCommentSort(total: number | undefined): boolean {
  return total !== undefined && total >= SORT_MIN_COMMENTS
}
