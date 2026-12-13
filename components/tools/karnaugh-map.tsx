import { covers, grayCode, literalsOf, type Implicant } from "@/lib/tools/digital/boolean"
import { cn } from "@/lib/utils"

// Mapa de Karnaugh de 2 a 5 variables, con las casillas en código Gray. Cada grupo del resultado mínimo
// tiene un color: la casilla lleva una marca por cada grupo que la cubre. Con 5 variables son dos mapas
// (la primera variable a 0 y a 1).

export const GROUP_COLORS = ["bg-sky-500", "bg-amber-500", "bg-emerald-500", "bg-rose-500", "bg-violet-500", "bg-lime-500", "bg-cyan-500", "bg-orange-500"]

export function KarnaughMap({ variables, cells, groups }: { variables: string[]; cells: string[]; groups: Implicant[] }) {
  const n = variables.length
  const outer = n === 5 ? 1 : 0
  const rowBits = Math.floor((n - outer) / 2)
  const columnBits = n - outer - rowBits
  const rows = grayCode(rowBits)
  const columns = grayCode(columnBits)
  const bits = (value: number, width: number) => value.toString(2).padStart(width, "0")
  const rowNames = variables.slice(outer, outer + rowBits).join("")
  const columnNames = variables.slice(outer + rowBits).join("")

  return (
    <div className="flex flex-wrap justify-center gap-4">
      {Array.from({ length: outer ? 2 : 1 }, (_, plane) => (
        <table key={plane} className="border-collapse text-center text-sm tabular-nums">
          <caption className="pb-1 text-xs text-muted-foreground">
            {outer ? `${variables[0]} = ${plane} · ` : ""}filas {rowNames}, columnas {columnNames}
          </caption>
          <thead>
            <tr>
              <th className="border p-1.5 text-xs font-medium text-muted-foreground">
                {rowNames}\{columnNames}
              </th>
              {columns.map((column) => (
                <th key={column} scope="col" className="min-w-12 border p-1.5 font-mono text-xs">
                  {bits(column, columnBits)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row}>
                <th scope="row" className="border p-1.5 font-mono text-xs">
                  {bits(row, rowBits)}
                </th>
                {columns.map((column) => {
                  const index = (plane << (rowBits + columnBits)) | (row << columnBits) | column
                  return (
                    <td key={column} className="h-12 border p-1 align-middle">
                      <span className={cn("block font-semibold", cells[index] === "0" && "text-muted-foreground")}>{cells[index]}</span>
                      <span className="flex h-2 justify-center gap-0.5">
                        {groups.map((group, i) => covers(group, index) && <span key={i} className={cn("size-2 rounded-full", GROUP_COLORS[i % GROUP_COLORS.length])} />)}
                      </span>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  )
}

export function GroupLegend({ variables, groups, form }: { variables: string[]; groups: Implicant[]; form: "sop" | "pos" }) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
      {groups.map((group, i) => {
        const literals = literalsOf(group, variables).map(({ name, negated }) => `${name}${(form === "sop" ? negated : !negated) ? "'" : ""}`)
        return (
          <li key={i} className="flex items-center gap-1.5">
            <span className={cn("size-2.5 rounded-full", GROUP_COLORS[i % GROUP_COLORS.length])} aria-hidden="true" />
            <span className="font-mono">{form === "sop" ? literals.join("·") || "1" : literals.join(" + ") || "0"}</span>
          </li>
        )
      })}
    </ul>
  )
}
