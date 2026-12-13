"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowDown } from "lucide-react"
import { cn } from "@/lib/utils"

// Resultado principal de la herramienta (#476): el primer bloque de la columna de resultados, con
// `aria-live` para que un lector de pantalla lo anuncie al cambiar. Una herramienta lleva uno; si pinta
// una segunda tarjeta, esa pasa `peek={false}`.
//
// `statement` es el enunciado (la expresión de la que parte el cálculo), arriba y en gris, para que no
// quede una fórmula suelta encima de la tarjeta. En el móvil, mientras la tarjeta queda por debajo de la
// pantalla, una barra fija enseña el resultado y baja a él (`peek`).
export function ResultCard({
  label,
  value,
  detail,
  statement,
  peek = true,
  className,
}: {
  label: React.ReactNode
  value: React.ReactNode
  detail?: React.ReactNode
  statement?: React.ReactNode
  peek?: boolean
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [below, setBelow] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!peek || !node) return
    // «Por debajo»: no se ve y está más abajo que el borde de la pantalla (si ya se ha pasado, no sale).
    const observer = new IntersectionObserver(([entry]) => setBelow(!entry.isIntersecting && entry.boundingClientRect.top > 0))
    observer.observe(node)
    return () => observer.disconnect()
  }, [peek])

  return (
    <div ref={ref} aria-live="polite" className={cn("rounded-xl border bg-primary/5 p-4", className)}>
      {statement && <div className="mb-2.5 border-b pb-2.5 text-muted-foreground">{statement}</div>}
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="mt-1 text-3xl font-semibold tabular-nums">{value}</div>
      {detail && <div className="mt-1 text-sm text-muted-foreground">{detail}</div>}
      {peek && below && (
        // Decorativa para los lectores de pantalla (la tarjeta ya anuncia el valor) y fuera del tabulador;
        // `right-20` deja libre el botón del chat.
        <button
          type="button"
          aria-hidden="true"
          tabIndex={-1}
          onClick={() => ref.current?.scrollIntoView({ behavior: "smooth", block: "center" })}
          className="fixed inset-x-3 right-20 bottom-3 z-40 flex items-center justify-between gap-3 rounded-xl border bg-background/95 px-3.5 py-2.5 text-left shadow-lg backdrop-blur lg:hidden"
        >
          <span className="min-w-0">
            <span className="block truncate text-xs text-muted-foreground">{label}</span>
            <span className="block truncate text-lg font-semibold tabular-nums">{value}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-sm font-medium">
            Ver resultado <ArrowDown className="size-4" aria-hidden="true" />
          </span>
        </button>
      )}
    </div>
  )
}

// Cifras secundarias (media, varianza…) en una rejilla (`StatGrid`).
export function Stat({ label, value }: { label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 font-medium tabular-nums">{value}</div>
    </div>
  )
}

// Envoltorio común de los `Stat`: de dos en dos en el móvil (una impar ocupa la fila entera) y en
// escritorio se reparten el ancho sin dejar huecos, sean 2, 3 o 4.
export function StatGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] [&>*:last-child:nth-child(odd)]:col-span-2 sm:[&>*:last-child:nth-child(odd)]:col-span-1",
        className,
      )}
    >
      {children}
    </div>
  )
}
