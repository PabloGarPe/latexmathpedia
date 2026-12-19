import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { CheatsheetHeader, CheatsheetIndex } from "@/components/cheatsheets/cheatsheet-view"
import { Button } from "@/components/ui/button"
import type { CheatsheetDto } from "@/lib/api/cheatsheets"
import { cheatsheetHref } from "@/lib/cheatsheet"
import { loginHref, registerHref } from "@/lib/auth-links"

// Ficha pública de una chuleta, en el servidor: título, descripción e índice (los títulos de las secciones), que
// es lo que ve quien no tiene cuenta y lo que indexa el buscador. El contenido pide cuenta (o plan, si la chuleta
// es PREMIUM y no lo hay: `needsPlan`). Las PUBLIC se ven enteras sin pasar por aquí.
export function CheatsheetLanding({ cheatsheet, needsPlan }: { cheatsheet: CheatsheetDto; needsPlan?: boolean }) {
  const path = cheatsheetHref(cheatsheet.id ?? 0)
  return (
    <article className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <CheatsheetHeader cheatsheet={cheatsheet} />

      {cheatsheet.index && cheatsheet.index.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-base font-semibold">Qué incluye</h2>
          <CheatsheetIndex titles={cheatsheet.index} />
        </section>
      )}

      <section className="flex flex-col items-center gap-3 rounded-lg border bg-card px-4 py-8 text-center">
        {needsPlan ? (
          <>
            <p className="text-balance font-semibold">Esta chuleta es solo para quien tiene un plan</p>
            <p className="max-w-prose text-sm text-muted-foreground">Cuando haya planes podrás leerla y llevártela impresa. De momento, tienes el resto de contenido de la asignatura.</p>
            {cheatsheet.subject?.id != null && (
              <Button asChild variant="outline">
                <Link href={`/asignaturas/${cheatsheet.subject.id}`}>Ver la asignatura</Link>
              </Button>
            )}
          </>
        ) : (
          <>
            <p className="text-balance font-semibold">Crea una cuenta gratis para leer esta chuleta</p>
            <p className="max-w-prose text-sm text-muted-foreground">Las fórmulas, definiciones y teoremas del tema en una sola página densa, lista para imprimir.</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link href={registerHref(path)}>
                  Crear cuenta gratis
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href={loginHref(path)}>Iniciar sesión</Link>
              </Button>
            </div>
          </>
        )}
      </section>
    </article>
  )
}
