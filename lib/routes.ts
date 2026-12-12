// Ficha de asignatura con el tema desplegado (la página lee `?unit=`).
export function subjectHref(subjectId: number, unitId?: number | null) {
  return unitId != null
    ? `/asignaturas/${subjectId}?unit=${unitId}`
    : `/asignaturas/${subjectId}`
}
