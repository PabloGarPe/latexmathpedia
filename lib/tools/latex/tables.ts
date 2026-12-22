// Generador de tablas LaTeX a partir de datos pegados de una hoja de cálculo (tabuladores) o de un CSV (; o ,).
export type Align = "l" | "c" | "r"
export type TableOptions = { style: "tabular" | "booktabs"; align: Align[] | Align; header: boolean; verticalLines: boolean; caption: string; label: string; escape: boolean; centering: boolean; mergeMarker: string }

export const MAX_ROWS = 100
export const MAX_COLUMNS = 20

export function parseGrid(text: string): { ok: true; value: string[][] } | { ok: false; error: string } {
  const lines = text.replace(/\r/g, "").split("\n")
  while (lines.length && lines[lines.length - 1].trim() === "") lines.pop()
  if (lines.length === 0) return { ok: false, error: "Pega o escribe los datos de la tabla." }
  if (lines.length > MAX_ROWS) return { ok: false, error: `Como mucho ${MAX_ROWS} filas.` }
  // Separador: tabulador si lo hay (hoja de cálculo); si no, «;» y si no, «,».
  const sep = lines.some((l) => l.includes("\t")) ? "\t" : lines.some((l) => l.includes(";")) ? ";" : ","
  const rows = lines.map((l) => splitLine(l, sep))
  const columns = Math.max(...rows.map((r) => r.length))
  if (columns > MAX_COLUMNS) return { ok: false, error: `Como mucho ${MAX_COLUMNS} columnas.` }
  return { ok: true, value: rows.map((r) => [...r, ...Array(columns - r.length).fill("")]) }
}

// Respeta las comillas de un CSV («"a, b"»).
function splitLine(line: string, sep: string): string[] {
  const out: string[] = []
  let cur = ""
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"') {
      if (quoted && line[i + 1] === '"') (cur += '"', i++)
      else quoted = !quoted
    } else if (c === sep && !quoted) (out.push(cur.trim()), (cur = ""))
    else cur += c
  }
  out.push(cur.trim())
  return out
}

const SPECIAL: Record<string, string> = { "\\": "\\textbackslash{}", "&": "\\&", "%": "\\%", $: "\\$", "#": "\\#", _: "\\_", "{": "\\{", "}": "\\}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}" }
export const escapeLatex = (s: string) => s.replace(/[\\&%$#_{}~^]/g, (c) => SPECIAL[c])

export function toLatex(grid: string[][], o: TableOptions): string {
  const columns = grid[0].length
  const aligns = Array.isArray(o.align) ? [...o.align, ...Array(columns).fill("l")].slice(0, columns) : Array(columns).fill(o.align)
  const cell = (s: string) => (o.escape ? escapeLatex(s) : s)
  const rules = o.style === "booktabs"
  const spec = rules ? aligns.join("") : o.verticalLines ? `|${aligns.join("|")}|` : aligns.join("")
  const lines: string[] = []
  lines.push(`\\begin{tabular}{${spec}}`)
  lines.push(rules ? "\\toprule" : o.verticalLines ? "\\hline" : "")
  grid.forEach((row, r) => {
    const cells: string[] = []
    for (let c = 0; c < columns; ) {
      let span = 1
      while (o.mergeMarker && c + span < columns && row[c + span] === o.mergeMarker) span++
      let text = cell(row[c] === o.mergeMarker ? "" : row[c])
      if (o.header && r === 0 && text) text = `\\textbf{${text}}`
      cells.push(span > 1 ? `\\multicolumn{${span}}{${o.verticalLines && !rules ? "|c|" : "c"}}{${text}}` : text)
      c += span
    }
    lines.push(`${cells.join(" & ")} \\\\`)
    if (o.header && r === 0) lines.push(rules ? "\\midrule" : o.verticalLines ? "\\hline" : "")
    else if (!rules && o.verticalLines) lines.push("\\hline")
  })
  if (rules) lines.push("\\bottomrule")
  lines.push("\\end{tabular}")
  const body = lines.filter((l, i) => !(l === "" && (i === 1 || i > 1))).join("\n")
  if (!o.caption && !o.label) return o.centering ? `\\begin{center}\n${body}\n\\end{center}` : body
  const wrapped = [`\\begin{table}[ht]`, o.centering ? "\\centering" : "", o.caption ? `\\caption{${cell(o.caption)}}` : "", o.label ? `\\label{${o.label}}` : "", body, `\\end{table}`]
  return wrapped.filter(Boolean).join("\n")
}
