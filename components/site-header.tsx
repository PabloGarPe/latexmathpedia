"use client"

import { ChevronRight, SidebarIcon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { GlobalSearch } from "@/components/search/global-search"
import { usePdfs } from "@/hooks/api/use-pdfs"
import { useQuiz } from "@/hooks/api/use-quizzes"
import { useDegree } from "@/hooks/api/use-degrees"
import { useSubject } from "@/hooks/api/use-subjects"
import { useAuth } from "@/contexts/auth-context"
import { useBreadcrumbLabel } from "@/contexts/breadcrumb-label-context"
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
import logo from "@/public/icon-sm.png"

function capitalizeFirstLetter(string: string) {
  return string.charAt(0).toUpperCase() + string.slice(1);
}

// Etiqueta de cada segmento de la URL en el breadcrumb.
const SEGMENT_LABELS: Record<string, string> = {
  asignaturas: "Asignaturas",
  grados: "Grados",
  cuestionarios: "Cuestionarios",
  apuntes: "Apuntes",
  herramientas: "Herramientas",
  notificaciones: "Notificaciones",
  perfil: "Perfil",
  cuenta: "Cuenta y seguridad",
  actividad: "Actividad",
  blog: "Blog",
  buscar: "Buscar",
  facturacion: "Apoya el proyecto",
  contacto: "Contacto",
  "sobre-nosotros": "Sobre MathTexpedia",
  "preguntas-frecuentes": "Preguntas frecuentes",
  legal: "Legal",
  privacidad: "Política de privacidad",
  cookies: "Política de cookies",
  terminos: "Términos de servicio",
  admin: "Administración",
  comentarios: "Comentarios",
  avisos: "Avisos",
  importar: "Importar",
  intento: "Intento",
}

// Etiquetas que dependen de dónde cuelga el segmento.
const PATH_LABELS: Record<string, string> = {
  "/perfil/asignaturas": "Mis asignaturas",
}

// Segmentos que agrupan páginas pero no tienen página propia: se muestran sin enlace.
const UNLINKED_PATHS = new Set(["/legal"])

type Crumb = { label: string; href?: string }

// Los PDFs y cuestionarios cuelgan de una asignatura, así que su breadcrumb sigue esa jerarquía
// (Inicio > Asignaturas > Asignatura > PDF) en lugar de la URL (/apuntes/12). Los hooks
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
  const subjectId = idAfter("asignaturas")
  const pdfId = isAdmin ? null : idAfter("apuntes")
  const quizId = isAdmin ? null : idAfter("cuestionarios")

  const degreeId = idAfter("grados")
  const postTitle = useBreadcrumbLabel()

  const subject = useSubject(subjectId)
  const degree = useDegree(degreeId)
  const pdfs = usePdfs(pdfId != null)
  // GET /quiz/{id} exige sesión, igual que en las páginas. En admin (editor de cuestionario)
  // el breadcrumb sigue la URL, pero con el nombre en vez del id.
  const quiz = useQuiz(isAuthenticated ? (isAdmin ? idAfter("cuestionarios") : quizId) : null)
  const pdf = pdfs.data?.find((p) => p.id === pdfId)

  const hrefAt = (index: number) => `/${pathSegments.slice(0, index + 1).join("/")}`
  const segmentLabel = (segment: string, index: number) => {
    const parent = pathSegments[index - 1]
    const name =
      parent === "asignaturas" ? subject.data?.name
      : parent === "grados" ? degree.data?.name
      : parent === "cuestionarios" ? quiz.data?.name
      : parent === "blog" ? (postTitle ?? "Entrada")
      : parent === "herramientas" ? (postTitle ?? "Herramienta")
      : undefined
    return (
      name ??
      PATH_LABELS[hrefAt(index)] ??
      SEGMENT_LABELS[segment] ??
      capitalizeFirstLetter(segment)
    )
  }

  if (pdfId == null && quizId == null) {
    // "MathTexpedia" ya enlaza a la portada; "Inicio" solo se muestra estando en ella.
    if (pathSegments.length === 0) return [{ label: "Inicio", href: "/" }]
    return pathSegments.map((segment, index) => {
      const href = hrefAt(index)
      return {
        label: segmentLabel(decodeURIComponent(segment), index),
        href: UNLINKED_PATHS.has(href) ? undefined : href,
      }
    })
  }

  const entity = pdfId != null ? pdf : quiz.data
  const crumbs: Crumb[] = [{ label: "Asignaturas", href: "/asignaturas" }]
  if (entity?.subject?.id != null && entity.subject.name) {
    crumbs.push({
      label: entity.subject.name,
      href: subjectHref(entity.subject.id, entity.subjectUnit?.id),
    })
  }
  crumbs.push({
    label: entity?.name ?? (pdfId != null ? "PDF" : "Cuestionario"),
    href: hrefAt(1),
  })
  if (pathSegments[2] === "intento") crumbs.push({ label: "Intento", href: hrefAt(2) })
  return crumbs
}

export function SiteHeader() {
  const { toggleSidebar } = useSidebar()
  const pathname = usePathname() // Obtener la ruta actual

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
          aria-label="Abrir o cerrar el menú lateral"
        >
          <SidebarIcon />
        </Button>
        <Separator orientation="vertical" className="mr-2 h-4" />
        {/* En móvil el breadcrumb no cabe: queda el logo como marca y acceso al inicio. */}
        <Link href="/" className="shrink-0 sm:hidden" aria-label="MathTexpedia, inicio">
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
            <Link href="/contacto" aria-label="Versión beta: informar de un problema">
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
        <GlobalSearch className="ml-auto" />
        <NotificationBell />
        <ModeToggle />
      </div>
    </header>
  )
}
