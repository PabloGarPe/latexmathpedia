"use client"

import { PageContainer } from "@/components/page-shell"
import { ProfileCard } from "@/components/settings/profile-card"
import { ProfileNav } from "@/components/settings/profile-nav"
import { useProtectedRoute } from "@/hooks/use-protected-route"

// Marco común de las pantallas de perfil/ajustes: ficha de la persona y menú en dos grupos a la
// izquierda (encima en móvil). Cada sección es una ruta propia bajo /perfil y lleva su `<h1>`.
export default function ProfileShell({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useProtectedRoute()

  if (loading || !isAuthenticated) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="h-32 w-32 animate-spin rounded-full border-b-2 border-gray-900"></div>
      </div>
    )
  }

  return (
    <PageContainer className="max-w-5xl">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-10">
        <div className="min-w-0 space-y-4 md:space-y-5">
          <ProfileCard />
          <ProfileNav />
        </div>
        <div className="min-w-0 space-y-5">{children}</div>
      </div>
    </PageContainer>
  )
}
