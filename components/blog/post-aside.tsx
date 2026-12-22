import Link from "next/link"
import { RichText } from "@/components/rich-text/rich-text"
import { Button } from "@/components/ui/button"
import type { Heading } from "@/lib/content/headings"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

// Al lado del artículo (#697): a qué tema acompaña y su índice. `strip` lo pone tumbado bajo la cabecera, para los
// artículos que necesitan todo el ancho. El índice no sale en estrecho.
export function PostAside({ companion, headings, strip }: { companion?: { subjectId: number; label: string; href: string }; headings: Heading[]; strip?: boolean }) {
  const index = headings.length > 1
  if (!companion && !index) return null
  const theme = getSubjectTheme(companion?.subjectId)
  return (
    <aside
      className={cn(
        "flex flex-col gap-6",
        strip
          ? "lg:flex-row lg:items-start lg:gap-10"
          : "lg:sticky lg:top-[calc(var(--header-height)+1.5rem)] lg:max-h-[calc(100svh-var(--header-height)-3rem)] lg:overflow-y-auto",
      )}
    >
      {companion && (
        <div className={cn("flex flex-col gap-2.5 rounded-xl border p-4", theme.tint, strip && "lg:w-72 lg:shrink-0")}>
          <p className={cn("text-[13px] font-semibold", theme.text)}>{companion.label}</p>
          <p className="text-[13.5px] leading-normal">Aquí está la idea; la teoría completa, en los apuntes.</p>
          <Button asChild size="sm" className="h-10">
            <Link href={companion.href}>Abrir los apuntes</Link>
          </Button>
        </div>
      )}
      {index && (
        <nav aria-label="En este artículo" className="text-[13.5px] leading-snug max-lg:hidden">
          <p className="mb-2.5 text-[13px] font-semibold">En este artículo</p>
          <ul className={cn("m-0 list-none p-0", strip ? "columns-2 gap-x-10 [&>li]:mb-2" : "space-y-2")}>
            {headings.map(({ id, text }) => (
              <li key={id}>
                <a href={`#${id}`} className="text-muted-foreground transition-colors hover:text-foreground">
                  <RichText content={text} variant="compact" interactive={false} />
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </aside>
  )
}
