"use client"

import { ChevronRight, SidebarIcon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { SearchForm } from "@/components/search-form"
import { useSearch } from "@/contexts/search-context" // Importar el contexto de búsqueda
import { usePdfs } from "@/hooks/api/use-pdfs"
import { useQuiz } from "@/hooks/api/use-quizzes"
import { useDegree } from "@/hooks/api/use-degrees"
import { useSubject } from "@/hooks/api/use-subjects"
import { useAuth } from "@/contexts/auth-context"
import { subjectHref } from "@/lib/routes"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { useSidebar } from "@/components/ui/sidebar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { NotificationBell } from "@/components/notifications/notification-bell"
import { ModeToggle } from "./mode-toggle"
import logo from "@/public/icon.png"

function capitalizeFirstLetter(string: string) {
  return string.charAt(0).toUpperCase() + string.slice(1);
}

// Segmentos de la URL en inglés que se muestran traducidos.
const SEGMENT_LABELS: Record<string, string> = {
  dashboard: "Inicio",
  subjects: "Asignaturas",
  degrees: "Grados",
  quizzes: "Cuestionarios",
  pdfs: "PDFs",
  notifications: "Notificaciones",
  profile: "Perfil",
  account: "Cuenta y seguridad",
  activity: "Actividad",
  blog: "Blog",
  billing: "Apoya el proyecto",
  contact: "Contacto",
  "contact-us": "Contáctanos",
  "about-us": "Sobre MathTexpedia",
  faq: "Preguntas frecuentes",
  legal: "Legal",
  "privacy-policy": "Política de privacidad",
  "cookies-policy": "Política de cookies",
  "terms-of-service": "Términos de servicio",
  admin: "Administración",
  comments: "Comentarios",
  announcements: "Avisos",
  import: "Importar",
  attempt: "Intento",
}

// Etiquetas que dependen de dónde cuelga el segmento.
const PATH_LABELS: Record<string, string> = {
  "/dashboard/profile/subjects": "Mis asignaturas",
}

// Segmentos que agrupan páginas pero no tienen página propia: se muestran sin enlace.
const UNLINKED_PATHS = new Set(["/dashboard/contact", "/dashboard/legal"])

type Crumb = { label: string; href?: string }

// Los PDFs y cuestionarios cuelgan de una asignatura, así que su breadcrumb sigue esa jerarquía
// (Inicio > Asignaturas > Asignatura > PDF) en lugar de la URL (/pdfs/12). Los hooks
// comparten caché con las propias pantallas, así que no suman peticiones salvo la primera vez.
function useCrumbs(pathSegments: string[]): Crumb[] {
  const { isAuthenticated } = useAuth()
  const idAfter = (parent: string) => {
    const i = pathSegments.indexOf(parent)
    const raw = i >= 0 ? pathSegments[i + 1] : undefined
    return raw && /^\d+$/.test(raw) ? Number(raw) : null
  }
  // Las rutas de admin conservan su breadcrumb por URL.
  const isAdmin = pathSegments.includes("admin")
  const subjectId = idAfter("subjects")
  const pdfId = isAdmin ? null : idAfter("pdfs")
  const quizId = isAdmin ? null : idAfter("quizzes")

  const degreeId = idAfter("degrees")

  const subject = useSubject(subjectId)
  const degree = useDegree(degreeId)
  const pdfs = usePdfs(pdfId != null)
  // GET /quiz/{id} exige sesión, igual que en las páginas. En admin (editor de cuestionario)
  // el breadcrumb sigue la URL, pero con el nombre en vez del id.
  const quiz = useQuiz(isAuthenticated ? (isAdmin ? idAfter("quizzes") : quizId) : null)
  const pdf = pdfs.data?.find((p) => p.id === pdfId)

  const hrefAt = (index: number) => `/${pathSegments.slice(0, index + 1).join("/")}`
  const segmentLabel = (segment: string, index: number) => {
    const parent = pathSegments[index - 1]
    const name =
      parent === "subjects" ? subject.data?.name
      : parent === "degrees" ? degree.data?.name
      : parent === "quizzes" ? quiz.data?.name
      : parent === "blog" ? "Entrada"
      : undefined
    return (
      name ??
      PATH_LABELS[hrefAt(index)] ??
      SEGMENT_LABELS[segment] ??
      capitalizeFirstLetter(segment)
    )
  }

  if (pdfId == null && quizId == null) {
    return pathSegments.map((segment, index) => {
      const href = hrefAt(index)
      return {
        label: segmentLabel(decodeURIComponent(segment), index),
        href: UNLINKED_PATHS.has(href) ? undefined : href,
      }
    })
  }

  const entity = pdfId != null ? pdf : quiz.data
  const root = pathSegments[0]
  const crumbs: Crumb[] = [
    { label: SEGMENT_LABELS[root] ?? capitalizeFirstLetter(root), href: `/${root}` },
    { label: "Asignaturas", href: `/${root}/subjects` },
  ]
  if (entity?.subject?.id != null && entity.subject.name) {
    crumbs.push({
      label: entity.subject.name,
      href: subjectHref(entity.subject.id, entity.subjectUnit?.id),
    })
  }
  crumbs.push({
    label: entity?.name ?? (pdfId != null ? "PDF" : "Cuestionario"),
    href: hrefAt(2),
  })
  if (pathSegments[3] === "attempt") crumbs.push({ label: "Intento", href: hrefAt(3) })
  return crumbs
}

export function SiteHeader() {
  const { toggleSidebar } = useSidebar()
  const { setSearchQuery } = useSearch()
  const pathname = usePathname() // Obtener la ruta actual

  const handleSearch = (query: string) => {
    setSearchQuery(query)
  }

  // Dividir la ruta en segmentos para generar los breadcrumbs
  const pathSegments = pathname.split("/").filter(Boolean)
  const crumbs = useCrumbs(pathSegments)

  return (
    <header className="bg-background sticky top-0 z-50 flex w-full items-center border-b">
      <div className="flex h-(--header-height) w-full items-center gap-2 px-4">
        <Button
          className="h-8 w-8"
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
        >
          <SidebarIcon />
        </Button>
        <Separator orientation="vertical" className="mr-2 h-4" />
        {/* En móvil el breadcrumb no cabe: queda el logo como marca y acceso al inicio. */}
        <Link href="/dashboard" className="shrink-0 sm:hidden" aria-label="MathTexpedia, inicio">
          <img src={logo.src} alt="" className="h-7 w-8 rounded-md" />
        </Link>
        <Breadcrumb className="hidden sm:block">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/">MathTexpedia</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <ChevronRight size={13}/>
            {crumbs.map((crumb, index) => {
              const isLast = index === crumbs.length - 1

              return (
                <BreadcrumbItem key={index}>
                  {isLast ? (
                    <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                  ) : crumb.href ? (
                    <BreadcrumbLink asChild>
                      <Link href={crumb.href}>{crumb.label}</Link>
                    </BreadcrumbLink>
                  ) : (
                    <span>{crumb.label}</span>
                  )}
                  {!isLast && <BreadcrumbSeparator />}
                </BreadcrumbItem>
              )
            })}
          </BreadcrumbList>
        </Breadcrumb>
        {/* Aviso de beta: siempre visible (también en móvil, donde el breadcrumb se oculta) y
            enlaza al formulario de contacto para reportar fallos. */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Link href="/dashboard/contact/contact-us" aria-label="Versión beta: informar de un problema">
              <Badge
                variant="outline"
                className="shrink-0 border-amber-500/50 bg-amber-500/10 uppercase tracking-wide text-amber-700 hover:bg-amber-500/20 dark:text-amber-400"
              >
                Beta
              </Badge>
            </Link>
          </TooltipTrigger>
          <TooltipContent>
            Estamos en beta: puede haber fallos. ¿Has encontrado alguno? Cuéntanoslo.
          </TooltipContent>
        </Tooltip>
        <SearchForm className="w-full sm:ml-auto sm:w-auto" onSearch={handleSearch} />
        <NotificationBell />
        <ModeToggle />
      </div>
    </header>
  )
}
