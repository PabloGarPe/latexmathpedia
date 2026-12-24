"use client"

import { useEffect } from "react"
import { Printer } from "lucide-react"
import { Button } from "@/components/ui/button"

// Imprime la chuleta tal cual: el `@media print` de globals.css deja solo la página (sin menú, cabecera ni pie).
// En papel va siempre con los colores claros: con el tema oscuro el texto saldría casi blanco. Con los eventos de impresión
// vale también para Ctrl + P.
export function PrintButton() {
  useEffect(() => {
    const root = document.documentElement
    let wasDark = false
    const before = () => {
      wasDark = root.classList.contains("dark")
      root.classList.remove("dark")
    }
    const after = () => {
      if (wasDark) root.classList.add("dark")
      wasDark = false
    }
    window.addEventListener("beforeprint", before)
    window.addEventListener("afterprint", after)
    return () => {
      window.removeEventListener("beforeprint", before)
      window.removeEventListener("afterprint", after)
    }
  }, [])

  return (
    <Button type="button" size="sm" variant="outline" className="cursor-pointer print:hidden" onClick={() => window.print()}>
      <Printer className="h-4 w-4" />
      Imprimir
    </Button>
  )
}
