"use client"

import type { ReactNode } from "react"
import { type LucideIcon } from "lucide-react"
import Link from "next/link"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

export function NavMain({
  items,
  title
}: {
  items: {
    title: string
    url: string
    icon: LucideIcon
    // Contador o indicador a la derecha del ítem (se oculta con la barra colapsada a iconos).
    badge?: ReactNode
  }[],
  title: string
}) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{title}</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => (
          <SidebarMenuItem key={item.title}>
            <SidebarMenuButton asChild tooltip={item.title}>
              {/* Link y no <a>: un <a> recarga la página entera, se pierde la caché de
                  TanStack Query y toda la sidebar vuelve a pedirse y a salir "Cargando". */}
              <Link href={item.url}>
                <item.icon />
                <span>{item.title}</span>
              </Link>
            </SidebarMenuButton>
            {item.badge != null && <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>}
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  )
}
