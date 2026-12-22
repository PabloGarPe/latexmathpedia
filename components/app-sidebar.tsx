"use client"

import * as React from "react"
import {
  BookOpen,
  Clapperboard,
  ClipboardList,
  Command,
  FileText,
  GraduationCap,
  LifeBuoy,
  ListChecks,
  Megaphone,
  MessageSquare,
  Newspaper,
  Send,
  Wrench,
} from "lucide-react"

import { NavMain } from "@/components/nav-main"
import { NavSubjects } from "@/components/nav-subjects"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useAuth } from "@/contexts/auth-context"
import { useModerationStatus } from "@/hooks/api/use-comments"
import { formatCompactCount } from "@/lib/utils"
import Link from "next/link"
import logo from '@/public/icon-sm.png'

const dataSubjectsCatalog = {
  subjectsCatalog: [
    {
      title: "Asignaturas",
      url: "/asignaturas",
      icon: BookOpen,
      isActive: false,
    },
    {
      title: "Grados",
      url: "/grados",
      icon: GraduationCap,
      isActive: false,
    },
  ],
}

const dataResources = {
  resources: [
    {
      title: "Apuntes",
      url: "/apuntes",
      icon: FileText,
    },
    {
      title: "Cuestionarios",
      url: "/cuestionarios",
      icon: ListChecks,
    },
    {
      title: "Herramientas",
      url: "/herramientas",
      icon: Wrench,
    },
    {
      title: "Blog",
      url: "/blog",
      icon: Newspaper,
    },
  ],
}

const data = {
  navSecondary: [
    {
      title: "Support",
      url: "#",
      icon: LifeBuoy,
    },
    {
      title: "Feedback",
      url: "#",
      icon: Send,
    },
  ],
}

const dataAdminPanel = {
  adminPanel: [
    {
      title: "Grados",
      url: "/admin/grados",
      icon: GraduationCap,
      isActive: false,
    },
    {
      title: "PDFs",
      url: "/admin/apuntes",
      icon: Command,
      isActive: false,
    },
    {
      title: "Cuestionarios",
      url: "/admin/cuestionarios",
      icon: ClipboardList,
      isActive: false,
    },
    {
      title: "Comentarios",
      url: "/admin/comentarios",
      icon: MessageSquare,
      isActive: false,
    },
    {
      title: "Avisos",
      url: "/admin/avisos",
      icon: Megaphone,
      isActive: false,
    },
    {
      title: "Animaciones",
      url: "/admin/animaciones",
      icon: Clapperboard,
      isActive: false,
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { isAdmin, email, displayName, isAuthenticated } = useAuth();
  const showAdmin = isAuthenticated && isAdmin;
  const { data: moderation } = useModerationStatus(showAdmin);

  // Comentarios por revisar y, si la IA no responde, un punto ámbar (los nuevos esperan a un admin).
  const reviewCount = moderation?.reviewCount ?? 0;
  const aiDown = moderation?.aiAvailable === false;
  const commentsBadge =
    reviewCount > 0 || aiDown ? (
      <span className="flex items-center gap-1">
        {aiDown && (
          <>
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-amber-500" />
            <span className="sr-only">Moderación automática caída. </span>
          </>
        )}
        {reviewCount > 0 && (
          <>
            {formatCompactCount(reviewCount)}
            <span className="sr-only"> por revisar</span>
          </>
        )}
      </span>
    ) : null;
  const adminItems = dataAdminPanel.adminPanel.map((item) =>
    item.url === "/admin/comentarios" ? { ...item, badge: commentsBadge } : item,
  );

  const dataUser = {
    name: displayName || (email ? email.split('@')[0] : 'Usuario'),
    email: email || ''
  }



  return (
    <Sidebar
      className="top-(--header-height) h-[calc(100svh-var(--header-height))]!"
      {...props}
    >
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>

            <SidebarMenuButton size="lg" asChild>
              <Link href="/" className="flex items-center space-x-2">
                <img src={logo.src} alt="MathTexpedia" className="h-10 w-12 rounded-lg" />
                <div className="flex flex-col text-left">
                  <span className="truncate font-medium text-lg">MathTexpedia</span>
                  <span className="truncate text-sm text-muted-foreground">Por y para estudiantes</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={dataSubjectsCatalog.subjectsCatalog} title="Catálogo" />
        <NavSubjects />
        <NavMain items={dataResources.resources} title="Recursos" />
        {/* Solo mostrar admin panel si está autenticado y es admin */}
        {showAdmin && <NavMain items={adminItems} title="Admin Panel" />}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={dataUser} />
      </SidebarFooter>
    </Sidebar>
  )
}