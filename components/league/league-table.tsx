import { avatarOf, entryName } from "@/components/leaderboard/podium"
import { UserAvatar } from "@/components/user-avatar"
import type { LeagueEntryDto } from "@/lib/api/leagues"
import { formatLeaguePoints, quizzesCountLabel } from "@/lib/league"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

export type LeagueRow = { kind: "entry"; entry: LeagueEntryDto } | { kind: "gap" }

// Clasificación (#425): puesto, usuario, cuestionarios y puntos. Tu fila lleva el color de la asignatura,
// una barra a la izquierda y «Tú»; «···» marca el salto entre los primeros y tu zona. En móvil los
// cuestionarios van bajo el nombre para que este no se corte.
export function LeagueTable({ rows, myRank, subjectId }: { rows: LeagueRow[]; myRank: number | null; subjectId: number }) {
  const theme = getSubjectTheme(subjectId)
  return (
    <div className="overflow-hidden rounded-xl border">
      <table className="w-full text-sm">
        <caption className="sr-only">Clasificación de la liga</caption>
        <thead className="bg-muted/40 text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="w-14 py-2 pl-3 text-center font-medium">
              Puesto
            </th>
            <th scope="col" className="px-2 py-2 text-left font-medium">
              Usuario
            </th>
            <th scope="col" className="hidden px-2 py-2 text-right font-medium sm:table-cell">
              Cuestionarios
            </th>
            <th scope="col" className="py-2 pr-4 pl-2 text-right font-medium">
              Puntos
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row, index) => {
            if (row.kind === "gap") {
              return (
                <tr key={`gap-${index}`}>
                  <td colSpan={4} className="py-1 text-center tracking-widest text-muted-foreground" aria-label="Puestos intermedios">
                    ···
                  </td>
                </tr>
              )
            }
            const { entry } = row
            const isMe = myRank != null && entry.rank === myRank
            return (
              <tr key={entry.userId ?? entry.rank} className={cn(isMe && theme.soft)} aria-current={isMe ? "true" : undefined}>
                <td className="relative py-2.5 pl-3 text-center font-semibold tabular-nums text-muted-foreground">
                  {isMe && <span aria-hidden="true" className={cn("absolute inset-y-0 left-0 w-1", theme.accent)} />}
                  {entry.rank}
                </td>
                <td className="min-w-0 px-2 py-2.5">
                  <span className="flex items-center gap-2.5">
                    <UserAvatar
                      user={avatarOf({ ...entry, valueLabel: "" })}
                      className="h-7 w-7 shrink-0 text-xs"
                    />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate font-medium">{entryName(entry)}</span>
                        {isMe && (
                          <span className="rounded-full bg-primary px-1.5 py-px text-[10px] font-semibold text-primary-foreground">Tú</span>
                        )}
                      </span>
                      <span className="block text-xs text-muted-foreground sm:hidden">
                        {quizzesCountLabel(entry.quizzesCount ?? 0)}
                      </span>
                    </span>
                  </span>
                </td>
                <td className="hidden px-2 py-2.5 text-right text-muted-foreground tabular-nums sm:table-cell">{entry.quizzesCount}</td>
                <td className="py-2.5 pr-4 pl-2 text-right font-semibold tabular-nums">{formatLeaguePoints(entry.score)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
