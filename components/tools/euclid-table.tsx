"use client"

import { DataTable } from "@/components/tools/data-table"
import type { ExtendedGcd } from "@/lib/tools/discrete/modular"

// Tabla del algoritmo de Euclides extendido: cada fila cumple r = a·s + b·t.
export function EuclidTable({ euclid, caption }: { euclid: ExtendedGcd; caption: string }) {
  return (
    <DataTable
      caption={caption}
      columns={["Paso", "Cociente q", "Resto r", "s", "t"]}
      rows={euclid.rows.map((row, index) => ({
        key: index,
        highlighted: row.remainder === euclid.gcd && index === euclid.rows.length - 2,
        cells: [
          index === 0 ? "a" : index === 1 ? "b" : String(index - 1),
          row.quotient == null ? "—" : row.quotient.toString(),
          row.remainder.toString(),
          row.s.toString(),
          row.t.toString(),
        ],
      }))}
    />
  )
}
