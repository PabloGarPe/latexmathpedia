"use client"

import { Printer } from "lucide-react"
import { Button } from "@/components/ui/button"

// Imprime la chuleta tal cual: el `@media print` de globals.css deja solo la página (sin menú, cabecera ni pie).
export function PrintButton() {
  return (
    <Button type="button" size="sm" variant="outline" className="cursor-pointer print:hidden" onClick={() => window.print()}>
      <Printer className="h-4 w-4" />
      Imprimir
    </Button>
  )
}
