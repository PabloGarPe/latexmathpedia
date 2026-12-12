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
    // Ítem anunciado pero sin página todavía: se pinta atenuado y sin enlace.
    disabled?: boolean
  }[],
  title: string
}) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{title}</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => (
          <SidebarMenuItem key={item.title}>
            {item.disabled ? (
              <SidebarMenuButton aria-disabled="true" tooltip={item.title} className="cursor-default opacity-60 hover:bg-transparent">
                <item.icon />
                <span>{item.title}</span>
              </SidebarMenuButton>
            ) : (
              <SidebarMenuButton asChild tooltip={item.title}>
                <Link href={item.url}>
                  <item.icon />
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            )}
            {item.badge != null && <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>}
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  )
}
