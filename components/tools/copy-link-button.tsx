"use client"

import { Link2, RotateCcw } from "lucide-react"
import toast from "react-hot-toast"
import { Button } from "@/components/ui/button"

// «Copiar enlace»: la URL ya lleva los valores de los campos (`useToolState`), así que se comparte tal cual.
export function ToolActions({ onReset }: { onReset: () => void }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success("Enlace copiado")
    } catch {
      toast.error("No se pudo copiar el enlace")
    }
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" onClick={copy} className="cursor-pointer">
        <Link2 aria-hidden="true" />
        Copiar enlace
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={onReset} className="cursor-pointer">
        <RotateCcw aria-hidden="true" />
        Restablecer
      </Button>
    </div>
  )
}
