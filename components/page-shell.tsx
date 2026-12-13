import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

// Marco común de las páginas de listado del dashboard (asignaturas, cuestionarios, blog…): mismo
// relleno y mismo ancho máximo, para que al cambiar de página el contenido no "salte" de sitio.
export function PageContainer({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("p-8 max-w-325 mx-auto", className)} {...props} />
}

// Cifra de la cabecera de un catálogo (#437): «12 asignaturas». Sin `value` (el dato aún no ha llegado o
// el backend falló) no se pinta: nunca un 0 de mentira.
export type HeaderStat = { value: number | undefined; one: string; many: string }

// Cabecera estándar: título al estilo del feed (text-2xl), descripción opcional y hueco para
// acciones/filtros a la derecha. Los catálogos (#437) usan `intro` (un solo párrafo bajo el título) y
// `stats` (cifras a la derecha, bajo las `actions`); sin ellas la cabecera es la de siempre.
export function PageHeader({
  title,
  description,
  intro,
  stats,
  actions,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  intro?: ReactNode
  stats?: HeaderStat[]
  actions?: ReactNode
  className?: string
}) {
  const shownStats = (stats ?? []).flatMap((stat) => (stat.value == null ? [] : [{ value: stat.value, label: stat.value === 1 ? stat.one : stat.many }]))

  if (!intro && shownStats.length === 0) {
    return (
      <div className={cn("mb-8 flex flex-wrap items-center justify-between gap-4", className)}>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">{title}</h1>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions}
      </div>
    )
  }

  const hasSide = !!actions || shownStats.length > 0
  return (
    <div className={cn("mb-8 flex flex-col gap-4", hasSide && "lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-12", className)}>
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">{title}</h1>
        {intro && <p className="max-w-[68ch] text-[15px] leading-relaxed text-muted-foreground">{intro}</p>}
      </div>
      {hasSide && (
        // En móvil, las cifras y luego las acciones; en escritorio, las acciones sobre las cifras.
        <div className="flex flex-col-reverse items-start gap-4 lg:flex-col lg:items-end">
          {actions}
          {shownStats.length > 0 && (
            <dl className="flex gap-5">
              {shownStats.map((stat) => (
                <div key={stat.label} className="flex flex-col-reverse [&:not(:first-child)]:border-l [&:not(:first-child)]:pl-5">
                  <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                  <dd className="text-lg font-semibold tabular-nums lg:text-2xl">{stat.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
    </div>
  )
}
