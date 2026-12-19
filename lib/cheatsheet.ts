// Chuletas (#379, backend#160): una página densa con lo esencial de un tema o de una asignatura (definiciones,
// teoremas, fórmulas, procedimientos, ejemplos y notas) escrita en Markdown + LaTeX. Lógica pura (sin React ni
// DOM, imports relativos) para la vista, el importador JSON y los tests.
//
// Los límites son los del back (`POST /cheatsheet/import` y `PUT /cheatsheet/{id}`). A diferencia de los
// cuestionarios, sus 400 llegan con cuerpo `{ field, message }`, así que aquí solo está la validación previa que
// ahorra un viaje y señala el sitio en el formulario; la última palabra la tiene el back.

export const BLOCK_TYPES = ["definition", "theorem", "formula", "procedure", "example", "note"] as const
export type BlockType = (typeof BLOCK_TYPES)[number]

export const BLOCK_LABELS: Record<BlockType, string> = {
  definition: "Definición",
  theorem: "Teorema",
  formula: "Fórmula",
  procedure: "Procedimiento",
  example: "Ejemplo",
  note: "Nota",
}

export const ACCESS_LEVELS = ["PUBLIC", "REGISTERED", "PREMIUM"] as const
export type CheatsheetAccess = (typeof ACCESS_LEVELS)[number]

export const LIMITS = {
  sections: 20,
  blocksPerSection: 30,
  blockContent: 2000,
  title: 120,
  description: 500,
} as const

export type BlockDraft = { type: BlockType; title: string; content: string }
export type SectionDraft = { title: string; blocks: BlockDraft[] }
// Lo que el formulario edita: el contenido. La asignatura, el tema, el acceso y «publicar» son aparte.
export type CheatsheetDraft = { title: string; description: string; sections: SectionDraft[] }

// Forma del back (secciones y bloques de `CheatSheetDto`).
export type SectionDto = { title: string; blocks: { type: BlockType; title?: string | null; content: string }[] }

// Lo que llega del back: todos los campos son opcionales en el contrato generado.
export type ApiSection = { title?: string; blocks?: { type?: string; title?: string | null; content?: string }[] }

// Secciones del back con todo definido (un tipo desconocido, de un back más nuevo, se pinta como nota).
export function normalizeSections(sections: readonly ApiSection[] | null | undefined): SectionDto[] {
  return (sections ?? []).map((section) => ({
    title: section.title ?? "",
    blocks: (section.blocks ?? []).map((block) => ({
      type: isBlockType(block.type) ? block.type : "note",
      title: block.title ?? null,
      content: block.content ?? "",
    })),
  }))
}

export const isBlockType = (value: unknown): value is BlockType =>
  typeof value === "string" && (BLOCK_TYPES as readonly string[]).includes(value)

export function newBlock(type: BlockType = "formula"): BlockDraft {
  return { type, title: "", content: "" }
}

export function newSection(): SectionDraft {
  return { title: "", blocks: [newBlock()] }
}

export function emptyDraft(): CheatsheetDraft {
  return { title: "", description: "", sections: [newSection()] }
}

// --- Validación previa ---

export type DraftIssue = {
  // Ruta en el borrador: ["sections", 2, "blocks", 0, "content"].
  path: (string | number)[]
  // Índice de la sección afectada (0-based) o null si es de la chuleta.
  sectionIndex: number | null
  // «Sección 3 · bloque 1: el contenido está vacío».
  full: string
}

function issue(path: (string | number)[], label: string, message: string): DraftIssue {
  const sectionIndex = path[0] === "sections" && typeof path[1] === "number" ? path[1] : null
  return { path, sectionIndex, full: label ? `${label}: ${message}` : message.charAt(0).toUpperCase() + message.slice(1) }
}

// Los textos se cuentan en puntos de código (como `Size` en el back con Unicode normal; un LaTeX con
// caracteres fuera del plano básico es raro, pero así no se cuenta de más).
const length = (text: string) => [...text.trim()].length

export function collectIssues(draft: CheatsheetDraft): DraftIssue[] {
  const issues: DraftIssue[] = []
  if (!draft.title.trim()) issues.push(issue(["title"], "", "el título es obligatorio"))
  else if (length(draft.title) > LIMITS.title) {
    issues.push(issue(["title"], "", `el título no puede pasar de ${LIMITS.title} caracteres (tiene ${length(draft.title)})`))
  }
  if (length(draft.description) > LIMITS.description) {
    issues.push(
      issue(["description"], "", `la descripción no puede pasar de ${LIMITS.description} caracteres (tiene ${length(draft.description)})`),
    )
  }
  if (draft.sections.length === 0) issues.push(issue(["sections"], "", "añade al menos una sección"))
  if (draft.sections.length > LIMITS.sections) {
    issues.push(issue(["sections"], "", `como mucho ${LIMITS.sections} secciones (hay ${draft.sections.length})`))
  }
  draft.sections.forEach((section, i) => {
    const label = `Sección ${i + 1}`
    if (!section.title.trim()) issues.push(issue(["sections", i, "title"], label, "el título está vacío"))
    else if (length(section.title) > LIMITS.title) {
      issues.push(issue(["sections", i, "title"], label, `el título no puede pasar de ${LIMITS.title} caracteres`))
    }
    if (section.blocks.length === 0) issues.push(issue(["sections", i, "blocks"], label, "necesita al menos un bloque"))
    if (section.blocks.length > LIMITS.blocksPerSection) {
      issues.push(issue(["sections", i, "blocks"], label, `como mucho ${LIMITS.blocksPerSection} bloques (hay ${section.blocks.length})`))
    }
    section.blocks.forEach((block, j) => {
      const where = `${label} · bloque ${j + 1}`
      if (!block.content.trim()) issues.push(issue(["sections", i, "blocks", j, "content"], where, "el contenido está vacío"))
      else if (length(block.content) > LIMITS.blockContent) {
        issues.push(
          issue(["sections", i, "blocks", j, "content"], where, `el contenido no puede pasar de ${LIMITS.blockContent} caracteres (tiene ${length(block.content)})`),
        )
      }
      if (length(block.title) > LIMITS.title) {
        issues.push(issue(["sections", i, "blocks", j, "title"], where, `el título no puede pasar de ${LIMITS.title} caracteres`))
      }
    })
  })
  return issues
}

// --- Conversión de y a la forma del back ---

export function draftSections(draft: CheatsheetDraft): SectionDto[] {
  return draft.sections.map((section) => ({
    title: section.title.trim(),
    blocks: section.blocks.map((block) => ({
      type: block.type,
      // Un título de bloque vacío se manda ausente (el back lo guarda como null).
      ...(block.title.trim() && { title: block.title.trim() }),
      content: block.content.trim(),
    })),
  }))
}

export function sectionsToDraft(sections: readonly ApiSection[] | null | undefined): SectionDraft[] {
  return normalizeSections(sections).map((section) => ({
    title: section.title,
    blocks: section.blocks.map((block) => ({ type: block.type, title: block.title ?? "", content: block.content })),
  }))
}

// --- JSON de importación ---

export type ParseError = { message: string; line?: number; column?: number }

// Lo que el JSON puede traer además del contenido; el formulario lo usa de valor de partida.
export type ImportHints = { subjectId?: number; subjectUnitId?: number | null; accessLevel?: CheatsheetAccess; publish?: boolean }

export type ParseResult =
  | { error: ParseError; draft?: undefined; hints?: undefined; warnings?: undefined }
  | { error?: undefined; draft: CheatsheetDraft; hints: ImportHints; warnings: string[] }

function describe(position: number, text: string): { line: number; column: number } {
  const before = text.slice(0, position)
  const lines = before.split("\n")
  return { line: lines.length, column: lines[lines.length - 1].length + 1 }
}

// Lee el JSON de una chuleta con la forma de `ImportCheatSheetDto` (los campos de asignatura, tema, acceso y
// publicación son opcionales aquí: se eligen en el formulario). Es tolerante en lo recuperable (un tipo de
// bloque desconocido pasa a «nota» con un aviso) y estricto en la forma: lo que no se puede leer es un error.
export function parseCheatsheetJson(text: string): ParseResult {
  let raw: unknown
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ""))
  } catch (error) {
    const found = error instanceof Error ? /position (\d+)/.exec(error.message) : null
    const where = found ? describe(Number(found[1]), text) : {}
    return { error: { message: "El JSON no es válido.", ...where } }
  }
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return { error: { message: "Se esperaba un objeto con `title` y `sections`." } }
  }
  const object = raw as Record<string, unknown>
  if (!Array.isArray(object.sections)) return { error: { message: "Falta la lista `sections`." } }

  const warnings: string[] = []
  const sections: SectionDraft[] = []
  for (const [i, entry] of object.sections.entries()) {
    if (entry === null || typeof entry !== "object" || !Array.isArray((entry as { blocks?: unknown }).blocks)) {
      return { error: { message: `La sección ${i + 1} no tiene la forma { "title", "blocks": [...] }.` } }
    }
    const section = entry as { title?: unknown; blocks: unknown[] }
    const blocks: BlockDraft[] = []
    for (const [j, blockEntry] of section.blocks.entries()) {
      if (blockEntry === null || typeof blockEntry !== "object") {
        return { error: { message: `El bloque ${j + 1} de la sección ${i + 1} no es un objeto.` } }
      }
      const block = blockEntry as { type?: unknown; title?: unknown; content?: unknown }
      let type: BlockType
      if (isBlockType(block.type)) type = block.type
      else {
        type = "note"
        warnings.push(`Sección ${i + 1} · bloque ${j + 1}: el tipo ${JSON.stringify(block.type ?? null)} no existe; se ha puesto «nota».`)
      }
      blocks.push({ type, title: typeof block.title === "string" ? block.title : "", content: typeof block.content === "string" ? block.content : "" })
    }
    sections.push({ title: typeof section.title === "string" ? section.title : "", blocks })
  }

  const hints: ImportHints = {}
  if (typeof object.subjectId === "number" && Number.isInteger(object.subjectId)) hints.subjectId = object.subjectId
  if (typeof object.subjectUnitId === "number" && Number.isInteger(object.subjectUnitId)) hints.subjectUnitId = object.subjectUnitId
  if (typeof object.accessLevel === "string" && (ACCESS_LEVELS as readonly string[]).includes(object.accessLevel)) {
    hints.accessLevel = object.accessLevel as CheatsheetAccess
  }
  if (typeof object.publish === "boolean") hints.publish = object.publish

  return {
    draft: {
      title: typeof object.title === "string" ? object.title : "",
      description: typeof object.description === "string" ? object.description : "",
      sections,
    },
    hints,
    warnings,
  }
}

export function draftToJson(draft: CheatsheetDraft): string {
  const description = draft.description.trim()
  return JSON.stringify({ title: draft.title.trim(), ...(description && { description }), sections: draftSections(draft) }, null, 2)
}

// Ejemplo de JSON (con LaTeX escrito tal cual iría en el editor).
export const CHEATSHEET_JSON_TEMPLATE = JSON.stringify(
  {
    title: "Variables aleatorias discretas",
    description: "Lo imprescindible del tema 3: distribuciones, esperanza y varianza.",
    sections: [
      {
        title: "Distribuciones",
        blocks: [
          { type: "definition", title: "Variable aleatoria discreta", content: String.raw`$X$ toma un conjunto numerable de valores $x_i$ con $P(X=x_i)=p_i$ y $\sum_i p_i = 1$.` },
          { type: "formula", title: "Binomial", content: String.raw`$P(X=k)=\binom{n}{k}p^k(1-p)^{n-k}$, con $E[X]=np$ y $\operatorname{Var}(X)=np(1-p)$.` },
        ],
      },
      {
        title: "Esperanza y varianza",
        blocks: [
          { type: "theorem", title: "Linealidad", content: String.raw`$E[aX+bY]=aE[X]+bE[Y]$ para cualesquiera variables con esperanza finita.` },
          { type: "procedure", content: "1. Calcula $E[X]$.\n2. Calcula $E[X^2]$.\n3. $\\operatorname{Var}(X)=E[X^2]-E[X]^2$." },
          { type: "note", content: "La varianza nunca es negativa: si te sale negativa, revisa $E[X^2]$." },
        ],
      },
    ],
  },
  null,
  2,
)

// «sections[2].blocks[0].content» -> «Sección 3 · bloque 1 · contenido» (el campo de un 400 del back).
export function fieldLabel(field: string): string {
  const FIELDS: Record<string, string> = { title: "título", description: "descripción", content: "contenido", type: "tipo", blocks: "bloques", sections: "secciones", subjectId: "asignatura", subjectUnitId: "tema", accessLevel: "acceso" }
  const parts: string[] = []
  const section = /^sections\[(\d+)\]/.exec(field)
  const block = /blocks\[(\d+)\]/.exec(field)
  if (section) parts.push(`Sección ${Number(section[1]) + 1}`)
  if (block) parts.push(`bloque ${Number(block[1]) + 1}`)
  const last = field.replace(/\[\d+\]/g, "").split(".").at(-1) ?? field
  parts.push(FIELDS[last] ?? last)
  return parts.join(" · ")
}

// --- Vista ---

// Ancla de una sección en la página (el índice lateral enlaza a ella).
export const sectionAnchor = (index: number) => `seccion-${index + 1}`

export function countBlocks(sections: readonly ApiSection[] | null | undefined): number {
  return (sections ?? []).reduce((total, section) => total + (section.blocks?.length ?? 0), 0)
}

// --- Listados ---

type Placed = { id?: number; title?: string | null; subjectUnit?: { id?: number } | null }

// Chuletas de un tema (por id) o, con `null`, las de toda la asignatura (sin tema), por título.
export function cheatsheetsOfUnit<T extends Placed>(list: readonly T[], unitId: number | null): T[] {
  return list
    .filter((item) => (item.subjectUnit?.id ?? null) === unitId)
    .sort((a, b) => (a.title ?? "").localeCompare(b.title ?? "", "es"))
}

// --- Enlaces ---

export const cheatsheetHref = (id: number) => `/chuletas/${id}`

export const CHEATSHEET_IMPORT_HREF = "/admin/chuletas/importar"

// Página de importación con la asignatura y el tema ya elegidos y la ruta a la que vuelve «Volver» (solo rutas
// internas: la página descarta cualquier otra).
export function cheatsheetImportHref({
  subjectId,
  subjectUnitId,
  returnTo,
}: { subjectId?: number | null; subjectUnitId?: number | null; returnTo?: string | null } = {}): string {
  const params = new URLSearchParams()
  if (subjectId != null) {
    params.set("subjectId", String(subjectId))
    if (subjectUnitId != null) params.set("subjectUnitId", String(subjectUnitId))
  }
  if (returnTo) params.set("returnTo", returnTo)
  const query = params.toString()
  return query ? `${CHEATSHEET_IMPORT_HREF}?${query}` : CHEATSHEET_IMPORT_HREF
}
