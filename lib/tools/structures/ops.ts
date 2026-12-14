// Lectura de la secuencia de operaciones de los visualizadores de estructuras: «10 20 -20 ?30 x».
//   25    inserta la clave 25      -25   borra la clave 25
//   ?25   busca la clave 25        x     extrae la raíz de un montículo

export type StructureOp = { type: "insert" | "delete" | "search" | "extract"; key: number; text: string }

export const MAX_OPS = 60
export const MAX_KEY = 9999

export type OpsResult = { ok: true; ops: StructureOp[] } | { ok: false; error: string }

export function parseOps(text: string, allowed: { delete?: boolean; search?: boolean; extract?: boolean }): OpsResult {
  const tokens = text.split(/[\s,;]+/).filter((token) => token !== "")
  if (tokens.length > MAX_OPS) return { ok: false, error: `Como mucho ${MAX_OPS} operaciones.` }
  const ops: StructureOp[] = []
  for (const token of tokens) {
    const lower = token.toLowerCase()
    if (/^\d+$/.test(token)) {
      const key = Number(token)
      if (key > MAX_KEY) return { ok: false, error: `La clave ${token} es demasiado grande (máximo ${MAX_KEY}).` }
      ops.push({ type: "insert", key, text: token })
    } else if (/^-\d+$/.test(token) && allowed.delete) {
      ops.push({ type: "delete", key: Number(token.slice(1)), text: token })
    } else if (/^\?\d+$/.test(token) && allowed.search) {
      ops.push({ type: "search", key: Number(token.slice(1)), text: token })
    } else if ((lower === "x" || lower === "extraer") && allowed.extract) {
      ops.push({ type: "extract", key: 0, text: "x" })
    } else {
      const valid = ["un número para insertarlo", allowed.delete && "-número para borrar", allowed.search && "?número para buscar", allowed.extract && "x para extraer la raíz"].filter(Boolean).join(", ")
      return { ok: false, error: `«${token}» no es una operación. Escribe ${valid}; separados por espacios.` }
    }
  }
  return { ok: true, ops }
}

// Lista de enteros no negativos (el array inicial de un montículo).
export function parseKeys(text: string): { ok: true; keys: number[] } | { ok: false; error: string } {
  const result = parseOps(text, {})
  if (!result.ok) return result
  return { ok: true, keys: result.ops.map((op) => op.key) }
}

// Posición de la figura del paso pedido: vacío = el último.
export function stepIndex(value: string, count: number): number {
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) ? Math.min(Math.max(parsed, 0), count - 1) : count - 1
}
