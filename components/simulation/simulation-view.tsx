"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ArrowLeft, Timer } from "lucide-react"
import { PageContainer } from "@/components/page-shell"
import { SimulationHistory } from "@/components/simulation/simulation-history"
import { SimulationResult } from "@/components/simulation/simulation-result"
import { SimulationRunner } from "@/components/simulation/simulation-runner"
import { SimulationSetup } from "@/components/simulation/simulation-setup"
import { useStartSimulation } from "@/hooks/api/use-simulations"
import { useSubject, useSubjectUnits } from "@/hooks/api/use-subjects"
import { ApiError } from "@/lib/api/errors"
import type { SimulationResultDto, StartSimulationDto } from "@/lib/api/simulations"
import { deadlineFrom, parseSession, parseSimulationPreset, sessionKey, type SimulationSession } from "@/lib/simulation"

type Finished = { result: SimulationResultDto; questions: SimulationSession["questions"] }

function readSession(subjectId: number) {
  try {
    return parseSession(window.sessionStorage.getItem(sessionKey(subjectId)), subjectId)
  } catch {
    return null
  }
}

function startMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) return "Los simulacros todavía no están disponibles. Inténtalo más tarde."
    if (error.status === 400) return error.message
  }
  return "No se pudo empezar el simulacro. Inténtalo de nuevo."
}

// Simulacro de examen de una asignatura (#390): configurar → hacerlo (con cronómetro) → resultado.
// Un simulacro empezado y sin entregar sobrevive a una recarga (sessionStorage).
export function SimulationView({ subjectId }: { subjectId: number }) {
  const { data: subject, isLoading: subjectLoading, isError: subjectError } = useSubject(subjectId)
  const { data: units, isLoading: unitsLoading } = useSubjectUnits(subjectId)
  const start = useStartSimulation()
  // Un paso de la ruta de estudio (#460) enlaza con `?preguntas=&minutos=`: el formulario sale ya rellenado.
  const searchParams = useSearchParams()
  const preset = parseSimulationPreset(searchParams.get("preguntas"), searchParams.get("minutos"))

  // `undefined` = aún no se ha mirado el almacenamiento (el servidor no lo tiene).
  const [session, setSession] = useState<SimulationSession | null | undefined>(undefined)
  const [finished, setFinished] = useState<Finished | null>(null)
  const [startError, setStartError] = useState<string | null>(null)

  useEffect(() => {
    setSession(readSession(subjectId))
  }, [subjectId])

  if (subjectLoading || session === undefined) {
    return <p className="p-8 text-muted-foreground">Cargando...</p>
  }
  if (subjectError || !subject) {
    return (
      <PageContainer>
        <p className="text-muted-foreground">Esta asignatura no existe.</p>
      </PageContainer>
    )
  }
  const subjectName = subject.name ?? "Asignatura"

  if (session && !finished) {
    return (
      <SimulationRunner
        key={session.simulationId}
        session={session}
        subjectName={subjectName}
        onFinished={(result, questions) => {
          setFinished({ result, questions })
          setSession(null)
        }}
        onDiscarded={() => setSession(null)}
      />
    )
  }

  // El formulario toma los temas como valor inicial: no se monta hasta tenerlos.
  if (unitsLoading) return <p className="p-8 text-muted-foreground">Cargando...</p>

  const handleStart = async (body: StartSimulationDto) => {
    setStartError(null)
    try {
      const started = await start.mutateAsync(body)
      const next: SimulationSession = {
        simulationId: started.simulationId as number,
        subjectId,
        deadline: deadlineFrom(started.startedAt, started.expiresAt, Date.now()),
        timeLimitMinutes: started.timeLimitMinutes ?? null,
        questions: started.questions,
        answers: {},
      }
      try {
        window.sessionStorage.setItem(sessionKey(subjectId), JSON.stringify(next))
      } catch {}
      window.scrollTo({ top: 0 })
      setSession(next)
    } catch (error) {
      setStartError(startMessage(error))
    }
  }

  return (
    <PageContainer className="max-w-3xl space-y-6">
      <Link
        href={`/asignaturas/${subjectId}`}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        {subjectName}
      </Link>

      {finished ? (
        <SimulationResult
          subjectId={subjectId}
          subjectName={subjectName}
          result={finished.result}
          questions={finished.questions}
          onAnother={() => {
            setFinished(null)
            window.scrollTo({ top: 0 })
          }}
        />
      ) : (
        <>
          <header className="space-y-1">
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <Timer className="h-6 w-6 text-purple-600" aria-hidden />
              Simulacro de examen
            </h1>
            <p className="text-muted-foreground">
              Preguntas al azar de los cuestionarios de {subjectName}, repartidas entre los temas, como en un examen. Corrige al
              entregar, con la explicación de cada una.
            </p>
          </header>
          <SimulationSetup
            subjectId={subjectId}
            units={(units ?? []).flatMap((unit) => (unit.id != null ? [{ id: unit.id, name: unit.name ?? `Tema ${unit.id}` }] : []))}
            starting={start.isPending}
            error={startError}
            preset={preset}
            onStart={(body) => void handleStart(body)}
          />
          <SimulationHistory subjectId={subjectId} />
        </>
      )}
    </PageContainer>
  )
}
