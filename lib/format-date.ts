// Fecha de un PDF. Fuera de los componentes cliente porque también la usa la ficha del servidor;
// la zona horaria fija evita que el HTML del servidor y el del navegador difieran de día.
export const formatPdfDate = (iso?: string | null, options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) => {
  if (!iso) return null
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString("es-ES", { timeZone: "Europe/Madrid", ...options })
}
