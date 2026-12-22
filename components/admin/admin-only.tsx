"use client"

import type { ReactNode } from "react"
import { useAdminRoute } from "@/hooks/use-protected-route"

// Envuelve una página de administración hecha en el servidor: solo la pinta con sesión de administrador, y si
// no, `useAdminRoute` redirige.
export function AdminOnly({ children }: { children: ReactNode }) {
  const { isAuthenticated, isAdmin, loading } = useAdminRoute()
  if (loading || !isAuthenticated || !isAdmin) return null
  return children
}
