// Memoria virtual con paginación: reemplazo de páginas (FIFO, LRU, óptimo y reloj) y traducción de
// direcciones lógicas a físicas con una tabla de páginas de un nivel.

export type PageAlgorithm = "fifo" | "lru" | "opt" | "clock"

export const PAGE_ALGORITHMS: { value: PageAlgorithm; label: string }[] = [
  { value: "fifo", label: "FIFO (la que lleva más tiempo cargada)" },
  { value: "lru", label: "LRU (la menos usada recientemente)" },
  { value: "opt", label: "Óptimo (la que tardará más en usarse)" },
  { value: "clock", label: "Reloj (segunda oportunidad)" },
]

export const MAX_REFERENCES = 80
export const MAX_FRAMES = 12

export type PageStep = {
  page: number
  fault: boolean
  // Contenido de cada marco tras la referencia (null = vacío).
  frames: (number | null)[]
  // Página expulsada, si la hubo.
  evicted: number | null
  // Solo en el reloj: bits de uso tras la referencia y posición de la manecilla.
  useBits?: number[]
  hand?: number
}
export type PageRun = { steps: PageStep[]; faults: number; hits: number }

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

// «7 0 1 2 0 3…»: números de página enteros no negativos separados por espacios, comas o punto y coma.
export function parseReferences(text: string): Parsed<number[]> {
  const tokens = text.split(/[\s,;]+/).filter(Boolean)
  if (tokens.length === 0) return { ok: false, error: "Escribe al menos una referencia." }
  if (tokens.length > MAX_REFERENCES) return { ok: false, error: `Como mucho ${MAX_REFERENCES} referencias.` }
  const values: number[] = []
  for (const token of tokens) {
    if (!/^\d{1,6}$/.test(token)) return { ok: false, error: `«${token.slice(0, 20)}» no es un número de página (enteros no negativos).` }
    values.push(Number(token))
  }
  return { ok: true, value: values }
}

// Una página que entra ocupa el marco libre más bajo o, si no hay, el de la víctima: los marcos no se
// desplazan, como en las tablas de los apuntes. Desempate del óptimo (varias páginas que no se vuelven a
// usar): la que lleva más tiempo cargada.
export function simulatePages(references: number[], frameCount: number, algorithm: PageAlgorithm): PageRun {
  const frames: (number | null)[] = new Array(frameCount).fill(null)
  const loadedAt = new Array<number>(frameCount).fill(-1)
  const lastUse = new Array<number>(frameCount).fill(-1)
  const bits = new Array<number>(frameCount).fill(0)
  let hand = 0
  const steps: PageStep[] = []
  let faults = 0

  references.forEach((page, time) => {
    const at = frames.indexOf(page)
    if (at >= 0) {
      lastUse[at] = time
      if (algorithm === "clock") bits[at] = 1
      steps.push({ page, fault: false, frames: [...frames], evicted: null, ...(algorithm === "clock" ? { useBits: [...bits], hand } : {}) })
      return
    }
    faults++
    let slot = frames.indexOf(null)
    let evicted: number | null = null
    if (algorithm === "clock") {
      // La manecilla recorre los marcos: uso 1 → lo pone a 0 y sigue; uso 0 (o marco libre) → es el elegido.
      while (frames[hand] != null && bits[hand] === 1) {
        bits[hand] = 0
        hand = (hand + 1) % frameCount
      }
      slot = hand
      hand = (hand + 1) % frameCount
    } else if (slot < 0) {
      if (algorithm === "fifo") slot = loadedAt.indexOf(Math.min(...loadedAt))
      else if (algorithm === "lru") slot = lastUse.indexOf(Math.min(...lastUse))
      else {
        const nextUse = frames.map((resident) => {
          const next = references.indexOf(resident as number, time + 1)
          return next < 0 ? Infinity : next
        })
        const farthest = Math.max(...nextUse)
        const tied = nextUse.map((value, i) => (value === farthest ? i : -1)).filter((i) => i >= 0)
        slot = tied.reduce((best, i) => (loadedAt[i] < loadedAt[best] ? i : best), tied[0])
      }
    }
    evicted = frames[slot]
    frames[slot] = page
    loadedAt[slot] = time
    lastUse[slot] = time
    if (algorithm === "clock") bits[slot] = 1
    steps.push({ page, fault: true, frames: [...frames], evicted, ...(algorithm === "clock" ? { useBits: [...bits], hand } : {}) })
  })
  return { steps, faults, hits: references.length - faults }
}

// ---------- Traducción de direcciones ----------

export type PageTable = Map<number, number | null>
export type Translation = {
  logical: number
  page: number
  offset: number
  // Marco de la tabla (null = la página no está en memoria) o undefined si la tabla no tiene esa entrada.
  frame: number | null
  physical: number | null
  status: "ok" | "fault"
}

// «página marco» por línea; con «-» (o sin entrada) la página no está en memoria.
export function parsePageTable(text: string, pages: number): Parsed<PageTable> {
  const table: PageTable = new Map()
  const lines = text.split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/#.*/, "").trim()
    if (!line) continue
    const raw = line.split(/[\s,;:=>→]+/).filter(Boolean)
    const [pageText, frameText] = raw
    if (raw.length !== 2 || !/^\d+$/.test(pageText)) return { ok: false, error: `Línea ${i + 1}: usa «página marco» (o «página -» si no está en memoria).` }
    if (frameText !== "-" && !/^\d+$/.test(frameText)) return { ok: false, error: `Línea ${i + 1}: «${frameText.slice(0, 12)}» no es un marco.` }
    const page = Number(pageText)
    if (page >= pages) return { ok: false, error: `Línea ${i + 1}: la página ${page} no existe (hay ${pages}, de la 0 a la ${pages - 1}).` }
    if (table.has(page)) return { ok: false, error: `Línea ${i + 1}: la página ${page} está repetida.` }
    table.set(page, frameText === "-" ? null : Number(frameText))
  }
  return { ok: true, value: table }
}

export function translate(logical: number, pageSize: number, table: PageTable): Translation {
  const page = Math.floor(logical / pageSize)
  const offset = logical % pageSize
  const frame = table.get(page) ?? null
  return frame == null
    ? { logical, page, offset, frame: null, physical: null, status: "fault" }
    : { logical, page, offset, frame, physical: frame * pageSize + offset, status: "ok" }
}

export const isPowerOfTwo = (n: number) => Number.isInteger(n) && n > 0 && (n & (n - 1)) === 0
