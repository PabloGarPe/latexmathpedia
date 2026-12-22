// Historias de usuario (Ingeniería del Proceso Software): comprobación del formato «Como <rol>, quiero <acción> para <beneficio>», señales de
// que una historia es demasiado grande (conjunciones y palabras genéricas en la historia o sus criterios de aceptación) y patrones de
// división que se le pueden probar. Es un análisis de texto heurístico: avisa, no decide.
export type Format = { role: string | null; action: string | null; benefit: string | null }

export function parseFormat(text: string): Format {
  const t = text.replace(/\s+/g, " ").trim()
  const m = /^como\s+(.+?)\s*,?\s+(?:quiero|quisiera|necesito|puedo)\s+(.+?)(?:\s*,?\s+(?:para|con el fin de|a fin de|de modo que|así)\s+(.+?))?\s*[.]?$/i.exec(t)
  return { role: m?.[1] ?? null, action: m?.[2] ?? null, benefit: m?.[3] ?? null }
}

export const CONNECTORS = ["y", "o", "también", "pero", "además", "así como", "e", "u", "ni", "sin embargo"]
export const GENERIC = ["información", "gestionar", "gestión", "administrar", "bueno", "buena", "mucho", "muchos", "rápido", "fácil", "adecuado", "etc", "varios", "todo", "todos", "cualquier", "correctamente", "mejor"]

const words = (text: string) => text.toLowerCase().normalize("NFC").match(/[\p{L}]+/gu) ?? []

export type Signals = { connectors: { word: string; count: number }[]; generic: string[]; criteria: number; criteriaWithConnectors: number }

export function signals(story: string, criteria: string[]): Signals {
  const all = [story, ...criteria]
  const bag = all.flatMap(words)
  const connectors = CONNECTORS.map((word) => ({ word, count: word.includes(" ") ? all.join(" ").toLowerCase().split(word).length - 1 : bag.filter((w) => w === word).length })).filter((c) => c.count > 0)
  const generic = [...new Set(bag.filter((w) => GENERIC.includes(w)))]
  const criteriaWithConnectors = criteria.filter((c) => words(c).some((w) => CONNECTORS.includes(w))).length
  return { connectors, generic, criteria: criteria.length, criteriaWithConnectors }
}

export type Pattern = { id: string; name: string; question: string; hint: string }

export const PATTERNS: Pattern[] = [
  { id: "workflow", name: "Pasos de un workflow", question: "¿Describe un flujo completo?", hint: "Haz primero el inicio y el final y completa los pasos intermedios, o una «loncha» fina de todo el flujo." },
  { id: "operaciones", name: "Operaciones", question: "¿Incluye varias operaciones (gestionar, configurar…)?", hint: "Una historia por operación (alta, baja, modificación, consulta)." },
  { id: "reglas", name: "Variaciones en las reglas de negocio", question: "¿Hay términos del dominio que sugieren variantes?", hint: "Implementa un subconjunto de reglas y mejora después." },
  { id: "datos", name: "Variaciones en los datos", question: "¿Hace lo mismo con distintos tipos de datos?", hint: "Procesa primero un tipo y añade los demás." },
  { id: "interfaz", name: "Variaciones en la interfaz", question: "¿Maneja los mismos datos por varias interfaces o una complicada?", hint: "Primero una interfaz, o una versión simple." },
  { id: "esfuerzo", name: "Esfuerzo importante", question: "¿La primera historia concentra casi todo el esfuerzo?", hint: "Haz primero la difícil y agrupa las demás." },
  { id: "simple", name: "Simple / compleja", question: "¿Tiene un núcleo simple que da la mayor parte del valor?", hint: "Núcleo primero, mejoras después." },
  { id: "rendimiento", name: "Retrasar el rendimiento", question: "¿Su complejidad viene de requisitos no funcionales?", hint: "Que funcione primero y optimízala después." },
  { id: "spike", name: "Spike (último recurso)", question: "¿Sigue sin estar claro cómo dividirla?", hint: "Investiga una parte pequeña que se entienda o escribe un spike." },
]

// Patrones que sugiere el texto (por palabras clave); el orden es el de la guía, así que se prueban de arriba abajo.
export function suggestPatterns(story: string, criteria: string[]): Pattern[] {
  const text = [story, ...criteria].join(" ").toLowerCase()
  const has = (...ws: string[]) => ws.some((w) => text.includes(w))
  const ids = new Set<string>()
  if (has("proceso", "flujo", "paso", "después", "luego", "finalmente")) ids.add("workflow")
  if (has("gestionar", "gestión", "administrar", "configurar", "crear", "modificar", "eliminar", "borrar", "alta", "baja")) ids.add("operaciones")
  if (has("según", "dependiendo", "si el", "cuando", "regla", "normativa", "flexible")) ids.add("reglas")
  if (has("tipos de", "formatos", "csv", "pdf", "excel", "distintos", "diferentes")) ids.add("datos")
  if (has("pantalla", "interfaz", "móvil", "web", "aplicación")) ids.add("interfaz")
  if (has("rápido", "rendimiento", "seguro", "seguridad", "disponible", "escala")) ids.add("rendimiento")
  const result = PATTERNS.filter((p) => ids.has(p.id))
  return result.length ? result : [PATTERNS.find((p) => p.id === "simple")!, PATTERNS.find((p) => p.id === "spike")!]
}
