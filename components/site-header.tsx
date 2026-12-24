"use client"

import { ChevronRight, SidebarIcon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { GlobalSearch } from "@/components/search/global-search"
import { usePdfById, usePdfs } from "@/hooks/api/use-pdfs"
import { useQuiz } from "@/hooks/api/use-quizzes"
import { useDegree } from "@/hooks/api/use-degrees"
import { useSubject } from "@/hooks/api/use-subjects"
import { useAuth } from "@/contexts/auth-context"
import { useBreadcrumbLabel, useBreadcrumbParents } from "@/contexts/breadcrumb-label-context"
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
import { cn } from "@/lib/utils"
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
  examenes: "Exámenes",
  chuletas: "Chuletas",
}

// Etiquetas que dependen de dónde cuelga el segmento.
const PATH_LABELS: Record<string, string> = {
  "/perfil/asignaturas": "Mis asignaturas",
  "/blog/curiosidades": "Curiosidades",
  "/blog/apuntes": "Apuntes en web",
  "/blog/ejercicios": "Ejercicios resueltos",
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
  const labelParents = useBreadcrumbParents()

  const subject = useSubject(subjectId)
  const degree = useDegree(degreeId)
  const pdfs = usePdfs(pdfId != null)
  // GET /quiz/{id} exige sesión, igual que en las páginas. En admin (editor de cuestionario)
  // el breadcrumb sigue la URL, pero con el nombre en vez del id.
  const quiz = useQuiz(isAuthenticated ? (isAdmin ? idAfter("cuestionarios") : quizId) : null)
  // El catálogo solo trae apuntes: un ejercicio resuelto o un examen (#378) se pide por su id.
  const catalogPdf = pdfs.data?.find((p) => p.id === pdfId)
  const otherPdf = usePdfById(pdfId, pdfs.isSuccess && !catalogPdf)
  const pdf = catalogPdf ?? otherPdf.data

  const hrefAt = (index: number) => `/${pathSegments.slice(0, index + 1).join("/")}`
  const segmentLabel = (segment: string, index: number) => {
    const parent = pathSegments[index - 1]
    const name =
      parent === "asignaturas" ? subject.data?.name
      : parent === "grados" ? degree.data?.name
      : parent === "cuestionarios" ? quiz.data?.name
      : parent === "blog" ? (postTitle ?? PATH_LABELS[hrefAt(index)] ?? "Entrada")
      : parent === "herramientas" ? (postTitle ?? "Herramienta")
      : undefined
    return (
      name ??
      PATH_LABELS[hrefAt(index)] ??
      SEGMENT_LABELS[segment] ??
      capitalizeFirstLetter(segment)
    )
  }

  // Una chuleta (#379) cuelga de su asignatura y su tema: la página declara el camino entero.
  if (pathSegments[0] === "chuletas" && pathSegments.length === 2) {
    return [{ label: "Asignaturas", href: "/asignaturas" }, ...labelParents, { label: postTitle ?? "Chuleta", href: hrefAt(1) }]
  }

  // Un artículo del blog cuelga de su pestaña (#697), que tampoco está en su dirección.
  if (pathSegments[0] === "blog" && pathSegments.length === 2 && labelParents.length > 0) {
    return [{ label: "Blog", href: "/blog" }, ...labelParents, { label: postTitle ?? "Entrada", href: hrefAt(1) }]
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
        {/* Migas y aviso de beta comparten un hueco que se lleva lo que sobra (el buscador queda a la derecha):
            es el contenedor al que miran las migas, porque el ancho que les queda no es el de la ventana —lo
            comen el menú lateral y el buscador—. */}
        <div className="@container flex min-w-0 flex-1 items-center gap-2">
          {/* Una sola línea (#532): la cabecera mide lo que mide, así que con nombres largos (asignatura, apunte)
              las migas se acortan con «…» (el nombre entero, en el `title`) en vez de partirse y salirse. Si ni así
              caben se quitan primero las intermedias y luego «MathTexpedia», para que la última siga legible. */}
          <Breadcrumb className="hidden min-w-0 sm:block">
            <BreadcrumbList className="flex-nowrap">
              <BreadcrumbItem className="hidden shrink-0 @2xs:inline-flex">
                <BreadcrumbLink asChild>
                  <Link href="/">MathTexpedia</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <ChevronRight size={13} className="hidden shrink-0 @2xs:block" />
              {crumbs.map((crumb, index) => {
                const isLast = index === crumbs.length - 1

                return (
                  // Las intermedias largas ceden antes que la última, que es donde estás; las cortas («Asignaturas») no.
                  <BreadcrumbItem key={index} className={cn("min-w-0", isLast ? "shrink" : cn("hidden @xl:inline-flex", crumb.label.length <= 14 ? "shrink-0" : "shrink-[2]"))}>
                    {isLast ? (
                      <BreadcrumbPage className="truncate" title={crumb.label}>
                        {crumb.label}
                      </BreadcrumbPage>
                    ) : crumb.href ? (
                      <BreadcrumbLink asChild>
                        <Link href={crumb.href} className="truncate" title={crumb.label}>
                          {crumb.label}
                        </Link>
                      </BreadcrumbLink>
                    ) : (
                      <span className="truncate" title={crumb.label}>
                        {crumb.label}
                      </span>
                    )}
                    {!isLast && <BreadcrumbSeparator className="shrink-0" />}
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
        </div>
        <GlobalSearch />
        <NotificationBell />
        <ModeToggle />
      </div>
    </header>
  )
}
