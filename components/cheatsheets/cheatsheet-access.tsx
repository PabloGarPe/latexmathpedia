"use client"

import type { ReactNode } from "react"
import { EyeOff } from "lucide-react"
import { CheatsheetLanding } from "@/components/cheatsheets/cheatsheet-landing"
import { CheatsheetView } from "@/components/cheatsheets/cheatsheet-view"
import { Button } from "@/components/ui/button"
import { BreadcrumbLabel } from "@/contexts/breadcrumb-label-context"
import { useAuth } from "@/contexts/auth-context"
import { useCheatsheetContent } from "@/hooks/api/use-cheatsheets"
import { ApiError } from "@/lib/api/errors"
import { normalizeSections } from "@/lib/cheatsheet"
import { subjectHref } from "@/lib/routes"
import type { CheatsheetDto } from "@/lib/api/cheatsheets"

// De qué cuelga una chuleta en la miga de pan: su asignatura y su tema.
export function CheatsheetBreadcrumb({ cheatsheet }: { cheatsheet: CheatsheetDto }) {
  const { subject, subjectUnit: unit } = cheatsheet
  return (
    <BreadcrumbLabel
      label={cheatsheet.title ?? "Chuleta"}
      parents={[
        ...(subject?.id != null && subject.name ? [{ label: subject.name, href: subjectHref(subject.id) }] : []),
        ...(subject?.id != null && unit?.id != null && unit.name ? [{ label: unit.name, href: subjectHref(subject.id, unit.id) }] : []),
      ]}
    />
  )
}

// Quién ve qué (#379): sin sesión (y mientras se comprueba, que es lo que sale en el HTML del servidor) la ficha
// pública; con sesión, la chuleta entera, que se pide al montar. Las PUBLIC no pasan por ese camino: el servidor ya las
// pinta enteras y `fullView` las muestra a todos.
export function CheatsheetAccess({ cheatsheet, publicView, fullView }: { cheatsheet: CheatsheetDto; publicView: ReactNode; fullView?: ReactNode }) {
  const { isAuthenticated, loading } = useAuth()
  const signedIn = !loading && isAuthenticated
  if (fullView) {
    return (
      <>
        {fullView}
        {signedIn && <OpenRegistrar id={cheatsheet.id as number} />}
      </>
    )
  }
  if (signedIn) return <Loaded cheatsheet={cheatsheet} />
  return <>{publicView}</>
}

// Una PUBLIC ya viene entera en el HTML del servidor, que no lleva el JWT, así que el back no sabría que este usuario
// la ha abierto. Con sesión se pide el contenido igualmente (en segundo plano, sin pintarlo) para que cuente en la
// ruta de estudio (#459); la caché de `useCheatsheetContent` lo comparte con quien lo pida después.
function OpenRegistrar({ id }: { id: number }) {
  useCheatsheetContent(id)
  return null
}

// Lo que el servidor no encuentra (`GET /public/cheatsheet/{id}` da 404: no existe o está oculta). El servidor no ve la
// sesión, así que es aquí donde el admin la pide con `GET /cheatsheet/{id}`, que también trae las ocultas; para los demás,
// `unavailable`.
export function HiddenCheatsheet({ id, unavailable }: { id: number; unavailable: ReactNode }) {
  const { isAdmin, loading } = useAuth()
  const asAdmin = !loading && isAdmin
  const { data, isPending } = useCheatsheetContent(id, { admin: true, enabled: asAdmin })

  if (!asAdmin) return <>{unavailable}</>
  if (isPending) return <CheatsheetSkeleton />
  if (!data?.sections) return <>{unavailable}</>
  return (
    <>
      <CheatsheetBreadcrumb cheatsheet={data} />
      {!data.visible && (
        <div className="mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6 print:hidden">
          <p className="flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-200">
            <EyeOff className="size-4 shrink-0" aria-hidden="true" />
            Está oculta: solo la ven los administradores.
          </p>
        </div>
      )}
      <CheatsheetView cheatsheet={data} sections={normalizeSections(data.sections)} />
    </>
  )
}

function CheatsheetSkeleton() {
  return (
    <div className="mx-auto w-full max-w-4xl animate-pulse space-y-4 px-4 py-6 sm:px-6" aria-busy="true" aria-label="Cargando la chuleta">
      <div className="h-4 w-40 rounded bg-muted" />
      <div className="h-8 w-2/3 rounded bg-muted" />
      <div className="h-64 rounded-lg bg-muted" />
    </div>
  )
}

function Loaded({ cheatsheet }: { cheatsheet: CheatsheetDto }) {
  const id = cheatsheet.id as number
  const { isAdmin } = useAuth()
  const { data, error, isPending, refetch } = useCheatsheetContent(id, { admin: isAdmin })

  if (data?.sections) return <CheatsheetView cheatsheet={{ ...cheatsheet, ...data }} sections={normalizeSections(data.sections)} />
  if (error instanceof ApiError && error.code === "PLAN_REQUIRED") return <CheatsheetLanding cheatsheet={cheatsheet} needsPlan />
  if (isPending) return <CheatsheetSkeleton />
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-3 px-4 py-16 text-center">
      <p className="font-semibold">No se pudo cargar la chuleta.</p>
      <Button type="button" variant="outline" className="cursor-pointer" onClick={() => refetch()}>
        Reintentar
      </Button>
    </div>
  )
}
