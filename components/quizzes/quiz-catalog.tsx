"use client"

import { useState } from "react"
import Link from "next/link"
import { QuizRow } from "@/components/quizzes/quiz-row"
import { Button } from "@/components/ui/button"
import type { QuizStatus } from "@/hooks/api/use-quizzes"
import type { QuizDto } from "@/lib/api/quizzes"
import { quizContext, type SubjectGroup } from "@/lib/quiz-catalog"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

// Tests por tema antes de «Ver los N restantes».
export const GROUP_PREVIEW = 6

const LIST = "m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2"

// Lista de filas de un tema, o la plana de «Recientes» (`withContext`, sin recorte). Con `preview` y más
// tests que eso salen los primeros y «Ver los N restantes»; el resto sigue en el DOM con `hidden` (también en
// el HTML del servidor, para que se vea el enlace sin JS). `showAll` los despliega (hay una búsqueda).
function QuizList({
  quizzes,
  status,
  withContext,
  preview,
  showAll,
}: {
  quizzes: QuizDto[]
  status?: ReadonlyMap<number, QuizStatus>
  withContext?: boolean
  preview?: number
  showAll?: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const open = expanded || showAll || preview == null
  const hiddenCount = open ? 0 : Math.max(0, quizzes.length - (preview ?? 0))
  return (
    <>
      <ul className={LIST}>
        {quizzes.map((quiz, index) => (
          <li key={quiz.id} hidden={!open && index >= (preview ?? 0)}>
            <QuizRow quiz={quiz} status={status} context={withContext ? quizContext(quiz) : undefined} />
          </li>
        ))}
      </ul>
      {hiddenCount > 0 && (
        <Button type="button" size="sm" variant="outline" className="mt-2.5 cursor-pointer" onClick={() => setExpanded(true)}>
          Ver los {hiddenCount} restantes
        </Button>
      )}
    </>
  )
}

export function FlatQuizList({ quizzes, status }: { quizzes: QuizDto[]; status?: ReadonlyMap<number, QuizStatus> }) {
  return <QuizList quizzes={quizzes} status={status} withContext />
}

// Un bloque por asignatura con su nombre en el color de la asignatura, «N de M hechos» (solo con sesión) y el
// enlace a su ficha; dentro, un subgrupo por tema con su nombre como subtítulo.
export function SubjectBlock({
  group,
  progress,
  status,
  showAll,
}: {
  group: SubjectGroup
  progress?: { done: number; total: number }
  status?: ReadonlyMap<number, QuizStatus>
  showAll?: boolean
}) {
  const theme = getSubjectTheme(group.id ?? undefined)
  // Si solo hay «General» no hace falta el subtítulo.
  const onlyGeneral = group.units.length === 1 && group.units[0].key === "general"
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b pb-2">
        <h2 className={cn("text-lg font-semibold", theme.text)}>{group.name}</h2>
        {progress && (
          <span className="text-sm text-muted-foreground">
            {progress.done} de {progress.total} hechos
          </span>
        )}
        {group.id != null && (
          <Link href={`/asignaturas/${group.id}`} className="ml-auto rounded text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            Ver asignatura<span className="sr-only"> {group.name}</span> →
          </Link>
        )}
      </div>
      {group.units.map((unit) => (
        <div key={unit.key} className="space-y-2">
          {!onlyGeneral && <h3 className="text-[13px] font-semibold text-muted-foreground">{unit.name}</h3>}
          <QuizList quizzes={unit.quizzes} status={status} preview={GROUP_PREVIEW} showAll={showAll} />
        </div>
      ))}
    </section>
  )
}
