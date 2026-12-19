"use client"

import type { ReactNode } from "react"
import { CheatsheetLanding } from "@/components/cheatsheets/cheatsheet-landing"
import { CheatsheetView } from "@/components/cheatsheets/cheatsheet-view"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/auth-context"
import { useCheatsheetContent } from "@/hooks/api/use-cheatsheets"
import { ApiError } from "@/lib/api/errors"
import { normalizeSections } from "@/lib/cheatsheet"
import type { CheatsheetDto } from "@/lib/api/cheatsheets"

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

function Loaded({ cheatsheet }: { cheatsheet: CheatsheetDto }) {
  const id = cheatsheet.id as number
  const { data, error, isPending, refetch } = useCheatsheetContent(id)

  if (data?.sections) return <CheatsheetView cheatsheet={{ ...cheatsheet, ...data }} sections={normalizeSections(data.sections)} />
  if (error instanceof ApiError && error.code === "PLAN_REQUIRED") return <CheatsheetLanding cheatsheet={cheatsheet} needsPlan />
  if (isPending) {
    return (
      <div className="mx-auto w-full max-w-4xl animate-pulse space-y-4 px-4 py-6 sm:px-6" aria-busy="true" aria-label="Cargando la chuleta">
        <div className="h-4 w-40 rounded bg-muted" />
        <div className="h-8 w-2/3 rounded bg-muted" />
        <div className="h-64 rounded-lg bg-muted" />
      </div>
    )
  }
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-3 px-4 py-16 text-center">
      <p className="font-semibold">No se pudo cargar la chuleta.</p>
      <Button type="button" variant="outline" className="cursor-pointer" onClick={() => refetch()}>
        Reintentar
      </Button>
    </div>
  )
}
