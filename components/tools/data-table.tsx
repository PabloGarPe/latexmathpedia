"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

// Hasta 12 filas se enseñan todas; con más, las 10 primeras (y la resaltada) y un botón para el resto.
const SHOW_ALL_UP_TO = 12
const SHOWN = 10

// Tabla de resultados (#476): cifras alineadas a la derecha, filas resaltables (las del cálculo) y la
// primera columna fija al desplazarla en horizontal. Las filas que sobran van ya en el DOM, con `hidden`.
export function DataTable({
  caption,
  columns,
  rows,
  moreLabel,
}: {
  caption: string
  columns: string[]
  rows: { key: string | number; cells: React.ReactNode[]; highlighted?: boolean }[]
  // Texto del botón que despliega el resto («Ver las 20 iteraciones»); por omisión «Ver las N filas».
  moreLabel?: string
}) {
  const [expanded, setExpanded] = useState(false)
  const folded = rows.length > SHOW_ALL_UP_TO && !expanded

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <Table>
        <caption className="px-3 py-2 text-left text-xs text-muted-foreground">{caption}</caption>
        <TableHeader>
          <TableRow>
            {columns.map((column, index) => (
              <TableHead key={column} scope="col" className={cn(index > 0 ? "text-right" : "sticky left-0 z-10 bg-card")}>
                {column}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, position) => (
            <TableRow key={row.key} className={cn(row.highlighted && "bg-primary/10", folded && position >= SHOWN && !row.highlighted && "hidden")}>
              {row.cells.map((cell, index) => (
                <TableCell key={index} className={cn("tabular-nums", index > 0 ? "text-right" : cn("sticky left-0 z-10", row.highlighted ? "bg-[color-mix(in_oklab,var(--primary)_10%,var(--card))]" : "bg-card"))}>
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {folded && (
        <button type="button" onClick={() => setExpanded(true)} className="w-full border-t px-3 py-2.5 text-left text-sm font-medium hover:bg-muted/50">
          {moreLabel ?? `Ver las ${rows.length} filas`}
        </button>
      )}
    </div>
  )
}
