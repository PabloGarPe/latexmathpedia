"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bell, BookOpen, ListChecks, Medal, Shield, UserRound, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

type ProfileSection = { href: string; label: string; icon: LucideIcon }

// Secciones del perfil en dos grupos, cada una en su ruta. Para añadir una: crear
// `app/(site)/perfil/<x>/page.tsx` y añadirla aquí. `/perfil` sigue siendo el formulario: de él
// dependen `ProfileCompletionGuard` y el enlace de la notificación de bienvenida.
export const PROFILE_GROUPS: { label: string; sections: ProfileSection[] }[] = [
  {
    label: "Tú",
    sections: [
      { href: "/perfil", label: "Perfil", icon: UserRound },
      { href: "/perfil/asignaturas", label: "Mis asignaturas", icon: BookOpen },
      { href: "/perfil/actividad", label: "Actividad", icon: ListChecks },
      { href: "/perfil/insignias", label: "Insignias", icon: Medal },
    ],
  },
  {
    label: "Ajustes",
    sections: [
      { href: "/perfil/notificaciones", label: "Notificaciones", icon: Bell },
      { href: "/perfil/cuenta", label: "Cuenta y seguridad", icon: Shield },
    ],
  },
]

// Lateral en pantallas anchas, con el nombre de cada grupo; en móvil, una fila con scroll
// horizontal encima del contenido (los nombres de grupo solo los leen los lectores de pantalla).
export function ProfileNav() {
  const pathname = usePathname()

  return (
    <nav aria-label="Secciones del perfil">
      <div className="-mx-1 flex gap-1 overflow-x-auto px-1 md:mx-0 md:flex-col md:gap-5 md:overflow-visible md:px-0">
        {PROFILE_GROUPS.map((group) => (
          <div key={group.label} role="group" aria-label={group.label} className="flex gap-1 md:flex-col md:gap-0.5">
            <p aria-hidden className="hidden px-2.5 pb-1 text-xs text-muted-foreground md:block">
              {group.label}
            </p>
            {group.sections.map(({ href, label, icon: Icon }) => {
              const active = pathname === href
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm transition-colors",
                    active
                      ? "bg-accent font-medium text-accent-foreground"
                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              )
            })}
          </div>
        ))}
      </div>
    </nav>
  )
}
