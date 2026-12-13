"use client"

import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { useToast } from "@/hooks/use-toast"

// Los PDF piden sesión: sin ella, el clic en una tarjeta o fila de apuntes no navega y lleva a iniciar
// sesión (con vuelta al PDF). Lo comparten `PDFCard` y las filas de la ficha de asignatura.
export function usePdfGate(href: string) {
  const { isAuthenticated } = useAuth()
  const toast = useToast()
  const router = useRouter()

  function onNavigate(event: React.MouseEvent) {
    if (isAuthenticated) return
    event.preventDefault()
    toast.error("Debes iniciar sesión para acceder a los archivos PDF. Los blogs son de acceso libre.")
    router.push(`/auth/login?redirect=${encodeURIComponent(href)}`)
  }

  return { isAuthenticated, onNavigate }
}
