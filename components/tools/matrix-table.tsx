import { cn } from "@/lib/utils"

// Matriz con los nombres de los nodos en filas y columnas; las celdas de `marked` se resaltan (lo que cambia en un paso).
export function MatrixTable({
  names,
  matrix,
  caption,
  marked = [],
}: {
  names: string[]
  matrix: (number | boolean)[][]
  caption: string
  marked?: [number, number][]
}) {
  return (
    <figure className="overflow-x-auto rounded-lg border bg-card p-3">
      <table className="border-collapse text-center font-mono text-sm tabular-nums">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <td />
            {names.map((name) => (
              <th key={name} scope="col" className="min-w-8 px-2 py-1 font-semibold text-muted-foreground">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, i) => (
            <tr key={names[i]}>
              <th scope="row" className="px-2 py-1 font-semibold text-muted-foreground">
                {names[i]}
              </th>
              {row.map((value, j) => {
                const on = value === true || (typeof value === "number" && value !== 0)
                return (
                  <td
                    key={names[j]}
                    className={cn(
                      "min-w-8 px-2 py-1",
                      on ? "font-semibold" : "text-muted-foreground/60",
                      marked.some(([a, b]) => a === i && b === j) && "rounded bg-primary/20",
                    )}
                  >
                    {typeof value === "boolean" ? (value ? 1 : 0) : value}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="mt-2 text-xs text-muted-foreground">{caption}</figcaption>
    </figure>
  )
}
