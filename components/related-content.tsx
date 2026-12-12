import Link from "next/link"
import { cn } from "@/lib/utils"

// Bloque «Relacionado» de las páginas públicas: enlaces reales (<a href>) a contenido de la misma
// asignatura, visibles en el HTML del servidor para usuarios y rastreadores. No pinta nada si no
// hay enlaces.

export type RelatedLink = { href: string; label: string; hint?: string }
export type RelatedGroup = { title: string; links: RelatedLink[] }

export function RelatedContent({
  title = "Relacionado",
  groups,
  className,
}: {
  title?: string
  groups: RelatedGroup[]
  className?: string
}) {
  const visible = groups.filter((group) => group.links.length > 0)
  if (visible.length === 0) return null

  return (
    <section aria-labelledby="related-heading" className={cn("space-y-4", className)}>
      <h2 id="related-heading" className="text-lg font-semibold">
        {title}
      </h2>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((group) => (
          <div key={group.title} className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground">{group.title}</h3>
            <ul className="space-y-1.5 text-sm">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="font-medium underline-offset-2 hover:text-primary hover:underline">
                    {link.label}
                  </Link>
                  {link.hint && <span className="text-muted-foreground"> · {link.hint}</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
