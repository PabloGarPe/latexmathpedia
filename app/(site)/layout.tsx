"use client"

import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { MainFooter } from "@/components/main-footer"
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar"
import { EditModeProvider } from "@/contexts/edit-mode-context"
import { BadgeWatcher } from "@/components/badges/badge-watcher"
import { ChatWidget } from "@/components/chat-widget"
import { ProfileCompletionBanner } from "@/components/profile/profile-completion-banner"
import { ProfileCompletionGuard } from "@/components/profile/profile-completion-guard"
import { useAuth } from "@/contexts/auth-context"
import { BreadcrumbLabelProvider } from "@/contexts/breadcrumb-label-context"

export const iframeHeight = "800px"

export const description = "A sidebar with a header and a search form."

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth()

  return (
    <div className="[--header-height:calc(--spacing(14))]">
      <EditModeProvider>
        <BreadcrumbLabelProvider>
        <SidebarProvider className="flex flex-col min-h-screen">
          {isAuthenticated && <ProfileCompletionGuard />}
          {isAuthenticated && <BadgeWatcher />}
          <SiteHeader />
          <div className="flex flex-1">
            <AppSidebar />
            {/* min-w-0: un hijo flex no baja de su ancho de contenido (min-width: auto), así que
                con el menú abierto y la ventana estrecha el contenido (rejilla, carruseles de
                PDFs) ensanchaba toda la página en vez de ajustarse al hueco junto a la barra. */}
            <SidebarInset className="flex min-w-0 flex-col">
              {isAuthenticated && <ProfileCompletionBanner />}
              {/* min-h: el pie no asoma en la primera pantalla mientras una página carga por trozos;
                  su salto al llegar el contenido, fuera de la vista, no cuenta como desplazamiento (#526). */}
              <div className="min-h-[calc(100svh-var(--header-height))] min-w-0 flex-1">
                {children}
              </div>
              <MainFooter />
            </SidebarInset>
          </div>
        </SidebarProvider>
        </BreadcrumbLabelProvider>
      </EditModeProvider>

      <ChatWidget />
    </div>
  )
}
