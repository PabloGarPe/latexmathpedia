import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

// Tabla de resultados: cifras alineadas a la derecha y filas resaltables (las del cálculo).
export function DataTable({
  caption,
  columns,
  rows,
}: {
  caption: string
  columns: string[]
  rows: { key: string | number; cells: React.ReactNode[]; highlighted?: boolean }[]
}) {
  return (
    <div className="rounded-lg border">
      <Table>
        <caption className="px-3 py-2 text-left text-xs text-muted-foreground">{caption}</caption>
        <TableHeader>
          <TableRow>
            {columns.map((column, index) => (
              <TableHead key={column} scope="col" className={cn(index > 0 && "text-right")}>
                {column}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.key} className={cn(row.highlighted && "bg-primary/10")}>
              {row.cells.map((cell, index) => (
                <TableCell key={index} className={cn("tabular-nums", index > 0 && "text-right")}>
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
