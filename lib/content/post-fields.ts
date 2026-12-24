// Lo que cada entrada del blog dice de sí misma en el frontmatter (#695). Puro: vale en cliente, servidor y tests.

export const POST_KINDS = ["idea", "apuntes", "ejercicios"] as const
export type PostKind = (typeof POST_KINDS)[number]

export const POST_KIND_LABELS: Record<PostKind, string> = { idea: "Idea", apuntes: "Apuntes en web", ejercicios: "Ejercicios resueltos" }

export const MAX_QUESTION = 70

export const isPostKind = (value: unknown): value is PostKind => POST_KINDS.includes(value as PostKind)

// Series de las curiosidades (#753): ideas para cualquiera, que no son de ninguna asignatura. En el orden del menú.
export const THEME_LABELS = {
  secretos: "Secretos y contraseñas",
  errores: "Mensajes que se arreglan solos",
  internet: "Buscar, corregir y recomendar",
  media: "Por qué caben tus fotos y tu música",
  ia: "Cómo aprende una red neuronal",
  azar: "El azar engaña",
  dibujo: "Se entiende con un dibujo",
  cruce: "Una idea, muchas asignaturas",
  vida: "Matemáticas para decidir",
  guias: "Guías para la carrera",
} as const
export type Theme = keyof typeof THEME_LABELS

// El número con el que `getSubjectTheme` da su color a una serie, como el id de una asignatura.
export const themeTone = (theme: Theme | undefined) => (theme ? Object.keys(THEME_LABELS).indexOf(theme) : undefined)

const isTheme = (value: unknown): value is Theme => typeof value === "string" && Object.hasOwn(THEME_LABELS, value)

export type PostFields = {
  kind: PostKind
  // Solo en las curiosidades: su serie. Con ella, la entrada sale en su pestaña y no entre las ideas.
  theme?: Theme
  // El titular de una idea en los listados; el `title` sigue siendo el `<h1>` y el título en Google.
  question?: string
  // Qué hay dentro, para las filas de apuntes y ejercicios: la asignatura y el tema o la parte ya salen al lado.
  topic?: string
  // Temas del backend (ids de producción) a los que acompaña; uno que ya no exista se ignora al pintar.
  units: number[]
}

export function postFields(data: Record<string, unknown>): PostFields {
  return {
    kind: isPostKind(data.kind) ? data.kind : "idea",
    ...(typeof data.question === "string" && { question: data.question }),
    ...(typeof data.topic === "string" && { topic: data.topic }),
    ...(isTheme(data.theme) && { theme: data.theme }),
    units: Array.isArray(data.units) ? data.units.filter((id): id is number => Number.isInteger(id)) : [],
  }
}

// Fallos del frontmatter de una entrada; los comprueba un test con todas.
export function postFieldIssues(data: Record<string, unknown>): string[] {
  const issues: string[] = []
  if (!isPostKind(data.kind)) issues.push(`«kind» debe ser ${POST_KINDS.join(", ")}`)
  const question = data.question
  if (data.kind === "idea" && (typeof question !== "string" || !question.trim())) issues.push("a una idea le falta «question»")
  if (data.kind !== "idea" && question !== undefined) issues.push("solo las ideas llevan «question»")
  if (typeof question === "string" && question.length > MAX_QUESTION) issues.push(`«question» pasa de ${MAX_QUESTION} caracteres`)
  if (data.kind === "idea" ? data.topic !== undefined : typeof data.topic !== "string" || !data.topic.trim()) {
    issues.push("«topic» es para apuntes y ejercicios, que siempre lo llevan")
  }
  if (data.theme !== undefined) {
    if (!isTheme(data.theme)) issues.push(`«theme» debe ser ${Object.keys(THEME_LABELS).join(", ")}`)
    if (data.kind !== "idea" || data.subject !== undefined) issues.push("«theme» es para ideas sin asignatura")
  }
  if (data.units !== undefined) {
    if (!Array.isArray(data.units) || data.units.length === 0 || !data.units.every((id) => Number.isInteger(id) && id > 0)) {
      issues.push("«units» debe ser una lista de ids de tema")
    }
    if (typeof data.subject !== "string") issues.push("«units» necesita «subject»")
  }
  return issues
}

// Componentes MDX que no se mueven; `CodeStep` es un paso de `CodeSteps`, no otra animación.
const STILL_COMPONENTS = new Set(["DemBox", "EjBox", "EjemBox", "Diagram", "CodeStep"])

// Cuántas animaciones tiene el texto: los componentes MDX que se mueven, sin contar lo que haya en un bloque de código.
export function countAnimations(mdx: string): number {
  const text = mdx.replace(/^```[\s\S]*?^```/gm, "")
  return [...text.matchAll(/^<([A-Z]\w*)/gm)].filter(([, name]) => !STILL_COMPONENTS.has(name)).length
}
