// Qué líneas cambian de un paso de código al siguiente.

export type LineMark = "new" | "moved" | null
export type CodeDiff = { marks: LineMark[]; added: number; moved: number; removed: number }

// Líneas que no dicen nada por sí solas: vacías o solo con cierres.
const isFiller = (line: string) => /^[)\]};,]*$/.test(line)

// Línea que abre el bloque en el que está cada una: la anterior con menos sangría.
function parents(source: string) {
  const open: { indent: number; line: string }[] = []
  return source.split("\n").map((raw) => {
    const line = raw.trim()
    if (line === "") return ""
    const indent = raw.length - raw.trimStart().length
    while (open.length > 0 && open[open.length - 1].indent >= indent) open.pop()
    const parent = open[open.length - 1]?.line ?? ""
    open.push({ indent, line })
    return parent
  })
}

// Compara sin mirar la sangría: meter una línea en un bloque no es cambiarla. Una línea que estaba en otro
// sitio cuenta como movida, no como nueva. Un cierre solo se
// marca si ha cambiado el bloque entero que cierra.
export function diffLines(before: string | null, after: string): CodeDiff {
  const next = after.split("\n").map((line) => line.trim())
  if (before === null) return { marks: next.map(() => null), added: 0, moved: 0, removed: 0 }
  const prev = before.split("\n").map((line) => line.trim())

  // Subsecuencia común de más peso. Casar cierres apenas cuenta, y una línea que sigue en su mismo bloque vale más
  // que varias que han cambiado de bloque: al extraer un método, lo movido es el cuerpo extraído y no lo que se queda.
  const [prevParent, nextParent] = [parents(before), parents(after)]
  const weight = (i: number, j: number) => (isFiller(prev[i]) ? 1 : prevParent[i] === nextParent[j] ? 10000 : 100)
  const best = Array.from({ length: prev.length + 1 }, () => new Array<number>(next.length + 1).fill(0))
  for (let i = prev.length - 1; i >= 0; i--) {
    for (let j = next.length - 1; j >= 0; j--) {
      best[i][j] = Math.max(best[i + 1][j], best[i][j + 1], prev[i] === next[j] ? best[i + 1][j + 1] + weight(i, j) : 0)
    }
  }
  const kept = new Set<number>()
  const gone = new Map<string, number>()
  const drop = (line: string) => !isFiller(line) && gone.set(line, (gone.get(line) ?? 0) + 1)
  let i = 0
  let j = 0
  while (i < prev.length && j < next.length) {
    if (prev[i] === next[j] && best[i][j] === best[i + 1][j + 1] + weight(i, j)) {
      kept.add(j)
      i++
      j++
    } else if (best[i + 1][j] >= best[i][j + 1]) drop(prev[i++])
    else j++
  }
  while (i < prev.length) drop(prev[i++])

  const indents = after.split("\n").map((raw) => raw.length - raw.trimStart().length)
  const opener = (index: number) => {
    for (let k = index - 1; k >= 0; k--) if (next[k] !== "" && indents[k] === indents[index]) return k
    return -1
  }
  const marks: LineMark[] = []
  next.forEach((line, index) => {
    if (line === "") marks.push(null)
    else if (isFiller(line)) {
      const start = opener(index)
      const whole = start >= 0 && marks.slice(start).every((mark, k) => mark !== null || next[start + k] === "")
      marks.push(whole ? marks[start] : null)
    }
    else if (kept.has(index)) marks.push(null)
    else {
      const left = gone.get(line) ?? 0
      if (left > 0) gone.set(line, left - 1)
      const mark = left > 0 ? "moved" : "new"
      marks.push(mark)
    }
  })
  const total = (kind: LineMark) => marks.filter((mark) => mark === kind).length
  return { marks, added: total("new"), moved: total("moved"), removed: [...gone.values()].reduce((sum, value) => sum + value, 0) }
}
