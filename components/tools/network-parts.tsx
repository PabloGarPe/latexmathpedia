import { SelectField } from "@/components/tools/fields"
import { dist } from "@/lib/tools/networks/format"
import { cn } from "@/lib/utils"

// Piezas comunes de las herramientas de redes (caminos mínimos, árboles, flujos y proyectos).

// Lista de nodos para elegir origen, destino o raíz. Un valor que ya no existe (se ha editado el grafo) cae en `fallback`.
export function NodeSelect({
  label,
  names,
  value,
  onChange,
  fallback = 0,
}: {
  label: string
  names: string[]
  value: string
  onChange: (value: string) => void
  fallback?: number
}) {
  const selected = names.includes(value) ? value : names[Math.min(fallback, names.length - 1)]
  return <SelectField label={label} value={selected} onChange={onChange} options={names.map((name) => ({ value: name, label: name }))} />
}

// Índice del nodo elegido (o el de `fallback` si el nombre ya no está en el grafo).
export function nodeIndex(names: string[], value: string, fallback = 0): number {
  const at = names.indexOf(value)
  return at >= 0 ? at : Math.min(fallback, names.length - 1)
}

// Qué pasa en el paso actual: una frase, anunciada a los lectores de pantalla al cambiar de paso.
export function StepNote({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border bg-card p-3" aria-live="polite">
      <h3 className="mb-1 text-sm font-semibold">{title}</h3>
      <p className="text-sm">{children}</p>
    </section>
  )
}

// Matriz con los nombres de los nodos y «∞» donde no hay camino; las celdas de `marked` son las que cambian en el paso.
export function DistanceMatrix({
  names,
  matrix,
  caption,
  marked = [],
  negative = [],
}: {
  names: string[]
  matrix: number[][]
  caption: string
  marked?: [number, number][]
  // Posiciones de la diagonal con un valor negativo (nodos en un ciclo de coste negativo).
  negative?: number[]
}) {
  return (
    <figure className="overflow-x-auto rounded-lg border bg-card p-3">
      <table className="border-collapse text-center font-mono text-sm tabular-nums">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <td />
            {names.map((name) => (
              <th key={name} scope="col" className="min-w-9 px-2 py-1 font-semibold text-muted-foreground">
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
              {row.map((value, j) => (
                <td
                  key={names[j]}
                  className={cn(
                    "min-w-9 px-2 py-1",
                    value === Infinity ? "text-muted-foreground/60" : i === j && value === 0 ? "text-muted-foreground" : "font-semibold",
                    marked.some(([a, b]) => a === i && b === j) && "rounded bg-primary/20",
                    i === j && negative.includes(i) && "rounded bg-destructive/20 text-destructive",
                  )}
                >
                  {dist(value)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="mt-2 text-xs text-muted-foreground">{caption}</figcaption>
    </figure>
  )
}

export const pathText = (names: string[], nodes: number[]) => nodes.map((i) => names[i]).join(" → ")
