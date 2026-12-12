import Link from "next/link"
import { BADGES_HREF } from "@/lib/badges"

// «Cómo se puntúa» (#425): lo que decía el tooltip, a la vista y con enlaces (un enlace dentro de un
// tooltip no se alcanza con el teclado).
export function LeagueRules() {
  return (
    <details className="group rounded-xl border px-4 py-3 text-sm">
      <summary className="cursor-pointer select-none font-medium marker:text-muted-foreground">Cómo se puntúa</summary>
      <div className="mt-2 space-y-2 text-muted-foreground">
        <p>
          Cada mes puntúa, de cada cuestionario de la asignatura, tu mejor nota ponderada, y se suman. Repetir el mismo
          cuestionario no suma más, salvo que mejores tu nota. La liga se reinicia el día 1 de cada mes.
        </p>
        <p>El repaso de fallos no cuenta para la liga.</p>
        <p>
          Al cerrar el mes, los tres primeros reciben la insignia de <Link href={BADGES_HREF} className="underline underline-offset-4 hover:text-foreground">podio de liga</Link>
          , y el primero también la de <Link href={BADGES_HREF} className="underline underline-offset-4 hover:text-foreground">campeón de liga</Link>.
        </p>
      </div>
    </details>
  )
}
