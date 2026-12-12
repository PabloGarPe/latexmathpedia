// Ficha de asignatura con el tema desplegado (la página lee `?unit=`).
export function subjectHref(subjectId: number, unitId?: number | null) {
  return unitId != null
    ? `/dashboard/subjects/${subjectId}?unit=${unitId}`
    : `/dashboard/subjects/${subjectId}`
}
