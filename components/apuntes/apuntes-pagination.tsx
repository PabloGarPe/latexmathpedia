import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { apuntesHref, type ApuntesQuery } from "@/lib/apuntes"
import { cn } from "@/lib/utils"

// Números a mostrar: primera, última y una ventana alrededor de la actual; `null` = "…".
function pageNumbers(current: number, total: number): (number | null)[] {
  const wanted = new Set([1, total, current - 1, current, current + 1])
  const pages = [...wanted].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b)
  const result: (number | null)[] = []
  pages.forEach((page, index) => {
    if (index > 0 && page - pages[index - 1] > 1) result.push(null)
    result.push(page)
  })
  return result
}

// Paginación con enlaces reales (`<a href>`), no botones: un buscador la puede seguir y cada página
// se abre en otra pestaña. Es de servidor: no necesita JavaScript.
export function ApuntesPagination({ query, totalPages }: { query: ApuntesQuery; totalPages: number }) {
  if (totalPages <= 1) return null
  const href = (pagina: number) => apuntesHref({ ...query, pagina })
  const { pagina } = query

  return (
    <nav aria-label="Paginación" className="mt-8 flex flex-wrap items-center justify-center gap-1">
      {pagina > 1 ? (
        <Link href={href(pagina - 1)} rel="prev" className={cn(buttonVariants({ variant: "ghost", size: "default" }), "gap-1 px-2.5")}>
          <ChevronLeft className="size-4" aria-hidden="true" />
          <span className="max-sm:sr-only">Anterior</span>
        </Link>
      ) : (
        <span aria-disabled="true" className="inline-flex h-9 items-center gap-1 px-2.5 text-sm text-muted-foreground/60">
          <ChevronLeft className="size-4" aria-hidden="true" />
          <span className="max-sm:sr-only">Anterior</span>
        </span>
      )}
      {pageNumbers(pagina, totalPages).map((page, index) =>
        page == null ? (
          <span key={`gap-${index}`} aria-hidden="true" className="px-1 text-muted-foreground">
            …
          </span>
        ) : (
          <Link
            key={page}
            href={href(page)}
            aria-current={page === pagina ? "page" : undefined}
            aria-label={`Página ${page}`}
            className={cn(
              buttonVariants({ variant: page === pagina ? "default" : "outline", size: "icon" }),
              page !== pagina && "shadow-none",
            )}
          >
            {page}
          </Link>
        ),
      )}
      {pagina < totalPages ? (
        <Link href={href(pagina + 1)} rel="next" className={cn(buttonVariants({ variant: "ghost", size: "default" }), "gap-1 px-2.5")}>
          <span className="max-sm:sr-only">Siguiente</span>
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      ) : (
        <span aria-disabled="true" className="inline-flex h-9 items-center gap-1 px-2.5 text-sm text-muted-foreground/60">
          <span className="max-sm:sr-only">Siguiente</span>
          <ChevronRight className="size-4" aria-hidden="true" />
        </span>
      )}
    </nav>
  )
}
