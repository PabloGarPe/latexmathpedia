// Tamaño de las hileras del feed (Novedades, Lo más visto…). Viven aquí y no en los hooks porque
// la portada (Server Component) los necesita para precargar las mismas queries, y un Server
// Component no puede leer valores de un módulo "use client".
export const PDF_ROW_LIMIT = 10;
export const QUIZ_ROW_LIMIT = 10;
